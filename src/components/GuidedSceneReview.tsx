import { useMemo } from "react";
import type { Project } from "../model";
import type { ReadinessIssue } from "../readiness";
import { guidedReviewIssues } from "../guided-review";

export function GuidedSceneReview({ project, onReview }: {
  project: Project;
  onReview: (issue: ReadinessIssue) => void;
}) {
  const issues = useMemo(() => guidedReviewIssues(project), [project]);
  const sceneCount = new Set(issues.flatMap(issue => issue.sceneIndex === undefined ? [] : [issue.sceneIndex])).size;
  const blocking = issues.filter(issue => issue.blocking).length;
  return <details className="category-directions guided-scene-review">
    <summary>What needs attention? ({issues.length})</summary>
    <div className="category-directions-body">
      <p>{sceneCount} of {project.scenes.length} scenes flagged by these content checks. {blocking} blocking content issues.</p>
      <p className="field-hint">These are live suggestions, separate from your personal checklist. Quiet scenes and other creative choices may be intentional. No changes happen until you edit. Browser support, media decoding and export settings still need review in Finish My Cartoon.</p>
      {!issues.length && <p>No content suggestions from these checks. Watch and listen to the episode before sharing.</p>}
      {!!issues.length && <ul className="guided-review-items">
        {issues.map(issue => <li key={issue.id}>
          <strong>{issue.sceneIndex === undefined ? "Whole cartoon" : `Scene ${issue.sceneIndex + 1}: ${project.scenes[issue.sceneIndex].title}`}</strong>
          <p>{issue.title} · {issue.blocking ? "Needs attention" : "Review suggestion"}</p>
          <p className="field-hint">{issue.detail}</p>
          <button className="button secondary small" onClick={() => onReview(issue)}>
            {issue.sceneIndex === undefined ? "Review cartoon sound" : `Review scene ${issue.sceneIndex + 1}: ${issue.action === "voices" ? "voices" : issue.action === "captions" ? "captions" : "scene details"}`}
          </button>
        </li>)}
      </ul>}
    </div>
  </details>;
}
