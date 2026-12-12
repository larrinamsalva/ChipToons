import { Modal } from "./Modal";
import { GuidedSceneReview } from "./GuidedSceneReview";
import type { Project } from "../model";
import type { ReadinessIssue } from "../readiness";
import { guideProgress } from "../guided-production";
import type { GuideChecks, GuideTarget } from "../guided-production";

export function GuidedProduction({ project, onClose, onStep, onReview, onChange, entire }: {
  entire: boolean;
  onChange: (reviewed: GuideChecks) => void;
  project: Project;
  onReview: (issue: ReadinessIssue) => void;
  onClose: () => void;
  onStep: (step: GuideTarget) => void;
}) {
  const { count, steps, next, done, change } = guideProgress(project, entire);
  return <Modal title={entire ? "Make an Entire Cartoon" : "My First Cartoon"} onClose={onClose} wide>
    <div className="guided-production">
      <p>Open any step. Return here when you are happy with your work and check its box. Uncheck a step to revisit it.</p>
      <p className="field-hint">Your choices travel with your project backup. Undo and redo also change them. Finish My Cartoon checks the actual movie requirements.</p>
      <div className="guided-progress">
        <label htmlFor="guided-production-progress">{count} of {steps.length} steps reviewed</label>
        <progress id="guided-production-progress" value={count} max={steps.length} />
      </div>
      <p>{next ? <>Suggested next step: <strong>{next.title}</strong></> : <strong>All {entire ? "twelve" : "eight"} steps marked reviewed. Check your downloaded movie before sharing.</strong>}</p>
      {next && <button className="button primary" onClick={() => onStep(next.id)}>Continue next step</button>}
      <GuidedSceneReview project={project} onReview={onReview} />
      <ol className="guided-production-list">
        {steps.map(step => <li key={step.id}>
          <div>
            <label className="guided-check">
              <input type="checkbox" checked={done(step.id)} onChange={event => onChange(change(step.id, event.target.checked))} />
              <strong>{step.title}</strong>
            </label>
            <p className="field-hint">{step.task}</p>
          </div>
          <button className="button secondary small" onClick={() => onStep(step.id)}>{step.action}</button>
          {entire && step.id === "voice" && <button className="button secondary small" onClick={() => onStep("music")}>Mix music and effects</button>}
        </li>)}
      </ol>
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Back to studio</button></div>
    </div>
  </Modal>;
}
