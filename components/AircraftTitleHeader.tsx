import type { ReactNode } from "react";
import { AircraftThumbnail } from "@/components/AircraftThumbnail";
import { cn } from "@/lib/utils";

type SizeVariant = "compact" | "standard" | "large";

const thumbnailSizes: Record<SizeVariant, "sm" | "md" | "lg"> = {
  compact: "sm",
  standard: "sm",
  large: "md"
};

const titleClasses: Record<SizeVariant, string> = {
  compact: "text-base",
  standard: "text-2xl",
  large: "text-3xl"
};

export function AircraftTitleHeader({
  aircraftImageUrl,
  tailNumber,
  make,
  model,
  clientName,
  subtitle,
  statusBadge,
  programType,
  size = "standard",
  actions,
  className
}: {
  aircraftImageUrl?: string | null;
  tailNumber: string;
  make?: string | null;
  model?: string | null;
  clientName?: string | null;
  subtitle?: string | null;
  statusBadge?: ReactNode;
  programType?: string | null;
  size?: SizeVariant;
  actions?: ReactNode;
  className?: string;
}) {
  const details = [make, model].filter(Boolean).join(" ");
  const supportingText = [details, clientName].filter(Boolean).join(" - ");

  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
        <AircraftThumbnail
          src={aircraftImageUrl}
          alt={`${tailNumber} aircraft image`}
          size={thumbnailSizes[size]}
          className={cn(size === "large" && "h-28 w-44", size === "standard" && "h-20 w-28", size === "compact" && "h-12 w-16")}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={cn("min-w-0 break-words font-semibold leading-tight text-zinc-950", titleClasses[size])}>{tailNumber}</h1>
            {programType ? <Badge>{programType}</Badge> : null}
            {statusBadge}
          </div>
          {supportingText ? <p className="mt-1 break-words text-sm text-zinc-600">{supportingText}</p> : null}
          {subtitle ? <p className="mt-1 max-w-2xl break-words text-sm text-zinc-600">{subtitle}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

function Badge({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-black px-2 py-1 text-xs font-semibold text-jet-gold">{children}</span>;
}
