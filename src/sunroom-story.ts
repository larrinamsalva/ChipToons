import { directCharacter, readDirections } from "./character-directions";
import { articulatedWorkshopCharacter } from "./little-fixers-articulated-workshop";
import { makeScene, uid, validateProject } from "./model";
import type { Emotion, Project, Scene, SceneElement } from "./model";
import type { CameraShot } from "./camera-shots";
import { starterProject } from "./planner";
import { readAudio } from "./audio-files";
import { blankLine, scriptCaptions, withScript } from "./script";
import { applyWorkshopTake } from "./picture-demo";
import { builtInSound } from "./sounds";
import { newAudioClip } from "./production";
import { elementBase } from "./timeline";
import lines from "./samples/sunroom/dialogue.json";

const voiceFiles = import.meta.glob<string>("./samples/sunroom/*.mp3", { query: "?inline", import: "default" });
export const SUNROOM_TITLE = "Milo & Bea • The Sneezing Book";
const titles = ["A book with a nose?", "A ticklish page", "Count with us", "The mystery blooms", "The flower dance"];
const directions = [
  "Walk over to the table, wave and smile",
  "Pick up the book, wait and hand it over",
  "Sit down, listen while they talk, stand up and look surprised",
  "Look surprised, jump and smile",
  "Wave, dance happily, cheer and smile",
];
const lengths = [[4.3, 2.3, 1], [2.2, 3, 6.2], [2.5, 6.9, 2.2, 2], [3, 1.6, 3], [3.5, 5.5, 3, 1]];
const positions = [305, 495];

function prop(name: NonNullable<SceneElement["prop"]>, x: number, y: number, scale: number): SceneElement {
  return { id: uid(), kind: "prop", name, prop: name, x, y, scale, characterId: "",
    rotation: 0, flip: false, emotion: "calm", motion: "still" };
}

function bloom(index: number) {
  const flower = prop("flower", 400, 255, .9);
  const frames = index === 2 ? [[0, 0, .12, 0], [11.5, 0, .12, 0], [12.3, 1, .44, 8], [14.8, 1, .44, -3]] :
    index === 3 ? [[0, 1, .44, -3], [1.65, 1, .39, 7], [2.4, 1, 1.03, -7], [3.1, 1, .9, 4], [4, 1, .9, 0], [14, 1, .9, -4]] :
      Array.from({length: 16}, (_, i) => [i, 1, .9, i % 2 ? 8 : -8]);
  flower.animation = { blink: false, idle: "none", keyframes: frames.map(([time, opacity, scale, rotation]) =>
    ({ ...elementBase(flower), time, scale, opacity, rotation, easing: "ease-in-out", id: uid() })) };
  return flower;
}

function shots(index: number, cast: SceneElement[], book: SceneElement): CameraShot[] {
  const [milo, bea] = cast;
  const shot = (start: number, end: number, zoom: number, target?: SceneElement, move = 0): CameraShot => ({
    id: uid(), start, end, style: target === book ? "detail" : target ? "close" : zoom > 1 ? "pair" : "wide",
    move, follow: false, targets: target ? [target.id] : zoom > 1 ? cast.map(c => c.id) : [],
    // Bias close-ups towards the other speaker. Keep both heads in frame
    // even when the flower jumps into view above the book.
    offset: { x: target === milo ? 50 : target === bea ? -50 : 0,
      y: target === book ? -116 : target ? -128 : -109 }, frame: { x: 400, y: 225, zoom },
    placement: "center", note: titles[index],
  });
  switch (index) {
    case 0: return [shot(0, 4.7, 1), shot(4.7, 9.1, 1.62, milo, .85), shot(9.1, 15, 1.46, undefined, .9)];
    case 1: return [shot(0, 4.6, 1.55), shot(4.6, 11.4, 1.66, book, 1), shot(11.4, 15, 1.6, bea, .8)];
    case 2: return [shot(0, 4.9, 1), shot(4.9, 10.5, 1.35, undefined, 1), shot(10.5, 15, 1.15, undefined, 1)];
    case 3: return [shot(0, 3.5, 1.49, bea), shot(3.5, 9.2, 1.48, book, .8), shot(9.2, 15, 1.43, undefined, 1)];
    default: return [shot(0, 4, 1.36), shot(4, 12.8, 1, undefined, 1), shot(12.8, 15, 1.18, undefined, 1.5)];
  }
}

