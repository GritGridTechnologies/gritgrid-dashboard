export type DataSource = "live" | "preview";

/**
 * Every module read returns the data plus its provenance. `preview` means the
 * backend endpoint was unavailable/not configured and the UI is rendering
 * clearly-labelled sample data from lib/preview — never presented as real.
 */
export type Sourced<T> = {
  source: DataSource;
  data: T;
  /** Human-readable explanation of why preview data is shown (never contains secrets). */
  reason?: string;
  checkedAt: string;
};

export function liveResult<T>(data: T, checkedAt: string): Sourced<T> {
  return { source: "live", data, checkedAt };
}

export function previewResult<T>(data: T, reason: string, checkedAt: string): Sourced<T> {
  return { source: "preview", data, reason, checkedAt };
}
