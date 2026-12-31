import Link from "next/link";
import { buttonClass } from "@/lib/ui/button";

export default function DashboardNotFound() {
  return (
    <section className="panel mx-auto flex max-w-xl flex-col items-center gap-4 px-6 py-14 text-center">
      <p className="eyebrow text-primary">404 · Not found</p>
      <h1 className="text-balance text-2xl font-semibold text-foreground">This console page does not exist</h1>
      <p className="max-w-md text-pretty text-sm leading-relaxed text-muted">
        The module you requested is not part of the company console. Use the navigation or search to pick one of the
        fifteen workspace modules.
      </p>
      <Link href="/overview" className={buttonClass("primary")}>
        Back to overview
      </Link>
    </section>
  );
}
