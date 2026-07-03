import Link from "next/link";
import { ArrowLeft, ArrowRight, Camera, ClipboardCheck, Save } from "lucide-react";
import { Button, ButtonLink } from "@/components/Button";
import { DeletePhotoButton } from "@/components/DeletePhotoButton";
import { StickyMobileActions } from "@/components/MobileFieldPrimitives";
import { PhotoUploadForm } from "@/components/PhotoUploadForm";
import { RecommendedActionStep } from "@/components/RecommendedActionStep";
import { conditionCategories, conditionCategoryInstructions, conditionChecklistOptions, conditionInspectionPhaseLabels } from "@/lib/constants";

const microSteps = ["guidance", "score", "checklist", "notes", "photos", "action", "review"] as const;

type MicroStep = (typeof microSteps)[number];
type ConditionScore = {
  id: string;
  inspectionPhase?: string | null;
  category: string;
  score: number;
  notApplicable?: boolean | null;
  conditionChecklistItems?: unknown;
  technicianNotes: string | null;
  recommendedAction: string | null;
  photos?: Array<{
    id: string;
    stage: string;
    category: string;
    caption: string | null;
    publicUrl: string | null;
    storagePath: string;
  }>;
};

export function ConditionScoreForm({
  action,
  scores,
  serviceVisitId,
  aircraftId,
  inspectionPhase = "POST_INSPECTION",
  currentStep = "0.0"
}: {
  action: (formData: FormData) => Promise<void>;
  serviceVisitId: string;
  aircraftId: string;
  inspectionPhase?: string;
  currentStep?: string | number;
  scores: ConditionScore[];
}) {
  const scoreMap = new Map(scores.map((score) => [score.category, score]));
  const completedCount = conditionCategories.filter((category) => isScoreComplete(scoreMap.get(category))).length;
  const step = parseWizardStep(currentStep);
  const isFinalReview = step.categoryIndex >= conditionCategories.length;

  if (isFinalReview) return <FinalReview scores={scores} serviceVisitId={serviceVisitId} completedCount={completedCount} inspectionPhase={inspectionPhase} />;

  const category = conditionCategories[step.categoryIndex];
  const existing = scoreMap.get(category);
  const key = categoryKey(category);
  const formId = `condition-score-wizard-${serviceVisitId.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const microStep = microSteps[step.microIndex];
  const title = microTitle(category, microStep);
  const targetNext = microStep === "review" ? nextIncompleteStep(scoreMap, step.categoryIndex) : nextStep(step.categoryIndex, step.microIndex);
  const targetPrevious = previousStep(step.categoryIndex, step.microIndex);

  return (
    <form id={formId} action={action} className="card overflow-hidden">
      <input type="hidden" name="inspectionPhase" value={inspectionPhase} />
      <input type="hidden" name="scoreCategory" value={category} />
      <input type="hidden" name="microStep" value={microStep} />
      <input type="hidden" name="currentStep" value={formatStep(step.categoryIndex, step.microIndex)} />
      <input type="hidden" name="targetStep" value={targetNext} />
      <input type="hidden" name={`${key}:category`} value={category} />
      <MicroWizardHeader categoryIndex={step.categoryIndex} microIndex={step.microIndex} title={title} completedCount={completedCount} inspectionPhase={inspectionPhase} />

      <div className="min-h-[430px] p-4">
        {microStep === "guidance" ? <GuidanceStep category={category} /> : null}
        {microStep === "score" ? <ScoreStep formId={formId} fieldKey={key} existing={existing} /> : null}
        {microStep === "checklist" ? <ChecklistStep formId={formId} fieldKey={key} category={category} existing={existing} /> : null}
        {microStep === "notes" ? <NotesStep formId={formId} fieldKey={key} category={category} existing={existing} /> : null}
        {microStep === "photos" ? <PhotosStep serviceVisitId={serviceVisitId} aircraftId={aircraftId} category={category} existing={existing} /> : null}
        {microStep === "action" ? <ActionStep formId={formId} fieldKey={key} existing={existing} /> : null}
        {microStep === "review" ? <CategoryReview category={category} existing={existing} serviceVisitId={serviceVisitId} categoryIndex={step.categoryIndex} inspectionPhase={inspectionPhase} /> : null}
      </div>

      <StickyMobileActions className="grid gap-2 sm:grid-cols-[1fr_0.8fr_1fr]">
        <Link
          href={`/service-visits/${serviceVisitId}?scorePhase=${phaseParam(inspectionPhase)}&scoreStep=${targetPrevious}`}
          aria-disabled={step.categoryIndex === 0 && step.microIndex === 0}
          className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-950 ${step.categoryIndex === 0 && step.microIndex === 0 ? "pointer-events-none opacity-60" : ""}`}
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Link>
        <button
          type="submit"
          name="saveIntent"
          value="save-progress"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-zinc-50"
        >
          <Save className="h-4 w-4" />
          Save Progress
        </button>
        <Button type="submit" className="min-h-12 gap-2 text-base">
          {microStep === "guidance" ? `Start ${displayCategory(category)} Score` : microStep === "review" ? "Save and Next Item" : "Next"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </StickyMobileActions>
    </form>
  );
}

