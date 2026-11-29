import { useEffect, useState } from "react";
import { nextProductionStep, PRODUCTION_STEPS, productionGuideKey, readProjectGuide } from "../guided-production";

export function ProjectGuideProgress({ projectId, title, onOpen }: {
  projectId: string;
  title: string;
  onOpen: () => void;
}) {
  const [reviewed, setReviewed] = useState(() => readProjectGuide(projectId));
  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === null || event.key === productionGuideKey(projectId)) {
        setReviewed(readProjectGuide(projectId));
      }
    }
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [projectId]);
  const next = reviewed === null ? undefined : nextProductionStep(reviewed);
  return <section className="project-guide-progress" aria-label={`Guided progress for ${title}`}>
    {reviewed === null ? <p className="field-hint">Saved checklist progress unavailable in this browser.</p> : <>
      <p className="field-hint"><strong>{reviewed.length} of {PRODUCTION_STEPS.length} steps reviewed</strong></p>
      <progress aria-label={`Reviewed production steps for ${title}`} value={reviewed.length} max={PRODUCTION_STEPS.length} />
      <p className="field-hint">{next ? `Next: ${next.title}` : "All steps marked reviewed. Check the exported movie before sharing."}</p>
    </>}
    <button className="button secondary small" aria-label={`Open guided production for ${title}`} onClick={onOpen}>
      {reviewed?.length ? "Resume guided production" : "Open production checklist"}
    </button>
  </section>;
}
