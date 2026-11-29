import type { Project } from "../model";

export function SceneReviewProgress({ project, selected, onToggle }: {
  project: Project;
  selected: number;
  onToggle: (reviewed: boolean) => void;
}) {
  const count = project.scenes.filter(scene => scene.creatorReviewed === true).length;
  const current = project.scenes[selected];
  return <section className="scene-review-progress" aria-label="Scene review progress">
    <p><strong>{count} of {project.scenes.length} scenes reviewed</strong></p>
    <progress aria-label="Reviewed storyboard scenes" value={count} max={project.scenes.length} />
    <label><input type="checkbox" checked={current.creatorReviewed === true} onChange={event => onToggle(event.target.checked)} />
      Mark scene {selected + 1} reviewed
    </label>
    <p className="field-hint">Your personal review marks are saved with the project. After editing a reviewed scene, revisit it and uncheck if needed. This does not certify movie quality.</p>
  </section>;
}