function GuidanceStep({ category }: { category: string }) {
  return (
    <div className="flex min-h-[360px] flex-col justify-center rounded-md bg-zinc-50 p-5 text-center">
      <p className="text-sm font-semibold uppercase text-zinc-500">Category Guidance</p>
      <h3 className="mt-2 text-3xl font-semibold text-zinc-950">{displayCategory(category)}</h3>
      <p className="mx-auto mt-4 max-w-md text-lg leading-7 text-zinc-700">{conditionCategoryInstructions[category as keyof typeof conditionCategoryInstructions]}</p>
    </div>
  );
}

function ScoreStep({ formId, fieldKey, existing }: { formId: string; fieldKey: string; existing?: ConditionScore }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 10 }, (_, index) => index + 1).map((score) => (
          <label key={score} className="relative">
            <input form={formId} name={`${fieldKey}:score`} type="radio" value={score} className="peer sr-only" defaultChecked={!existing?.notApplicable && (existing?.score ?? 8) === score} />
            <span className="flex min-h-16 items-center justify-center rounded-md border border-zinc-300 bg-white text-xl font-semibold text-zinc-900 transition peer-checked:border-black peer-checked:bg-black peer-checked:text-jet-gold">
              {score}
            </span>
          </label>
        ))}
      </div>
      <label className="relative block">
        <input form={formId} name={`${fieldKey}:notApplicable`} value="true" type="checkbox" className="peer sr-only" defaultChecked={Boolean(existing?.notApplicable)} />
        <span className="flex min-h-14 items-center justify-center rounded-md border border-zinc-300 bg-white text-lg font-semibold text-zinc-900 peer-checked:border-black peer-checked:bg-black peer-checked:text-jet-gold">
          N/A
        </span>
      </label>
      <p className="rounded-md bg-zinc-50 p-3 text-sm text-zinc-600">Tap the condition score. Use N/A only when this category does not apply to the aircraft or service.</p>
    </div>
  );
}

