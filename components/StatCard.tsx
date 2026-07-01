import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function StatCard({
  label,
  value,
  icon,
  href
}: {
  label: string;
  value: string | number;
  icon?: ReactNode;
  href?: string;
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-zinc-500">{label}</p>
        {icon ? <div className="text-jet-gold">{icon}</div> : null}
      </div>
      <p className="mt-3 text-3xl font-semibold text-zinc-950">{value}</p>
      {href ? (
        <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-zinc-700">
          View
          <ArrowRight className="h-4 w-4 text-jet-gold" />
        </p>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className="card block p-5 transition hover:border-jet-gold hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-jet-gold">
        {content}
      </Link>
    );
  }

  return <div className="card p-5">{content}</div>;
}
