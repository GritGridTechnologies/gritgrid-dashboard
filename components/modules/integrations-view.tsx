"use client";

import { useMemo, useState } from "react";
import { Blocks, KeyRound, PlugZap, ShieldCheck } from "lucide-react";
import {
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  DetailList,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
  StatCard,
} from "@/components/ui/primitives";
import { FilterBar, SearchInput, SelectFilter } from "@/components/ui/data";
import { Drawer } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { Integration } from "@/lib/data/types";
import { integrationHealthTone, integrationStatusTone } from "@/lib/ui/tones";
import { formatDateTime, titleCase } from "@/lib/utils";

export function IntegrationsView({
  principal,
  integrations,
}: {
  principal: Principal | null;
  integrations: Integration[];
}) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const categoryOptions = useMemo(
    () => Array.from(new Set(integrations.map((integration) => integration.category))).sort().map((value) => ({ value, label: value })),
    [integrations],
  );

  const filtersActive = query.trim() !== "" || categoryFilter !== "all" || statusFilter !== "all";
  const resetFilters = () => {
    setQuery("");
    setCategoryFilter("all");
    setStatusFilter("all");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return integrations.filter((integration) => {
      if (categoryFilter !== "all" && integration.category !== categoryFilter) return false;
      if (statusFilter !== "all" && integration.status !== statusFilter) return false;
      if (
        needle &&
        !`${integration.name} ${integration.category} ${integration.description} ${integration.scopes.join(" ")}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [integrations, query, categoryFilter, statusFilter]);

  const selected = selectedId ? (integrations.find((integration) => integration.id === selectedId) ?? null) : null;
  const guard = guardAction(principal, "integrations.manage", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : integrations.length === 0 ? "empty" : "ready";

  const connected = integrations.filter((integration) => integration.status === "connected").length;
  const attention = integrations.filter(
    (integration) => integration.status === "degraded" || integration.status === "action_required",
  ).length;
  const disconnected = integrations.filter((integration) => integration.status === "disconnected").length;
  const notHealthy = integrations.filter((integration) => integration.health !== "healthy").length;

  const primaryAction = (integration: Integration) => {
    if (integration.status === "connected") return { label: "Disconnect", variant: "danger" as const };
    if (integration.status === "disconnected") return { label: "Connect", variant: "primary" as const };
    return { label: "Reconnect", variant: "primary" as const };
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Integrations"
        title="Integrations"
        description="Directory of connected services with status, connection health, last sync and granted scopes. Credentials live server-side only and are never shown in this console."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">{integrations.length} sample integrations</span>
          </>
        }
      />

      <Callout tone="info" title="Secrets are never displayed" icon={<KeyRound aria-hidden="true" className="h-4 w-4" />}>
        API keys, access tokens and OAuth refresh tokens are stored in server-side configuration only. This console never
        receives, renders or logs them.
      </Callout>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Connected" value={String(connected)} hint={`${integrations.length} in directory`} tone="success" />
        <StatCard label="Needs attention" value={String(attention)} hint="Degraded or action required" tone="warning" />
        <StatCard label="Disconnected" value={String(disconnected)} hint="Not linked to this workspace" tone="neutral" />
        <StatCard label="Health warnings" value={String(notHealthy)} hint="Not reporting healthy" tone="danger" />
      </div>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to integrations."
        emptyTitle="No integrations"
        emptyDescription="Connected services appear here once an integration management API is connected."
      >
        <Card>
          <FilterBar onReset={resetFilters} showReset={filtersActive}>
            <SearchInput value={query} onChange={setQuery} label="Search integrations" placeholder="Search name, category or scope" />
            <SelectFilter label="Filter by category" allLabel="All categories" value={categoryFilter} onChange={setCategoryFilter} options={categoryOptions} />
            <SelectFilter
              label="Filter by integration status"
              allLabel="All statuses"
              value={statusFilter}
              onChange={setStatusFilter}
              options={["connected", "degraded", "action_required", "disconnected"].map((value) => ({
                value,
                label: titleCase(value),
              }))}
            />
          </FilterBar>

          {filtered.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No integrations match these filters"
                description="Try another category, status or search term, or reset the filters."
                icon={<Blocks aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : (
            <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((integration) => (
                <Card key={integration.id} as="article" className="flex flex-col bg-surface-2/40">
                  <div className="flex items-start justify-between gap-3 px-4 pt-4">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-surface-3 text-accent">
                        <PlugZap aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-foreground">{integration.name}</span>
                        <span className="block text-[11px] text-faint">{integration.category}</span>
                      </span>
                    </span>
                    <Badge tone={integrationStatusTone(integration.status)} dot>
                      {titleCase(integration.status)}
                    </Badge>
                  </div>
                  <div className="flex flex-1 flex-col px-4 pt-3">
                    <p className="text-xs leading-relaxed text-muted">{integration.description}</p>
                    {integration.note ? (
                      <p className="mt-3 rounded-md border border-warning/30 bg-warning/5 px-2.5 py-1.5 text-[11px] leading-relaxed text-warning">
                        {integration.note}
                      </p>
                    ) : null}
                    <dl className="mt-3 space-y-1.5 text-[11px] text-muted">
                      <div className="flex items-center justify-between gap-2">
                        <dt>Connection health</dt>
                        <dd>
                          <Badge tone={integrationHealthTone(integration.health)}>{titleCase(integration.health)}</Badge>
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt>Last sync</dt>
                        <dd className="font-mono text-foreground">
                          {integration.lastSyncAt ? formatDateTime(integration.lastSyncAt) : "Never"}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt>Scopes</dt>
                        <dd className="font-mono text-foreground">{integration.scopes.length}</dd>
                      </div>
                    </dl>
                  </div>
                  <div className="mt-4 border-t border-border px-4 py-3">
                    <Button size="sm" variant="secondary" onClick={() => setSelectedId(integration.id)}>
                      Open integration
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
          <PreviewFootnote>Preview data — sample integration directory for layout only. No live connections are represented.</PreviewFootnote>
        </Card>
      </StateView>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        eyebrow={selected ? `Integration · ${selected.id}` : "Integration"}
        title={selected ? selected.name : ""}
        subtitle={selected ? `${selected.category} · ${selected.authMode}` : undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap items-start gap-3">
              <Button
                variant={primaryAction(selected).variant}
                lockReason={guard.reason ?? undefined}
                icon={<PlugZap aria-hidden="true" className="h-3.5 w-3.5" />}
              >
                {primaryAction(selected).label}
              </Button>
              <Button variant="secondary" lockReason={guard.reason ?? undefined}>
                Test connection
              </Button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={integrationStatusTone(selected.status)} dot>
                {titleCase(selected.status)}
              </Badge>
              <Badge tone={integrationHealthTone(selected.health)}>Health: {titleCase(selected.health)}</Badge>
            </div>

            <Callout tone="neutral" title="Purpose">
              {selected.description}
            </Callout>

            {selected.note ? (
              <Callout tone="warning" title="Attention note">
                {selected.note}
              </Callout>
            ) : null}

            <section aria-label="Connection details">
              <p className="eyebrow mb-3">Connection</p>
              <DetailList
                items={[
                  { label: "Category", value: selected.category },
                  { label: "Status", value: titleCase(selected.status) },
                  { label: "Connection health", value: titleCase(selected.health) },
                  { label: "Last sync", value: selected.lastSyncAt ? formatDateTime(selected.lastSyncAt) : "Never synced" },
                  { label: "Auth mode", value: selected.authMode },
                ]}
              />
            </section>

            <section aria-label="Granted scopes">
              <div className="mb-2 flex items-center justify-between">
                <p className="eyebrow">Scopes &amp; permissions</p>
                <Badge tone="neutral">{selected.scopes.length}</Badge>
              </div>
              {selected.scopes.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-strong px-3.5 py-4 text-xs text-muted">
                  No scopes are granted while this integration is disconnected.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {selected.scopes.map((scope) => (
                    <li key={scope}>
                      <Badge tone="primary" className="font-mono">
                        {scope}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <Callout tone="info" title="Credentials stay server-side" icon={<ShieldCheck aria-hidden="true" className="h-4 w-4" />}>
              Tokens for this integration are held only in server-side environment configuration. Connect, reconnect and
              disconnect flows run through a server route and never expose credentials to the browser.
            </Callout>

            <Callout tone="warning" title="Management is locked">
              {guard.detail ??
                "Changing integration connections requires an authenticated principal with the integrations.manage capability and an integration management API."}
            </Callout>

            <PreviewFootnote>Preview data — this integration record is a sample.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
