import { nextProductionStep, PRODUCTION_STEPS, reviewedForProject } from "../guided-production";
import type { Project } from "../model";

export function ProjectGuideProgress({ project, onOpen }: {
  project: Project;
  onOpen: () => void;
}) {
  const reviewed = reviewedForProject(project);
  const next = nextProductionStep(reviewed);
  const title = project.title;
  return <section className="project-guide-progress" aria-label={`Guided progress for ${title}`}>
      <p className="field-hint"><strong>{reviewed.length} of {PRODUCTION_STEPS.length} steps reviewed</strong></p>
      <progress aria-label={`Reviewed production steps for ${title}`} value={reviewed.length} max={PRODUCTION_STEPS.length} />
      <p className="field-hint">{next ? `Next: ${next.title}` : "All steps marked reviewed. Check the exported movie before sharing."}</p>
    <button className="button secondary small" aria-label={`Open guided production for ${title}`} onClick={onOpen}>
      {reviewed.length ? "Resume guided production" : "Open production checklist"}
    </button>
  </section>;
}
