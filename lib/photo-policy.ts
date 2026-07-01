export function isConditionScorePhoto(conditionScoreId?: string | null) {
  return Boolean(conditionScoreId);
}

export function photoClientVisibleForUpload(conditionScoreId?: string | null, requestedClientVisible?: FormDataEntryValue | null) {
  return isConditionScorePhoto(conditionScoreId) ? true : requestedClientVisible === "true";
}

export function photoStoragePath({
  aircraftId,
  serviceVisitId,
  conditionScoreId,
  fileName,
  timestamp = Date.now()
}: {
  aircraftId: string;
  serviceVisitId: string;
  conditionScoreId?: string | null;
  fileName: string;
  timestamp?: number;
}) {
  const safeFileName = fileName.replaceAll(" ", "-");
  if (conditionScoreId) return `service-visits/${serviceVisitId}/condition-scores/${conditionScoreId}/${timestamp}-${safeFileName}`;
  return `${aircraftId}/${serviceVisitId}/${timestamp}-${safeFileName}`;
}
