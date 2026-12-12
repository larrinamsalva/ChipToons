import { useState } from "react";
import type { Character, Asset } from "../model";
import { puppetTransforms } from "../puppet-model";
import type { PartRole, PuppetRig } from "../puppet-model";
import { PuppetArt } from "./PuppetArt";

export function PictureJointGuide({ character, assets, rig, choices, onChoose, aligned, onAlign }: {
  character: Character; assets: Asset[]; rig: PuppetRig; choices: ReadonlyArray<[PartRole, string]>;
  onChoose: (part: PartRole) => void; aligned: boolean; onAlign: () => void;
}) {
  const [selection, setSelection] = useState("");
  const [bend, setBend] = useState(0);
  const part = rig.parts.find(p => p.id === selection) ?? rig.parts.at(-1)!;
  const joints = { [part.id]: { x: 0, y: 0, angle: part.id === selection ? bend : 0 } };
  const world = puppetTransforms(rig, joints);
  const rest = puppetTransforms(rig);
  const label = (role: PartRole) => choices.find(([id]) => id === role)?.[1] ?? role;
  const next = choices.find(([id]) => !["artwork", "eyes", "mouth", "accessory", "hair"].includes(id)
    && !rig.parts.some(p => p.role === id));
  const box = rig.parts.map((p, i) => ({ x: rest[i].x - p.pivotX, y: rest[i].y - p.pivotY, w: p.width / 2, h: p.height / 2 }));
  const l = Math.min(...box.map(b => b.x - b.w)) - 48, t = Math.min(...box.map(b => b.y - b.h)) - 48;
  const w = Math.max(...box.map(b => b.x + b.w)) - l + 48, h = Math.max(...box.map(b => b.y + b.h)) - t + 48;
  const select = (id: string) => { setSelection(id); setBend(0); };
  return <details className="category-directions">
    <summary>Check my picture joints</summary>
    <div className="category-directions-body">
      <p>Keep each visible piece separately. Dots show where it turns. Lines connect it to its parent. Try a bend here before saving. The test bend stays in this preview.</p>
      {rig.parts.length === 1 && <p>One piece moves as a whole. Trace the next piece to make a bend.</p>}
      <svg role="img" aria-label="Picture puppet with joints and connecting lines" viewBox={[l,t,w,h].join(" ")}
        style={{ display: "block", maxWidth: "100%", width: 350, maxHeight: 335, margin: "0 auto", background: "#e3eee9", borderRadius: 14 }}>
        <PuppetArt character={{ ...character, puppet: rig }} assets={assets} emotion="calm" joints={joints} />
        {rig.parts.map((p, i) => {
          const parent = world[rig.parts.findIndex(q => q.id === p.parentId)];
          return parent && <line key={p.id} x1={parent.x} y1={parent.y} x2={world[i].x} y2={world[i].y}
            stroke="#26213b" strokeWidth={2.5} strokeDasharray="5 2" vectorEffect="non-scaling-stroke" />;
        })}
        {world.map((pt,i) => <circle key={rig.parts[i].id} cx={pt.x} cy={pt.y} r={rig.parts[i] === part ? 6 : 4}
          fill={rig.parts[i] === part ? "#ffbe45" : "white"} stroke="#211838" strokeWidth={2} />)}
      </svg>
      <div className="property-fields picture-grid">
        <label>Test a joint<select value={part.id} onChange={e => select(e.target.value)}>
          {rig.parts.map(p => <option value={p.id} key={p.id}>{label(p.role)}</option>)}
        </select></label>
        <label>Test bend in degrees
          <input type="range" min="-65" max="65" step="1" value={joints[part.id].angle}
            onChange={e => { setSelection(part.id); setBend(Number(e.target.value)); }} />
        </label>
      </div>
      <p>{label(part.role)} {part.parentId ? "moves with " + label(rig.parts.find(p => p.id === part.parentId)!.role) : "is the base"} · {joints[part.id].angle}°</p>
      <div className="animation-actions">
        <button className="button secondary" onClick={() => select(part.id)}>Straighten preview</button>
        {next && <button className="button secondary" onClick={() => onChoose(next[0])}>Trace next · {next[1]}</button>}
        <button className="button secondary" aria-pressed={aligned} onClick={onAlign}>
          {aligned ? "Undo leg alignment" : "Line up knees and ankles"}</button>
      </div>
      <p>Leg alignment needs two nearly upright legs, shins and feet. It changes the hinges without shifting the standing picture. Adding or removing a part resets alignment. Use Puppet Maker for individual pivots and hidden pieces.</p>
    </div>
  </details>;
}
