import { Plane } from "lucide-react";
import { cn } from "@/lib/utils";

export function AircraftThumbnail({
  src,
  alt,
  size = "md",
  className
}: {
  src?: string | null;
  alt: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass = size === "sm" ? "h-14 w-20" : size === "lg" ? "aspect-[16/7] w-full min-h-56" : "aspect-[16/9] w-full";
  const baseClass = "shrink-0 overflow-hidden rounded-md bg-zinc-100 bg-cover bg-center";

  if (src) {
    return (
      <div
        aria-label={alt}
        className={cn(baseClass, sizeClass, className)}
        style={{ backgroundImage: `url("${src}")` }}
      />
    );
  }

  return (
    <div className={cn("flex flex-col items-center justify-center gap-1 border border-dashed border-zinc-300 px-2 text-center text-zinc-400", baseClass, sizeClass, className)}>
      <Plane className={size === "lg" ? "h-10 w-10" : "h-6 w-6"} />
      <span className="text-[10px] font-semibold uppercase tracking-wide">No Aircraft Image</span>
    </div>
  );
}
