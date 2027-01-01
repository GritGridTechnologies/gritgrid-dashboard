import Link from "next/link";
import { EmptyState } from "@/components/ui/states";
import { buttonClasses } from "@/components/ui/button";
import { GritGridLogo } from "@/components/brand/gritgrid-logo";

export default function DashboardNotFound() {
  return (
    <EmptyState
      icon={<GritGridLogo variant="mark" size={26} detail="simple" />}
      title="We couldn't find that record"
      description="It may have been removed, or the link points to an item that does not exist in the current workspace."
      action={
        <Link href="/" className={buttonClasses("secondary", "sm")}>
          Back to Overview
        </Link>
      }
    />
  );
}
