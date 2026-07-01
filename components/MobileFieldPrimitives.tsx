import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function MobilePageHeader({
  eyebrow,
  title,
  description,
  actions
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <section className="rounded-md border border-zinc-200 bg-white p-4 shadow-soft md:p-5">
      {eyebrow ? <p className="text-sm font-semibold uppercase text-zinc-500">{eyebrow}</p> : null}
      <div className="mt-1 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-950 md:text-3xl">{title}</h1>
          {description ? <p className="mt-2 text-sm text-zinc-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-col gap-2 sm:flex-row">{actions}</div> : null}
      </div>
    </section>
  );
}

export function MobileCardList({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-3 md:gap-4", className)}>{children}</div>;
}

export function MobileActionBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-4", className)}>{children}</div>;
}

export function StickyMobileActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 border-t border-zinc-200 bg-white/95 p-4 backdrop-blur md:bottom-0", className)}>
      {children}
    </div>
  );
}
