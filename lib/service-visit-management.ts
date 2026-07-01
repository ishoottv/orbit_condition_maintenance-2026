export function requireNonEmptyReason(value: FormDataEntryValue | string | null, label: string) {
  const reason = String(value ?? "").trim();
  if (!reason) throw new Error(`${label} is required.`);
  return reason;
}

export function validateDeleteConfirmation(confirmationValue: FormDataEntryValue | string | null, reasonValue: FormDataEntryValue | string | null) {
  const confirmation = String(confirmationValue ?? "").trim();
  if (confirmation !== "DELETE") throw new Error("Type DELETE to confirm permanent removal from normal workflows.");
  return requireNonEmptyReason(reasonValue, "Deletion reason");
}
