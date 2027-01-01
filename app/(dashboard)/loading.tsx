import { PageSkeleton } from "@/components/ui/states";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";

export default function DashboardLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5 text-xs text-faint">
        <GritGridLogo variant="tile" size={26} />
        <span>Loading GritGrid workspace…</span>
      </div>
      <PageSkeleton />
    </div>
  );
}