function ChecklistStep({ formId, fieldKey, category, existing }: { formId: string; fieldKey: string; category: string; existing?: ConditionScore }) {
  const options = conditionChecklistOptions[category as keyof typeof conditionChecklistOptions] ?? [];
  const selected = new Set(checklistItems(existing?.conditionChecklistItems));
  const primaryOptions = options.slice(0, 8);
  const moreOptions = options.slice(8);

  return (
    <div className="space-y-4">
      <div className="rounded-md bg-zinc-50 p-4">
        <p className="text-sm font-semibold uppercase text-zinc-500">Condition Checkboxes</p>
        <h3 className="mt-1 text-2xl font-semibold text-zinc-950">Select all that apply.</h3>
        <p className="mt-2 text-sm text-zinc-600">These checklist items are client-facing and help document visible findings quickly.</p>
      </div>
      <div className="grid gap-2">
        {primaryOptions.map((option) => (
          <ChecklistOption key={option} formId={formId} fieldKey={fieldKey} option={option} defaultChecked={selected.has(option)} />
        ))}
      </div>
      {moreOptions.length ? (
        <details className="rounded-md border border-zinc-200 bg-white p-3">
          <summary className="cursor-pointer text-base font-semibold text-zinc-950">Show More Options</summary>
          <div className="mt-3 grid gap-2">
            {moreOptions.map((option) => (
              <ChecklistOption key={option} formId={formId} fieldKey={fieldKey} option={option} defaultChecked={selected.has(option)} />
            ))}
          </div>
        </details>
      ) : null}
      <p className="rounded-md bg-zinc-50 p-3 text-sm text-zinc-600">No selection is required. Tap Next when this category is ready.</p>
    </div>
  );
}

function ChecklistOption({ formId, fieldKey, option, defaultChecked }: { formId: string; fieldKey: string; option: string; defaultChecked: boolean }) {
  return (
    <label className="relative block">
      <input form={formId} name={`${fieldKey}:checklist`} type="checkbox" value={option} className="peer sr-only" defaultChecked={defaultChecked} />
      <span className="flex min-h-12 items-center rounded-md border border-zinc-300 bg-white px-4 py-3 text-base font-semibold text-zinc-900 transition peer-checked:border-black peer-checked:bg-black peer-checked:text-jet-gold">
        {option}
      </span>
    </label>
  );
}

function NotesStep({ formId, fieldKey, category, existing }: { formId: string; fieldKey: string; category: string; existing?: ConditionScore }) {
  return (
    <div>
      <label className="label" htmlFor={`${fieldKey}:notes`}>
        Client-facing notes
      </label>
      <textarea
        form={formId}
        id={`${fieldKey}:notes`}
        name={`${fieldKey}:notes`}
        className="field mt-2 min-h-64 text-base"
        defaultValue={existing?.technicianNotes ?? ""}
        placeholder={`Visible findings for ${displayCategory(category).toLowerCase()}.`}
      />
      <p className="mt-3 rounded-md bg-zinc-50 p-3 text-sm text-zinc-600">These notes are client-facing and can appear in the client portal and report.</p>
    </div>
  );
}

