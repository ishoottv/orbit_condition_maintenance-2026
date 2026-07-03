"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowLeft, ArrowRight, Save } from "lucide-react";
import { Button } from "@/components/Button";

export function ScoringWizardActions({
  formId,
  serviceVisitId,
  previousStep,
  currentStep,
  nextStep,
  previousDisabled = false,
  nextLabel
}: {
  formId: string;
  serviceVisitId: string;
  previousStep: string;
  currentStep: string;
  nextStep: string;
  previousDisabled?: boolean;
  nextLabel: string;
}) {
  const targetRef = useRef<HTMLInputElement>(null);

  function submitStep(value: string) {
    if (targetRef.current) targetRef.current.value = value;
    const form = document.getElementById(formId);
    if (form instanceof HTMLFormElement) form.requestSubmit();
  }

  return (
    <>
      <input ref={targetRef} form={formId} type="hidden" name="targetStep" defaultValue={currentStep} />
      <Button
        form={formId}
        type="button"
        variant="secondary"
        className="min-h-12 gap-2"
        disabled={previousDisabled}
        onPointerDown={() => {
          if (targetRef.current) targetRef.current.value = previousStep;
        }}
        onTouchStart={() => {
          if (targetRef.current) targetRef.current.value = previousStep;
        }}
        onClick={() => submitStep(previousStep)}
      >
        <ArrowLeft className="h-4 w-4" />
        Previous
      </Button>
      <Button
        form={formId}
        type="button"
        variant="ghost"
        className="min-h-12 gap-2 text-zinc-600"
        onPointerDown={() => {
          if (targetRef.current) targetRef.current.value = currentStep;
        }}
        onTouchStart={() => {
          if (targetRef.current) targetRef.current.value = currentStep;
        }}
        onClick={() => submitStep(currentStep)}
      >
        <Save className="h-4 w-4" />
        Save
      </Button>
      <Button
        form={formId}
        type="button"
        className="min-h-12 gap-2 text-base"
        onPointerDown={() => {
          if (targetRef.current) targetRef.current.value = nextStep;
        }}
        onTouchStart={() => {
          if (targetRef.current) targetRef.current.value = nextStep;
        }}
        onClick={() => submitStep(nextStep)}
      >
        {nextLabel}
        <ArrowRight className="h-4 w-4" />
      </Button>
      <Link href={`/service-visits/${serviceVisitId}`} className="inline-flex min-h-12 items-center justify-center rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 sm:col-span-3">
        Exit and Continue Later
      </Link>
    </>
  );
}
