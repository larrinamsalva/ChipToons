import { useState } from "react";
import { directCharacter, readDirections } from "../character-directions";
import type { Direction } from "../character-directions";
import { interactionCharacter } from "../interaction-model";
import { elementName } from "../library";
import { validateProject } from "../model";
import type { Project, Scene } from "../model";
import { roundTime } from "../timeline";
import { Icon } from "./Icon";
import "./character-directions.css";

const examples = ["Wave, nod and smile", "Walk right, stop and look surprised", "Dance happily, then cheer",
  "Sit down, listen, then stand up", "Walk over to the table, pick up the book and smile"];
const memory = "chiptoons-direction-v1";
export function CharacterDirections({ project, scene, selected, onPreview, onApply }: {
  project: Project; scene: Scene; selected?: string; onPreview: (scene: Scene) => void;
  onApply: (next: Scene, id: string) => boolean;
}) {
  const cast = scene.elements.filter(interactionCharacter);
  const [choice, setChoice] = useState("");
  const actor = cast.find(e => e.id === choice) ?? cast.find(e => e.id === selected) ?? cast[0];
  const [words, setWords] = useState(examples[0]);
  const [steps, setSteps] = useState<Direction[]>([]);
  const [energy, setEnergy] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [camera, setCamera] = useState(false);
  const [permission, setPermission] = useState<Scene>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const change = (text: string) => {
    setSteps([]); setMessage(""); setError(""); setWords(text); setPermission(undefined);
  };
  const total = roundTime(steps.reduce((sum, step) => sum + roundTime(step.seconds / speed), 0));
  const busy = !!actor && (actor.motion !== "still" || !!actor.animation?.keyframes.length);
  const replace = permission === scene;
  function run(action: () => void) {
    setMessage(""); setError("");
    try { action(); } catch (e) {
      setError(e instanceof Error ? e.message : "Those directions could not be used. Your scene is safe.");
    }
  }
  function perform(preview: boolean) {
    run(() => {
      const next = directCharacter(project, scene, actor.id, steps, { speed, energy, camera, replace: preview || replace });
      validateProject({ ...project, scenes: project.scenes.map(s => s.id === scene.id ? next : s) });
      if (preview) onPreview(next);
      else if (onApply(next, actor.id)) {
        setPermission(undefined);
        setMessage("Added to the timeline. Press Play cartoon or select a diamond below to change a pose.");
      }
    });
  }
  if (!actor) return null;
  return <details className="actor-direction">
    <summary><Icon name="sparkles" size={21} /> Tell My Character What to Do</summary>
    <div className="direction-sheet">
      <label>Who's acting?
        <select value={actor.id} onChange={e => { setChoice(e.target.value); setPermission(undefined); setMessage(""); setError(""); }}>
          {cast.map(item => <option key={item.id} value={item.id}>{elementName(project, item)}</option>)}
        </select>
      </label>
      <label>What should they do?
        <textarea rows={2} maxLength={500} value={words} onChange={e => change(e.target.value)} />
      </label>
      <p>Use commas between actions. Try wave, nod, jump, point, wait, smile or look surprised. A full Workshop Character can also walk, jog, run or tiptoe left or right.</p>
      <div className="direction-tools">
        <label>Try an example
          <select value="" onChange={e => change(e.target.value)}>
            <option value="" disabled>Choose a direction</option>
            {examples.map(example => <option key={example}>{example}</option>)}
          </select>
        </label>
        <button className="button primary" onClick={() => run(() => setSteps(readDirections(words)))}>Plan the actions</button>
      </div>
      {!!steps.length && <>
        <strong>Timing · {total} of {scene.duration} seconds</strong>
        <ol>{steps.map((step, i) => <li key={i}>
          <label><span>{i + 1}. {step.label}</span>
            <input aria-label={"Seconds for " + step.label} type="number" min=".3" max="60" step=".1" value={step.seconds || ""}
              onChange={e => { setError(""); setMessage(""); setSteps(steps.map((s, n) =>
                i === n ? { ...s, seconds: Number(e.target.value) } : s)); }} />
          </label>
        </li>)}</ol>
        <details>
          <summary>Speed, gestures and camera</summary>
          <div className="direction-tools">
            <label>Speed<select value={speed} onChange={e => setSpeed(Number(e.target.value))}>
              <option value=".75">Slow</option><option value="1">Normal</option><option value="1.5">Quick</option>
            </select></label>
            <label>Joint movement<select value={energy} onChange={e => setEnergy(Number(e.target.value))}>
              <option value=".65">Gentle</option><option value="1">Natural</option><option value="1.2">Lively</option>
            </select></label>
          </div>
          <label className="inline-check"><input type="checkbox" checked={camera} onChange={e => setCamera(e.target.checked)} />
            Add an editable follow shot</label>
          <p>Use a clear path and keep one of each named prop in the scene. Listening adds a small nod. Add voices and music in Voices &amp; Sound.</p>
        </details>
        {busy && <label className="inline-check"><input type="checkbox" checked={replace}
          onChange={e => setPermission(e.target.checked ? scene : undefined)} />
          Replace this character’s movement and face keys when I apply. Keep my recordings.</label>}
        <div className="direction-tools">
          <button className="button secondary" onClick={() => perform(true)}>Preview directions</button>
          <button className="button primary" disabled={busy && !replace} onClick={() => perform(false)}>Apply to timeline</button>
        </div>
        <button className="button text" onClick={() => run(() => {
          localStorage.setItem(memory, JSON.stringify({ words, times: steps.map(s => s.seconds), energy, speed }));
          setMessage("Saved as your reusable sequence in this browser. Camera and replacement choices stay off when reused.");
        })}>Save as my reusable sequence</button>
      </>}
      <button className="button text" onClick={() => run(() => {
        const saved = localStorage.getItem(memory);
        if (!saved) throw new Error("Plan your actions and save a sequence here first.");
        const data = JSON.parse(saved);
        const parsed = readDirections(data.words);
        change(data.words); setEnergy(data.energy); setSpeed(data.speed); setCamera(false);
        setSteps(parsed.map((s, i) => ({ ...s, seconds: data.times[i] })));
      })}>Use my saved sequence</button>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </div>
  </details>;
}
