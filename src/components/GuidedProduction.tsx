import { Modal } from "./Modal";
import { GuidedSceneReview } from "./GuidedSceneReview";
import type { Project } from "../model";
import type { ReadinessIssue } from "../readiness";
import { PRODUCTION_STEPS, nextProductionStep } from "../guided-production";
import type { ProductionStepId } from "../guided-production";

export function GuidedProduction({ project, onClose, onStep, onReview, onChange }: {
  onChange: (reviewed: ProductionStepId[]) => void;
  project: Project;
  onReview: (issue: ReadinessIssue) => void;
  onClose: () => void;
  onStep: (step: ProductionStepId) => void;
}) {
  const reviewed = project.guidedReviewedSteps ?? [];
  const next = nextProductionStep(reviewed);
  function toggle(id: ProductionStepId, checked: boolean) {
    onChange(checked ? [...new Set([...reviewed, id])] : reviewed.filter(step => step !== id));
  }
  return <Modal title="My First Cartoon" onClose={onClose} wide>
    <div className="guided-production">
      <p>Follow these eight steps in order, or jump to any studio you need. Mark a step reviewed only when you are happy with your work. You can uncheck it and revisit it at any time.</p>
      <p className="field-hint">This is your personal checklist, not an automatic quality or export check. The Finish My Cartoon readiness checks still apply. Progress is saved with this cartoon and included in editable project backups. Undo or redo can also change reviewed steps.</p>
      <div className="guided-progress">
        <label htmlFor="guided-production-progress">{reviewed.length} of {PRODUCTION_STEPS.length} steps reviewed</label>
        <progress id="guided-production-progress" value={reviewed.length} max={PRODUCTION_STEPS.length} />
      </div>
      <p>{next ? <>Suggested next step: <strong>{next.title}</strong></> : <strong>All eight steps marked reviewed. Check your downloaded movie before sharing.</strong>}</p>
      {next && <button className="button primary" onClick={() => onStep(next.id)}>Continue next step</button>}
      <GuidedSceneReview project={project} onReview={onReview} />
      <ol className="guided-production-list">
        {PRODUCTION_STEPS.map(step => <li key={step.id}>
          <div>
            <label className="guided-check">
              <input type="checkbox" checked={reviewed.includes(step.id)} onChange={event => toggle(step.id, event.target.checked)} />
              <strong>{step.title}</strong>
            </label>
            <p className="field-hint">{step.task}</p>
          </div>
          <button className="button secondary small" onClick={() => onStep(step.id)}>{step.action}</button>
        </li>)}
      </ol>
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Back to studio</button></div>
    </div>
  </Modal>;
}
