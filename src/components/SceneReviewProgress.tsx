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
    <p className="field-hint">Your personal review marks are saved with the project. Changing a reviewed scene, its linked audio or captions, or shared character designs and artwork used in it returns it to Not reviewed. Recheck after watching it again. Changes to overlapping episode sound or its source also reopen affected scenes; mixer changes reopen all reviewed scenes. Other global visual settings and overall story flow still need manual review. This does not certify movie quality.</p>
  </section>;
}
