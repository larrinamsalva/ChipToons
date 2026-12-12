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

// Keep the original eight saved IDs. In the longer guide, sound groups the
// existing voice and music reviews, and five more checkpoints travel with them.
export const EXTRA_REVIEWS = ["idea", "board", "camera", "review", "publish"] as const;
export type ExtraReview = typeof EXTRA_REVIEWS[number];
export type GuideTarget = ProductionStepId | ExtraReview;
export interface GuideChecks {
  guidedReviewedSteps?: ProductionStepId[];
  episodeMilestones?: ExtraReview[];
}
export function validMilestones(value: unknown): value is ExtraReview[] {
  return Array.isArray(value) && value.length <= EXTRA_REVIEWS.length &&
    value.every(id => EXTRA_REVIEWS.some(step => step === id)) && new Set(value).size === value.length;
}

interface GuideRow {
  id: GuideTarget;
  title: string;
  task: string;
  action: string;
}
export const ENTIRE_CARTOON: readonly GuideRow[] = [
  { id: "idea", title: "Start with one idea", task: "Write who wants something, what goes wrong and what a child might learn. Give the cartoon a name.", action: "Edit my story idea" },
  { ...PRODUCTION_STEPS[0], title: "Write the dialogue", task: "Give each line a speaker. Read it aloud and leave time for a reply." },
  PRODUCTION_STEPS[1],
  { ...PRODUCTION_STEPS[2], title: "Choose a world", task: "Pick a place. Set out the furniture and props the actors need." },
  { id: "board", title: "Check the storyboard", task: "Read the scene titles in order. Follow a scene back to the editor to change its length or position.", action: "See scenes and running time" },
  { ...PRODUCTION_STEPS[3], title: "Direct the acting", task: "Choose an actor and one movement. Watch where their hands and feet land before adding more." },
  { id: "camera", title: "Frame the action", task: "Try a wide shot first. Move closer for a reaction. Preview the edges and apply the shots you want.", action: "Direct the camera" },
  { ...PRODUCTION_STEPS[4], title: "Record voices and mix sound", task: "Record one line at a time. Add music or effects and check that you can hear every word." },
  { ...PRODUCTION_STEPS[6], title: "Watch the whole episode", task: "Press Play cartoon. Check the sound, captions and handoffs between scenes." },
  { id: "review", title: "Review before rendering", task: "Open the readiness checks. Visit each flagged scene and make any needed changes. Keep a project backup.", action: "Check episode readiness" },
  { ...PRODUCTION_STEPS[7], title: "Render and save a movie", task: "Choose the resolution. Export and play the download. For longer episodes, save and check each part before joining." },
  { id: "publish", title: "Get ready for YouTube", task: "Review the thumbnail, title, credits and subtitles. Save the kit on your device. Nothing is posted automatically.", action: "Open YouTube preparation" },
];

export function guideProgress(data: GuideChecks, entire: boolean) {
  const steps: readonly GuideRow[] = entire ? ENTIRE_CARTOON : PRODUCTION_STEPS;
  const reviewed = new Set<GuideTarget>([...data.guidedReviewedSteps ?? [], ...data.episodeMilestones ?? []]);
  const done = (id: GuideTarget) => reviewed.has(id) && (!entire || id !== "voice" || reviewed.has("music"));
  const count = steps.filter(step => done(step.id)).length;
  const next = steps.find(step => !done(step.id));
  function change(id: GuideTarget, checked: boolean): GuideChecks {
    const selected = new Set(reviewed);
    const set = (key: GuideTarget) => checked ? selected.add(key) : selected.delete(key);
    set(id);
    if (entire && id === "voice") set("music");
    const guidedReviewedSteps = PRODUCTION_STEPS.map(s => s.id).filter(key => selected.has(key));
    return { guidedReviewedSteps, ...(entire ? { episodeMilestones: EXTRA_REVIEWS.filter(key => selected.has(key)) } : {}) };
  }
  return { steps, count, done, next, change };
}