/** The same direction compiler and ordinary editable tracks as the editor. */
export function sunroomStoryboard(): Project {
  const milo = { ...articulatedWorkshopCharacter("scout", true), name: "Milo",
    hair: "#482d35", skin: "#bf794f", shirt: "#067f8c" };
  const bea = { ...articulatedWorkshopCharacter("jo", true), name: "Bea",
    hair: "#863f32", skin: "#f5bc90", shirt: "#bf4357" };
  const project: Project = { ...starterProject("kindness"), characters: [milo, bea],
    templateId: "sunroom-story", visualStyle: "storybook-cinematic", title: SUNROOM_TITLE,
    plannedMinutes: 1.25, targetAge: "4–7", setting: "A sunny bookmaking workshop",
    idea: "Two friends hear a sneeze and investigate their book together.",
    lesson: "Take turns, listen closely and count together.",
    outline: { beginning: "Bea hears a sneeze.", conflict: "Can a book sneeze?",
      response: "They pass the book and count to three.", ending: "A flower tickled Bea's nose. Both friends dance." },
    scriptOptions: { pace: 125, pause: .65, seriesTitle: "Milo & Bea" },
    scenes: [], audioAssets: [], audioClips: [], captions: [], assets: [],
  };
  project.scenes = lines.map((dialogue, index) => {
    let scene: Scene = { ...makeScene(project.characters, index), title: titles[index], duration: 15,
      transition: "cut", background: "classroom", sunroom: "day", gentleDepth: true,
      narration: "", action: directions[index], props: "A book, a low table and a flower bookmark." };
    const actors = scene.elements.map((e,i) => ({ ...e, motion: "still" as const, scale: 1.25,
      x: i === 0 && index === 0 ? 114 : positions[i], y: 346, emotion: "happy" as const }));
    const book = prop("book", 400, 267, .62);
    const table = prop("table", 400, 342, 1.1);
    const seat = prop("bench", 305, 346, 1);
    scene.elements = [table, ...(index === 2 ? [seat] : []), ...actors, ...(index >= 2 ? [bloom(index)] : []), book];
    const cues = readDirections(directions[index]).map((step, i) => ({ ...step, seconds: lengths[index][i] }));
    scene = directCharacter(project, scene, actors[0].id, cues);
    if (index !== 1) {
      const other = index === 4 ? cues : readDirections(["wave and smile", "", "breathe and smile", "look surprised, shake your head, smile and wave"][index]);
      scene = directCharacter(project, scene, actors[1].id, other, { energy: .85 });
    }
    scene.cameraShots = shots(index, actors, book);
    return withScript(scene, {
      acting: directions[index], emotion: "Warm and curious",
      lines: dialogue.map(([who,,words]) => ({ ...blankLine("dialogue", String(words)),
        speakerId: project.characters[Number(who)].id })),
    });
  });
  return validateProject(project);
}

export async function sunroomStory() {
  let project = sunroomStoryboard();
  const context = new AudioContext({ sampleRate: 24000 });
  try {
    for (const [i, scene] of lines.entries()) {
      for (const [j, [actor, at,, mood]] of scene.entries()) {
        const path = "./samples/sunroom/" + i + "-" + j + ".mp3";
        const file = await (await fetch(await voiceFiles[path]())).blob();
        const name = project.characters[Number(actor)].name + " · synthetic " + (i+1) + "." + (j+1) + ".mp3";
        const voice = await readAudio(new File([file], name, { type: "audio/mpeg" }));
        const line = project.scenes[i].script!.lines[j];
        const take = await applyWorkshopTake(project, i, line, voice, context, Number(at), mood as Emotion);
        project = take.project;
      }
      project.captions = scriptCaptions(project, project.scenes[i]);
    }
  } finally { await context.close(); }
  const music = builtInSound("melody");
  project.audioAssets.push(music);
  project.audioClips.push({ ...newAudioClip(project, music, "music", 0),
    volume: .15, duration: 75, loop: true, fadeIn: .65, fadeOut: 2 });
  const effects = [["pickup", 1, 1.52], ["paper", 1, 7.85], ["place", 1, 11.08],
    ["sparkle", 3, 2.12], ["success", 4, 9.2]] as const;
  for (const [id, scene, at] of effects) {
    const sound = builtInSound(id);
    project.audioAssets.push(sound);
    project.audioClips.push({ ...newAudioClip(project, sound, "effects", scene, at), volume: .36 });
  }
  return validateProject(project);
}
