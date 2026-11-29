export const PRODUCTION_STEPS = [
  { id: "story", title: "Write your story", task: "Review the episode script, characters' words and scene timing.", action: "Open episode script" },
  { id: "characters", title: "Create your characters", task: "Choose or create your cast and check that each character looks consistent.", action: "Open character artwork" },
  { id: "world", title: "Build your backgrounds and scenes", task: "Choose locations, arrange props and check each storyboard scene.", action: "Open world builder" },
  { id: "animation", title: "Animate your characters", task: "Preview actions, check poses and foot contact, and review camera movement.", action: "Open animation timeline" },
  { id: "voice", title: "Record dialogue and voices", task: "Record or import the speech you need, then listen to the saved takes. If the story is silent, review that choice.", action: "Open voice recording" },
  { id: "music", title: "Add music and sound effects", task: "Review sound timing and levels, or deliberately leave music and effects out.", action: "Open music and sound" },
  { id: "preview", title: "Review your cartoon", task: "Watch the full episode with sound, check captions and make any final changes.", action: "Open episode preview" },
  { id: "export", title: "Export your finished movie", task: "Check readiness, download and watch the movie, and keep an editable project backup.", action: "Open export studio" },
] as const;
export type ProductionStepId = typeof PRODUCTION_STEPS[number]["id"];

export function parseReviewedSteps(raw: string | null): ProductionStepId[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(data) ? PRODUCTION_STEPS.filter(step => data.includes(step.id)).map(step => step.id) : [];
  } catch {
    return [];
  }
}

export function nextProductionStep(reviewed: readonly ProductionStepId[]) {
  return PRODUCTION_STEPS.find(step => !reviewed.includes(step.id));
}

export function productionGuideKey(projectId: string) {
  return "chiptoons:guided-production:v1:" + projectId;
}

export function readProjectGuide(projectId: string): ProductionStepId[] | null {
  try { return parseReviewedSteps(localStorage.getItem(productionGuideKey(projectId))); }
  catch { return null; }
}

export function validReviewedSteps(value: unknown): value is ProductionStepId[] {
  return Array.isArray(value) && value.length <= PRODUCTION_STEPS.length &&
    value.every(id => PRODUCTION_STEPS.some(step => step.id === id)) &&
    new Set(value).size === value.length;
}

// Existing browser-only checklists migrate once. An explicit empty saved
// checklist is authoritative; stale legacy storage must not resurrect steps.
export function reviewedForProject(project: { id: string; guidedReviewedSteps?: ProductionStepId[] }): ProductionStepId[] {
  return project.guidedReviewedSteps ?? readProjectGuide(project.id) ?? [];
}
