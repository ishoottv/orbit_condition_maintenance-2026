"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

export function ReportEmailToast({ value }: { value: string }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 3000);
    return () => window.clearTimeout(timer);
  }, [value]);

  if (!visible || !value.startsWith("sent")) return null;

  return (
    <div className="fixed inset-x-4 top-4 z-[100] mx-auto flex max-w-sm items-center gap-3 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-950 shadow-lg">
      <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" />
      <span>Success, sent!</span>
    </div>
  );
}
