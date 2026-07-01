"use client";

import { useState } from "react";

const actionChoices = ["No action needed", "Clean / wash", "Monitor", "Recondition / polish", "Restore", "Requires review", "Custom recommendation"] as const;

export function RecommendedActionStep({
  formId,
  fieldKey,
  existingAction
}: {
  formId: string;
  fieldKey: string;
  existingAction?: string | null;
}) {
  const isKnownAction = actionChoices.includes(existingAction as (typeof actionChoices)[number]);
  const initialChoice = existingAction && isKnownAction ? existingAction : existingAction ? "Custom recommendation" : "";
  const [selectedChoice, setSelectedChoice] = useState(initialChoice);
  const showCustom = selectedChoice === "Custom recommendation";

  return (
    <div className="space-y-3">
      {actionChoices.map((choice) => (
        <label key={choice} className="relative block">
          <input
            form={formId}
            name={`${fieldKey}:actionChoice`}
            type="radio"
            value={choice}
            className="peer sr-only"
            defaultChecked={initialChoice === choice}
            onChange={() => setSelectedChoice(choice)}
          />
          <span className="flex min-h-14 items-center rounded-md border border-zinc-300 bg-white px-4 text-base font-semibold text-zinc-900 peer-checked:border-black peer-checked:bg-black peer-checked:text-jet-gold">
            {choice}
          </span>
        </label>
      ))}
      {showCustom ? (
        <textarea
          form={formId}
          name={`${fieldKey}:customAction`}
          className="field min-h-28"
          defaultValue={initialChoice === "Custom recommendation" ? existingAction ?? "" : ""}
          placeholder="Custom recommendation"
        />
      ) : null}
    </div>
  );
}
