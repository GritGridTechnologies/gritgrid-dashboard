import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { backendRequest, probeEndpointAvailability } from "@/lib/backend/client";
import { normalizeBaseUrl } from "@/lib/backend/url";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

beforeEach(() => {
  vi.stubEnv("GRITGRID_API_BASE_URL", "https://api.example.test");
  vi.stubEnv("GRITGRID_API_BEARER_TOKEN", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("normalizeBaseUrl", () => {
  it("normalises trailing slashes and subpaths", () => {
    expect(normalizeBaseUrl("https://api.example.test///")).toEqual({ ok: true, url: "https://api.example.test" });
    expect(normalizeBaseUrl("https://api.example.test/v1/")).toEqual({ ok: true, url: "https://api.example.test/v1" });
  });

  it("rejects missing, non-https (non-local) and credential-bearing URLs", () => {
    expect(normalizeBaseUrl(undefined).ok).toBe(false);
    expect(normalizeBaseUrl("not a url").ok).toBe(false);
    expect(normalizeBaseUrl("http://api.example.test").ok).toBe(false);
    expect(normalizeBaseUrl("http://localhost:8000").ok).toBe(true);
    expect(normalizeBaseUrl("https://user:secret@api.example.test").ok).toBe(false);
    expect(normalizeBaseUrl("https://api.example.test?token=abc").ok).toBe(false);
  });
});

describe("backendRequest", () => {
  it("returns validated live success with a correlation id header", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      expect(headers.get("x-request-id")).toBeTruthy();
      expect(headers.get("authorization")).toBeNull();
      return jsonResponse({ hello: "world" });
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await backendRequest<{ hello: string }>("/unique-success");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ hello: "world" });
      expect(res.status).toBe(200);
      expect(res.requestId).toBeTruthy();
      expect(res.attempts).toBe(1);
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps 404 to not_found and short-circuits repeat GET probes", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ detail: "Not Found" }, 404));
    vi.stubGlobal("fetch", fetchMock);

    const first = await backendRequest("/unique-404");
    expect(first.ok).toBe(false);
    if (!first.ok) {
      expect(first.error.code).toBe("not_found");
      expect(first.error.status).toBe(404);
      expect(first.error.retryable).toBe(false);
    }

    const second = await backendRequest("/unique-404");
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.attempts).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    [401, "unauthorized"],
    [403, "forbidden"],
    [500, "unavailable"],
    [501, "not_implemented"],
    [400, "bad_request"],
    [409, "conflict"],
  ])("maps HTTP %i to %s", async (status, code) => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ detail: "x" }, status)));
    const res = await backendRequest("/status-" + status, { method: "POST", body: {} });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(code);
      expect(res.error.status).toBe(status);
    }
  });

  it("rejects malformed JSON and wrong content types as invalid_response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{not-json", { status: 200, headers: { "content-type": "application/json" } })),
    );
    const malformed = await backendRequest("/unique-malformed");
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) expect(malformed.error.code).toBe("invalid_response");

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html>ok</html>", { status: 200, headers: { "content-type": "text/html" } })),
    );
    const wrongType = await backendRequest("/unique-wrong-type");
    expect(wrongType.ok).toBe(false);
    if (!wrongType.ok) expect(wrongType.error.code).toBe("invalid_response");
  });

  it("times out hung requests with an aborted AbortController", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          });
        });
      }),
    );
    const res = await backendRequest("/unique-timeout", { timeoutMs: 15, retries: 0 });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe("timeout");
      expect(res.error.retryable).toBe(true);
    }
  });

  it("retries bounded idempotent GETs on 503 but never retries mutations", async () => {
    const getFetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ detail: "busy" }, 503))
      .mockResolvedValueOnce(jsonResponse({ ok: true }, 200));
    vi.stubGlobal("fetch", getFetch);
    const retried = await backendRequest("/unique-retry", { retries: 1, retryDelayMs: 0 });
    expect(retried.ok).toBe(true);
    if (retried.ok) expect(retried.attempts).toBe(2);
    expect(getFetch).toHaveBeenCalledTimes(2);

    const postFetch = vi.fn(async () => jsonResponse({ detail: "busy" }, 503));
    vi.stubGlobal("fetch", postFetch);
    const notRetried = await backendRequest("/unique-no-retry", { method: "POST", body: {}, retries: 2, retryDelayMs: 0 });
    expect(notRetried.ok).toBe(false);
    if (!notRetried.ok) expect(notRetried.attempts).toBe(1);
    expect(postFetch).toHaveBeenCalledTimes(1);
  });

  it("accepts 204 no-content responses", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    const res = await backendRequest<null>("/unique-204", { method: "DELETE" });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toBeNull();
  });

  it("fails closed when the base URL is invalid or has embedded credentials", async () => {
    vi.stubEnv("GRITGRID_API_BASE_URL", "https://user:secret@api.example.test");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await backendRequest("/never-called");
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("not_configured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("probes endpoint availability for irreversible actions", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse([{ id: "1" }])));
    const available = await probeEndpointAvailability("/unique-probe");
    expect(available.available).toBe(true);
    expect(available.status).toBe(200);

    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ detail: "Not Found" }, 404)));
    const missing = await probeEndpointAvailability("/unique-probe-missing");
    expect(missing.available).toBe(false);
    expect(missing.status).toBe(404);
  });
});