function PhotosStep({ serviceVisitId, aircraftId, category, existing }: { serviceVisitId: string; aircraftId: string; category: string; existing?: ConditionScore }) {
  return (
    <div className="space-y-4">
      <div className="rounded-md border border-zinc-200 bg-white p-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-zinc-950">
          <Camera className="h-5 w-5 text-jet-gold" />
          {displayCategory(category)} Photos
        </h3>
        <p className="mt-1 text-sm text-zinc-600">Category-specific supporting photos are client-facing by default.</p>
        {existing?.id ? (
          <div className="mt-3">
            <PhotoUploadForm serviceVisitId={serviceVisitId} aircraftId={aircraftId} conditionScoreId={existing.id} defaultCategory={category} compact />
          </div>
        ) : (
          <p className="mt-3 rounded-md bg-zinc-50 p-3 text-sm text-zinc-600">Save the score step first, then upload supporting photos for this category.</p>
        )}
      </div>
      {existing?.photos?.length ? (
        <div className="grid gap-2">
          {existing.photos.map((photo) => (
            <div key={photo.id} className="overflow-hidden rounded-md border border-zinc-200 bg-zinc-50">
              {photo.publicUrl ? <div className="h-32 bg-zinc-100 bg-cover bg-center" style={{ backgroundImage: `url("${photo.publicUrl}")` }} /> : null}
              <div className="flex items-center justify-between gap-3 p-3 text-sm">
                <div>
                  <p className="font-semibold text-zinc-800">{photo.stage}</p>
                  <p className="mt-1 text-zinc-600">{photo.caption || photo.storagePath}</p>
                </div>
                <DeletePhotoButton photoId={photo.id} />
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ActionStep({ formId, fieldKey, existing }: { formId: string; fieldKey: string; existing?: ConditionScore }) {
  return <RecommendedActionStep formId={formId} fieldKey={fieldKey} existingAction={existing?.recommendedAction} />;
}

function CategoryReview({ category, existing, serviceVisitId, categoryIndex, inspectionPhase }: { category: string; existing?: ConditionScore; serviceVisitId: string; categoryIndex: number; inspectionPhase: string }) {
  return (
    <div className="space-y-4">
      <div className="rounded-md border border-zinc-200 bg-white p-4">
        <h3 className="text-xl font-semibold text-zinc-950">{displayCategory(category)} Review</h3>
        <dl className="mt-4 grid gap-3 text-sm">
          <ReviewRow label="Score" value={existing?.notApplicable ? "N/A" : existing ? `${existing.score}/10` : "Missing"} />
          <ReviewRow label="Condition checklist" value={checklistItems(existing?.conditionChecklistItems).join(", ") || "No checklist items selected."} />
          <ReviewRow label="Notes" value={existing?.technicianNotes || "No notes entered."} />
          <ReviewRow label="Photos" value={`${existing?.photos?.length ?? 0} uploaded`} />
          <ReviewRow label="Recommended action" value={existing?.recommendedAction || "No action entered."} />
        </dl>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <ReviewEdit href={`/service-visits/${serviceVisitId}?scorePhase=${phaseParam(inspectionPhase)}&scoreStep=${formatStep(categoryIndex, 1)}`} label="Edit Score" />
        <ReviewEdit href={`/service-visits/${serviceVisitId}?scorePhase=${phaseParam(inspectionPhase)}&scoreStep=${formatStep(categoryIndex, 2)}`} label="Edit Checkboxes" />
        <ReviewEdit href={`/service-visits/${serviceVisitId}?scorePhase=${phaseParam(inspectionPhase)}&scoreStep=${formatStep(categoryIndex, 3)}`} label="Edit Notes" />
        <ReviewEdit href={`/service-visits/${serviceVisitId}?scorePhase=${phaseParam(inspectionPhase)}&scoreStep=${formatStep(categoryIndex, 4)}`} label="Edit Photos" />
        <ReviewEdit href={`/service-visits/${serviceVisitId}?scorePhase=${phaseParam(inspectionPhase)}&scoreStep=${formatStep(categoryIndex, 5)}`} label="Edit Recommended Action" />
      </div>
    </div>
  );
}

function FinalReview({ scores, serviceVisitId, completedCount, inspectionPhase }: { scores: ConditionScore[]; serviceVisitId: string; completedCount: number; inspectionPhase: string }) {
  const scoreMap = new Map(scores.map((score) => [score.category, score]));
  const readyToComplete = completedCount === conditionCategories.length;
  return (
    <div className="card overflow-hidden">
      <MicroWizardHeader categoryIndex={conditionCategories.length} microIndex={0} title={`${phaseLabel(inspectionPhase)} Final Review`} completedCount={completedCount} inspectionPhase={inspectionPhase} />
      <div className="grid gap-3 p-4">
        <p className="rounded-md bg-zinc-50 p-3 text-sm text-zinc-700">{conditionCategoryInstructions["Final Review"]}</p>
        {conditionCategories.map((category, index) => {
          const score = scoreMap.get(category);
          return (
            <div key={category} className="rounded-md border border-zinc-200 bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-semibold text-zinc-950">{displayCategory(category)}</h3>
                  <p className="mt-2 text-sm text-zinc-700">{score?.notApplicable ? "N/A" : score ? `${score.score}/10` : "Missing"} - {score?.technicianNotes || "No notes entered."}</p>
                  <p className="mt-1 text-sm text-zinc-600">{checklistItems(score?.conditionChecklistItems).join(", ") || "No checklist items selected."}</p>
                  <p className="mt-1 text-sm text-zinc-600">{score?.photos?.length ?? 0} photos - {score?.recommendedAction || "No action entered."}</p>
                </div>
                <Link href={`/service-visits/${serviceVisitId}?scorePhase=${phaseParam(inspectionPhase)}&scoreStep=${formatStep(index, 6)}`} className="inline-flex min-h-11 items-center justify-center rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-950">
                  Edit
                </Link>
              </div>
            </div>
          );
        })}
        {!readyToComplete ? <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Complete every required category with a score, or mark categories N/A.</p> : null}
      </div>
      <StickyMobileActions className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href={`/service-visits/${serviceVisitId}?scorePhase=${phaseParam(inspectionPhase)}&scoreStep=${formatStep(conditionCategories.length - 1, 6)}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-950">
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Link>
        <span className="text-sm font-semibold text-zinc-700">{completedCount} of {conditionCategories.length} categories completed</span>
        {readyToComplete ? (
          <ButtonLink href={`/service-visits/${serviceVisitId}`} className="min-h-12 gap-2">
            <ClipboardCheck className="h-4 w-4" />
            Complete
          </ButtonLink>
        ) : (
          <Button disabled className="min-h-12 gap-2">
            <ClipboardCheck className="h-4 w-4" />
            Complete
          </Button>
        )}
      </StickyMobileActions>
    </div>
  );
}

export function conditionScoringSummary(scores: ConditionScore[]) {
  const scoreMap = new Map(scores.map((score) => [score.category, score]));
  const completed = conditionCategories.filter((category) => isScoreComplete(scoreMap.get(category))).length;
  const status = completed === 0 ? "Not Started" : completed === conditionCategories.length ? "Complete" : "In Progress";
  return { completed, total: conditionCategories.length, status };
}

function MicroWizardHeader({ categoryIndex, microIndex, title, completedCount, inspectionPhase }: { categoryIndex: number; microIndex: number; title: string; completedCount: number; inspectionPhase: string }) {
  const isFinal = categoryIndex >= conditionCategories.length;
  const overallPercent = Math.round((Math.min(categoryIndex, conditionCategories.length) / conditionCategories.length) * 100);
  const taskPercent = isFinal ? 100 : Math.round(((microIndex + 1) / microSteps.length) * 100);
  return (
    <div className="border-b border-zinc-200 bg-zinc-50 p-4">
      <p className="text-sm font-semibold text-zinc-500">{phaseLabel(inspectionPhase)} - {isFinal ? "Final Review" : `Category ${categoryIndex + 1} of ${conditionCategories.length}`}</p>
      <h3 className="mt-2 text-2xl font-semibold text-zinc-950">{title}</h3>
      <p className="mt-1 text-sm font-semibold text-zinc-700">{isFinal ? "Review all categories" : `${displayCategory(conditionCategories[categoryIndex])}: Step ${microIndex + 1} of ${microSteps.length} - ${microLabel(microSteps[microIndex])}`}</p>
      <div className="mt-4 grid gap-2">
        <ProgressBar value={overallPercent} label={`${completedCount} of ${conditionCategories.length} complete`} />
        {!isFinal ? <ProgressBar value={taskPercent} label={microLabel(microSteps[microIndex])} /> : null}
      </div>
    </div>
  );
}

function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-200">
        <div className="h-full rounded-full bg-jet-gold" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="mt-1 text-zinc-800">{value}</dd>
    </div>
  );
}

function ReviewEdit({ href, label }: { href: string; label: string }) {
  return <Link href={href} className="inline-flex min-h-12 items-center justify-center rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-950">{label}</Link>;
}

export function checklistItems(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

function isScoreComplete(score?: ConditionScore) {
  return Boolean(score && (score.notApplicable || (Number.isFinite(score.score) && score.score >= 1 && score.score <= 10)));
}

function parseWizardStep(value: string | number) {
  const stringValue = String(value);
  if (stringValue.includes(".")) {
    const [category, micro] = stringValue.split(".").map(Number);
    return {
      categoryIndex: clampIndex(category, conditionCategories.length),
      microIndex: clampIndex(micro, microSteps.length - 1)
    };
  }
  const legacyCategory = Number(stringValue);
  return { categoryIndex: clampIndex(legacyCategory, conditionCategories.length), microIndex: 0 };
}

function nextStep(categoryIndex: number, microIndex: number) {
  if (microIndex < microSteps.length - 1) return formatStep(categoryIndex, microIndex + 1);
  if (categoryIndex < conditionCategories.length - 1) return formatStep(categoryIndex + 1, 0);
  return String(conditionCategories.length);
}

function nextIncompleteStep(scoreMap: Map<string, ConditionScore>, currentCategoryIndex: number) {
  const afterCurrent = conditionCategories.findIndex((category, index) => index > currentCategoryIndex && !isScoreComplete(scoreMap.get(category)));
  if (afterCurrent >= 0) return formatStep(afterCurrent, 0);

  const earlierIncomplete = conditionCategories.findIndex((category, index) => index <= currentCategoryIndex && !isScoreComplete(scoreMap.get(category)));
  if (earlierIncomplete >= 0) return formatStep(earlierIncomplete, 0);

  return String(conditionCategories.length);
}

function previousStep(categoryIndex: number, microIndex: number) {
  if (microIndex > 0) return formatStep(categoryIndex, microIndex - 1);
  if (categoryIndex > 0) return formatStep(categoryIndex - 1, microSteps.length - 1);
  return "0.0";
}

function formatStep(categoryIndex: number, microIndex: number) {
  return `${categoryIndex}.${microIndex}`;
}

function clampIndex(value: number, max: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, Math.round(value)));
}

function categoryKey(category: string) {
  return category.replaceAll(" ", "_").replaceAll("/", "_").toLowerCase();
}

function displayCategory(category: string) {
  const labels: Record<string, string> = {
    "Exterior paint": "Exterior Paint",
    "Bugs/carbon/oil contamination": "Bugs / Carbon / Oil Contamination",
    "Leading edges": "Leading Edges",
    "Acrylic windows": "Windows / Acrylic",
    "Interior cabin": "Interior Cabin",
    Leather: "Leather / Seating",
    Carpet: "Carpet / Flooring",
    "Lav/galley": "Galley / Lavatory",
    "De-ice boots": "De-Ice Boots",
    "Gear wells": "Gear Wells"
  };
  return labels[category] ?? category;
}

function phaseLabel(inspectionPhase: string) {
  return conditionInspectionPhaseLabels[inspectionPhase as keyof typeof conditionInspectionPhaseLabels] ?? "Post-Inspection";
}

function phaseParam(inspectionPhase: string) {
  return inspectionPhase === "PRE_INSPECTION" ? "pre" : "post";
}

function microTitle(category: string, step: MicroStep) {
  if (step === "guidance") return displayCategory(category);
  if (step === "score") return `${displayCategory(category)} Score`;
  if (step === "checklist") return `${displayCategory(category)} Checkboxes`;
  if (step === "notes") return `${displayCategory(category)} Notes`;
  if (step === "photos") return `${displayCategory(category)} Photos`;
  if (step === "action") return `${displayCategory(category)} Recommended Action`;
  return `${displayCategory(category)} Review`;
}

function microLabel(step: MicroStep) {
  const labels: Record<MicroStep, string> = {
    guidance: "Guidance",
    score: "Score",
    checklist: "Condition Checkboxes",
    notes: "Notes",
    photos: "Photos",
    action: "Recommended Action",
    review: "Review"
  };
  return labels[step];
}
