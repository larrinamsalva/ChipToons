import { guideProgress, reviewedForProject } from "../guided-production";
import type { Project } from "../model";

export function ProjectGuideProgress({ project, onOpen }: {
  project: Project;
  onOpen: () => void;
}) {
  const { steps, next, count } = guideProgress({
    guidedReviewedSteps: reviewedForProject(project), episodeMilestones: project.episodeMilestones,
  }, !!project.episodeMilestones);
  const title = project.title;
  return <section className="project-guide-progress" aria-label={`Guided progress for ${title}`}>
      <p className="field-hint"><strong>{count} of {steps.length} steps reviewed</strong></p>
      <progress aria-label={`Reviewed production steps for ${title}`} value={count} max={steps.length} />
      <p className="field-hint">{next ? `Next: ${next.title}` : "All steps marked reviewed. Check the exported movie before sharing."}</p>
    <button className="button secondary small" aria-label={`Open guided production for ${title}`} onClick={onOpen}>
      {count ? "Resume guided production" : "Open production checklist"}
    </button>
  </section>;
}
