import { validReviewedSteps } from "./guided-production";
import type { ProductionStepId } from "./guided-production";
import { storyCardIssue } from "./story-card-model";
import type { StoryCard } from "./story-card-model";
import { shotIssue } from "./camera-shots";
import type { CameraShot } from "./camera-shots";
import { isAtmosphere, validSoundLinks } from "./sound-cues";
import type { AtmosphereId } from "./sound-cues";
import { participationIssue } from "./participation-model";
import type { Participation } from "./participation-model";
import { focusIssue } from "./focus-model";
import type { FocusGraphic } from "./focus-model";
import { learningIssue, transformIssue, validAppearance } from "./transform-model";
import type { LearningStep, ObjectTrack, PropAppearance } from "./transform-model";
import { interactionIssue } from "./interaction-model";
import { validFrameSequence } from "./frame-sequence-model";
import type { FrameSequence } from "./frame-sequence-model";
import type { Interaction } from "./interaction-model";
import { MAX_MOUTH_SAMPLE_BYTES, validVoiceMouthTracks } from "./voice-mouth-model";
import type { VoiceMouthTrack } from "./voice-mouth-model";
import { validPuppet } from "./puppet-model";
import type { PuppetRig } from "./puppet-model";
import { emptyProduction, validProduction } from "./media-model";
import { validateScripts, validVoiceNotes } from "./script-model";
import type { SceneScript, ScriptOptions, VoiceNotes } from "./script-model";
import { picturePanelValid } from "./picture-model";
import type { PicturePanel } from "./picture-model";
import { CHAPTERS } from "./story-model";
import type { ChapterId, CreationSource } from "./story-model";
import type { AudioClip, Production } from "./media-model";
import {
  validElementAnimation,
  validCameraAnimation,
  validBackgroundAnimation,
  MAX_PROJECT_KEYS,
} from "./animation-model";
import type {
  ElementAnimation,
  CameraAnimation,
  BackgroundAnimation,
} from "./animation-model";
import {
  colorValid,
  validCrop,
  validDrawing,
  POSES,
  PROPS,
  SCENERY_DEPTHS,
  numberIn,
  rasterSignature,
} from "./art-model";
import type { Crop, DrawingDocument, Pose, PropName, SceneryDepth } from "./art-model";
export const SCHEMA_VERSION = 4 as const;
export const BACKGROUNDS = [
  "meadow",
  "playground",
  "classroom",
  "moonlight",
  "house",
  "bedroom",
  "forest",
  "garden",
  "beach",
  "town",
  "magical",
] as const;
export type Background = (typeof BACKGROUNDS)[number];
export type Emotion =
  "happy" | "sad" | "surprised" | "calm" | "excited" | "worried";
export type Motion =
  | "still"
  | "enter-left"
  | "enter-right"
  | "walk"
  | "bounce"
  | "spin"
  | "grow"
  | "fade";
export type Mood =
  "gentle" | "funny" | "adventurous" | "magical" | "educational";
export interface Character {
  id: string;
  name: string;
  shirt: string;
  skin: string;
  hair: string;
  accessory: "none" | "bow" | "cap";
  puppet?: PuppetRig;
  seriesCastId?: string;
  voice?: VoiceNotes;
  assetId?: string;
}
export interface Asset {
  id: string;
  name: string;
  type: "image";
  mime: "image/png" | "image/jpeg" | "image/webp";
  dataUrl: string;
  drawing?: DrawingDocument;
  sourceWidth?: number;
  sourceHeight?: number;
}
export interface SceneElement {
  id: string;
  characterId: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flip: boolean;
  emotion: Emotion;
  motion: Motion;
  kind?: "character" | "prop" | "art";
  assetId?: string;
  /** Opt-in ordered PNG frames for this editable art element. */
  frameSequence?: FrameSequence;
  prop?: PropName;
  propAppearance?: PropAppearance;
  pose?: Pose;
  opacity?: number;
  flipY?: boolean;
  width?: number;
  height?: number;
  crop?: Crop;
  name?: string;
  appearance?: Partial<
    Pick<Character, "shirt" | "skin" | "hair" | "accessory">
  >;
  sourceLibraryId?: string;
  backdrop?: boolean;
  sceneryDepth?: SceneryDepth;
  animation?: ElementAnimation;
  voiceMouth?: VoiceMouthTrack[];
}
export interface SceneGroundPoint { x: number; y: number }
export const SUNROOM_LIGHTS = ["day", "rain", "snow", "night"] as const;
export type SunroomLight = typeof SUNROOM_LIGHTS[number];

export interface Scene {
  /** Creator-marked review, not automatic quality or export certification. */
  creatorReviewed?: boolean;
  picturePanel?: PicturePanel;
  storyCard?: StoryCard;
  script?: SceneScript;
  chapter?: ChapterId;
  question?: string;
  id: string;
  title: string;
  narration: string;
  dialogue: string;
  duration: number;
  background: Background;
  camera: "wide" | "close";
  transition: "cut" | "fade";
  action: string;
  props: string;
  audioRefs: string[];
  elements: SceneElement[];
  cameraAnimation?: CameraAnimation;
  cameraShots?: CameraShot[];
  backgroundAnimation?: BackgroundAnimation;
  gentleDepth?: boolean;
  sunroom?: SunroomLight;
  /** Creator-set flat Stage reference, sampled from a planted foot. Editor guide only. */
  footGroundY?: number;
  /** One or two creator-set sole positions; two define a bounded linear guide. */
  footGroundPoints?: SceneGroundPoint[];
  suggestedAtmosphere?: AtmosphereId;
  interactions?: Interaction[];
  objectTracks?: ObjectTrack[];
  learningSteps?: LearningStep[];
  focusGraphics?: FocusGraphic[];
  participation?: Participation[];
}
export interface Outline {
  beginning: string;
  conflict: string;
  response: string;
  ending: string;
}
export interface Project extends Production {
  /** Creator-reviewed production steps; not an export readiness guarantee. */
  guidedReviewedSteps?: ProductionStepId[];
  scriptOptions?: ScriptOptions;
  creationSource?: CreationSource;
  pictureSourceId?: string;
  templateId?: string;
  mediaVersion?: 1;
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  title: string;
  idea: string;
  lesson: string;
  setting: string;
  mood: Mood;
  artStyle: string;
  /** Optional, project-wide non-destructive render finish. Legacy projects remain unchanged. */
  visualStyle?: "storybook-cinematic";
  targetAge: string;
  plannedMinutes: number;
  outline: Outline;
  characters: Character[];
  scenes: Scene[];
  assets: Asset[];
  status: "draft" | "ready";
  createdAt: string;
  updatedAt: string;
}
export interface IdeaInput {
  idea: string;
  title: string;
  names: string;
  setting: string;
  lesson: string;
  mood: Mood;
  artStyle: string;
  targetAge: string;
  plannedMinutes: number;
}
export interface StoryProvider {
  readonly name: string;
  plan(input: IdeaInput): Promise<Project>;
}
export function uid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // getRandomValues also works on local HTTP previews, outside a secure context.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
export const clone = <T>(value: T): T => structuredClone(value);
export const totalDuration = (project: Project) =>
  project.scenes.reduce((sum, s) => sum + s.duration, 0);
export function durationLabel(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;
}
export function makeScene(characters: Character[], index = 0): Scene {
  return {
    id: uid(),
    title: `A new moment ${index + 1}`,
    narration: "What happens in this part of the story?",
    dialogue: "",
    duration: 8,
    background: "meadow",
    camera: "wide",
    transition: "fade",
    action: "The characters take a moment together.",
    props: "",
    audioRefs: [],
    elements: characters.slice(0, 2).map((c, i) => ({
      id: uid(),
      characterId: c.id,
      x: 310 + i * 230,
      y: 340,
      scale: 1,
      rotation: 0,
      flip: false,
      emotion: "happy",
      motion: i ? "enter-right" : "still",
    })),
  };
}
export const MAX_PROJECT_BYTES = 64 * 1024 * 1024;
export const MAX_ASSET_BYTES = 4 * 1024 * 1024;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
function validString(v: unknown, max = 6000): v is string {
  return typeof v === "string" && v.length <= max;
}
function bounded(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}
/** Bounds the authored span; guide samples outside the two points are not inferred. */
export function validGroundSlope(first: SceneGroundPoint, second: SceneGroundPoint): boolean {
  return [first, second].every(point => bounded(point.x, 0, 800) && bounded(point.y, 0, 450)) &&
    Math.abs(second.x - first.x) >= 80 &&
    Math.abs(second.y - first.y) <= Math.abs(second.x - first.x) * 0.5;
}
function validFootGroundPoints(value: unknown, flatY: unknown): boolean {
  if (!Array.isArray(value) || value.length < 1 || value.length > 2 ||
      !value.every(point => isRecord(point) && bounded(point.x, 0, 800) && bounded(point.y, 0, 450)))
    return false;
  const [first, second] = value as SceneGroundPoint[];
  if (first.y !== flatY) return false;
  return !second || validGroundSlope(first, second);
}
function oneOf<T extends string>(v: unknown, choices: readonly T[]): v is T {
  return typeof v === "string" && choices.includes(v as T);
}
const validColor = (v: unknown) =>
  typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const fail = (): never => {
  throw new Error(
    "This backup has invalid or unsupported project data. Your current work is unchanged.",
  );
};

// Validate the whole graph before either importing or rendering untrusted data.
export function validateProject(value: unknown): Project {
  if (!isRecord(value)) return fail();
  if (value.schemaVersion === 1) return validateProject(migrateV1(value));
  if (value.schemaVersion === 2) return validateProject(migrateV2(value));
  if (value.schemaVersion === 3) return validateProject(migrateV3(value));
  const p = value;
  if (
    p.schemaVersion !== SCHEMA_VERSION ||
    (p.guidedReviewedSteps !== undefined && !validReviewedSteps(p.guidedReviewedSteps)) ||
    (p.mediaVersion !== undefined && p.mediaVersion !== 1) ||
    (p.creationSource !== undefined &&
      !oneOf(p.creationSource, ["thought", "sketch", "image"])) ||
    (p.templateId !== undefined && !validString(p.templateId, 80)) ||
    !validString(p.id, 100) ||
    !p.id ||
    !validString(p.title, 160) ||
    !p.title.trim() ||
    !validString(p.idea) ||
    !validString(p.lesson, 500) ||
    !validString(p.setting, 300) ||
    !oneOf(p.mood, [
      "gentle",
      "funny",
      "adventurous",
      "magical",
      "educational",
    ]) ||
    !validString(p.artStyle, 100) ||
    (p.visualStyle !== undefined && p.visualStyle !== "storybook-cinematic") ||
    !validString(p.targetAge, 50) ||
    !bounded(p.plannedMinutes, 1, 30) ||
    !oneOf(p.status, ["draft", "ready"]) ||
    !validString(p.createdAt, 40) ||
    !validString(p.updatedAt, 40) ||
    !Number.isFinite(Date.parse(p.createdAt)) ||
    !Number.isFinite(Date.parse(p.updatedAt)) ||
    !isRecord(p.outline) ||
    !["beginning", "conflict", "response", "ending"].every((k) =>
      validString((p.outline as Record<string, unknown>)[k]),
    ) ||
    !Array.isArray(p.characters) ||
    p.characters.length < 1 ||
    p.characters.length > 20 ||
    !Array.isArray(p.scenes) ||
    p.scenes.length < 1 ||
    p.scenes.length > 120 ||
    !Array.isArray(p.assets) ||
    p.assets.length > 40
  )
    return fail();
  const ids = new Set<string>();
  let keyCount = 0, mouthBytes = 0;
  function animationId(id: unknown) {
    unique(id);
    if (++keyCount > MAX_PROJECT_KEYS) fail();
  }
  function unique(id: unknown) {
    if (!validString(id, 100) || !id || ids.has(id)) fail();
    ids.add(id as string);
  }
  const assetIds = new Set<string>();
  const assetLookup = new Map<string, Asset>();
  for (const asset of p.assets) {
    if (
      !isRecord(asset) ||
      !validString(asset.name, 160) ||
      asset.type !== "image" ||
      !oneOf(asset.mime, ["image/png", "image/jpeg", "image/webp"]) ||
      typeof asset.dataUrl !== "string" ||
      asset.dataUrl.length > MAX_ASSET_BYTES * 1.38 ||
      !asset.dataUrl.startsWith(`data:${asset.mime};base64,`) ||
      !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(
        asset.dataUrl,
      ) ||
      (asset.drawing !== undefined && !validDrawing(asset.drawing)) ||
      ((asset.sourceWidth !== undefined || asset.sourceHeight !== undefined) &&
        (!numberIn(asset.sourceWidth, 1, 24000000) ||
          !numberIn(asset.sourceHeight, 1, 24000000) ||
          asset.sourceWidth * asset.sourceHeight > 24000000)) ||
      !rasterSignature(asset.dataUrl, asset.mime)
    )
      return fail();
    unique(asset.id);
    assetIds.add(asset.id as string);
    assetLookup.set(asset.id as string, asset as unknown as Asset);
  }
  if (p.pictureSourceId !== undefined && (typeof p.pictureSourceId !== "string" || !assetIds.has(p.pictureSourceId))) return fail();
  const characterIds = new Set<string>();
  const puppetParts = new Map<string, Set<string>>();
  for (const c of p.characters) {
    if (
      !isRecord(c) ||
      !validString(c.name, 80) ||
      !c.name.trim() ||
      ![c.shirt, c.hair, c.skin].every(validColor) ||
      !oneOf(c.accessory, ["none", "bow", "cap"]) ||
      (c.assetId !== undefined && !assetIds.has(c.assetId as string)) ||
      (c.seriesCastId !== undefined && (!validString(c.seriesCastId, 100) || !c.seriesCastId.trim())) ||
      (c.voice !== undefined && !validVoiceNotes(c.voice)) ||
      (c.puppet !== undefined && !validPuppet(c.puppet, assetIds))
    )
      return fail();
    unique(c.id);
    characterIds.add(c.id as string);
    const rig = c.puppet as PuppetRig | undefined;
    if (rig) puppetParts.set(c.id as string, new Set(rig.parts.map(part => part.id)));
  }
  for (const s of p.scenes) {
    if (
      !isRecord(s) ||
      (s.creatorReviewed !== undefined && typeof s.creatorReviewed !== "boolean") ||
      !validString(s.title, 160) ||
      !s.title.trim() ||
      !validString(s.narration) ||
      !validString(s.dialogue) ||
      (s.picturePanel !== undefined && (!p.pictureSourceId || !picturePanelValid(s.picturePanel))) ||
      (s.chapter !== undefined && !CHAPTERS.some((c) => c.id === s.chapter)) ||
      (s.question !== undefined && !validString(s.question, 500)) ||
      !bounded(s.duration, 2, 120) ||
      !oneOf(s.background, BACKGROUNDS) ||
      !oneOf(s.camera, ["wide", "close"]) ||
      (s.sunroom !== undefined && !SUNROOM_LIGHTS.includes(s.sunroom as SunroomLight)) ||
      (s.gentleDepth !== undefined && typeof s.gentleDepth !== "boolean") ||
      (s.footGroundY !== undefined && !bounded(s.footGroundY, 0, 450)) ||
      (s.footGroundPoints !== undefined && !validFootGroundPoints(s.footGroundPoints, s.footGroundY)) ||
      !oneOf(s.transition, ["cut", "fade"]) ||
      !validString(s.action) ||
      !validString(s.props, 500) ||
      !Array.isArray(s.audioRefs) ||
      s.audioRefs.length > 20 ||
      !s.audioRefs.every((a) => validString(a, 100)) ||
      !Array.isArray(s.elements) ||
      s.elements.length > 20
    )
      return fail();
    unique(s.id);
    for (const e of s.elements) {
      if (
        !isRecord(e) ||
        !oneOf(e.kind ?? "character", ["character", "prop", "art"]) ||
        ((e.kind === undefined || e.kind === "character") &&
          !characterIds.has(e.characterId as string)) ||
        (e.kind === "prop" && !oneOf(e.prop, PROPS)) ||
        (e.propAppearance !== undefined && (e.kind !== "prop" || !!e.assetId || !validAppearance(e.prop as PropName, e.propAppearance))) ||
        (e.kind === "art" && !assetIds.has(e.assetId as string)) ||
        (e.assetId !== undefined && !assetIds.has(e.assetId as string)) ||
        (e.frameSequence !== undefined &&
          !validFrameSequence(e.frameSequence, e as unknown as SceneElement, assetLookup, s.duration as number)) ||
        (e.pose !== undefined && !oneOf(e.pose, POSES)) ||
        (e.opacity !== undefined && !numberIn(e.opacity, 0, 1)) ||
        (e.flipY !== undefined && typeof e.flipY !== "boolean") ||
        (e.width !== undefined && !numberIn(e.width, 10, 1600)) ||
        (e.height !== undefined && !numberIn(e.height, 10, 900)) ||
        (e.crop !== undefined && !validCrop(e.crop)) ||
        (e.name !== undefined && !validString(e.name, 80)) ||
        (e.sourceLibraryId !== undefined &&
          !validString(e.sourceLibraryId, 100)) ||
        (e.backdrop !== undefined && typeof e.backdrop !== "boolean") ||
        (e.sceneryDepth !== undefined && (!oneOf(e.sceneryDepth, SCENERY_DEPTHS) ||
          e.characterId !== "" || (e.kind !== "prop" && e.kind !== "art"))) ||
        (e.appearance !== undefined &&
          (!isRecord(e.appearance) ||
            !Object.entries(e.appearance).every(([k, v]) =>
              k === "accessory"
                ? oneOf(v, ["none", "bow", "cap"])
                : ["shirt", "skin", "hair"].includes(k) && colorValid(v),
            ))) ||
        !bounded(e.x, 0, 800) ||
        !bounded(e.y, 50, 450) ||
        !bounded(e.scale, 0.3, 2) ||
        !bounded(e.rotation, -180, 180) ||
        typeof e.flip !== "boolean" ||
        !oneOf(e.emotion, [
          "happy",
          "sad",
          "surprised",
          "calm",
          "excited",
          "worried",
        ]) ||
        !oneOf(e.motion, [
          "still",
          "enter-left",
          "enter-right",
          "walk",
          "bounce",
          "spin",
          "grow",
          "fade",
        ])
      )
        return fail();
      unique(e.id);
      if (e.voiceMouth !== undefined &&
          ((e.kind !== undefined && e.kind !== "character") ||
           !validVoiceMouthTracks(e.voiceMouth, e.characterId, length => (mouthBytes += length) <= MAX_MOUTH_SAMPLE_BYTES)))
        return fail();
      if (
        e.animation !== undefined &&
        !validElementAnimation(e.animation, s.duration as number, animationId, puppetParts.get(e.characterId as string))
      )
        fail();
    }
    if (interactionIssue(s.interactions, s.duration as number, s.elements as SceneElement[])) fail();
    for (const action of (s.interactions ?? []) as Interaction[]) unique(action.id);
    const scene = s as unknown as Scene;
    if (s.suggestedAtmosphere !== undefined && !isAtmosphere(s.suggestedAtmosphere)) fail();
    if (transformIssue(s.objectTracks, scene, assetIds, unique) || learningIssue(s.learningSteps, scene, unique) ||
      participationIssue(s.participation, scene, unique) || focusIssue(s.focusGraphics, scene, unique)) fail();
    const elementIds = new Set(
      s.elements.map((e) => (e as Record<string, unknown>).id as string),
    );
    if (
      s.cameraAnimation !== undefined &&
      !validCameraAnimation(
        s.cameraAnimation,
        s.duration as number,
        elementIds,
        animationId,
      )
    )
      fail();
    if (
      s.backgroundAnimation !== undefined &&
      !validBackgroundAnimation(
        s.backgroundAnimation,
        s.duration as number,
        animationId,
      )
    )
      fail();
    if (shotIssue(s.cameraShots, scene, unique) || storyCardIssue(s.storyCard, scene.duration)) fail();
  }
  const sceneMap = new Map<string, { duration: number; start: number }>();
  let offset = 0;
  for (const scene of p.scenes) {
    sceneMap.set(scene.id as string, {
      duration: scene.duration as number,
      start: offset,
    });
    offset += scene.duration as number;
  }
  if (!validProduction(p, unique, characterIds, sceneMap) || !validateScripts(p, unique, characterIds) ||
    !validSoundLinks(p.audioClips as AudioClip[], p.scenes as Scene[])) return fail();
  if (
    new TextEncoder().encode(JSON.stringify(value)).byteLength >
    MAX_PROJECT_BYTES
  )
    throw new Error(
      "This project exceeds the 64 MB portable project limit. Remove unused artwork/audio sources or use shorter originals.",
    );
  // Keep validated data detached from the caller. Rendering uses text nodes and raster images.
  return JSON.parse(JSON.stringify(value)) as Project;
}
export function parseBackup(text: string): Project {
  if (new TextEncoder().encode(text).byteLength > MAX_PROJECT_BYTES)
    throw new Error("This backup is too large. The limit is 64 MB.");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid project JSON.");
  }
  return validateProject(value);
}
// Lazy, non-destructive migration: originals stay untouched until the next successful save.
export function migrateV1(
  value: Record<string, unknown>,
): Record<string, unknown> {
  const copy = clone(value);
  copy.schemaVersion = 2;
  if (Array.isArray(copy.scenes))
    for (const scene of copy.scenes) {
      if (isRecord(scene) && Array.isArray(scene.elements))
        scene.elements = scene.elements.map((e) =>
          isRecord(e)
            ? {
                ...e,
                kind: "character",
                pose: "standing",
                opacity: 1,
                flipY: false,
              }
            : e,
        );
    }
  return copy;
}
export function duplicateProject(source: Project): Project {
  const copy = clone(source);
  copy.id = uid();
  copy.title = `${source.title.slice(0, 150)} (copy)`;
  copy.createdAt = copy.updatedAt = new Date().toISOString();
  return copy;
}

// v2 artwork and legacy presets are preserved verbatim; explicit animation is opt-in.
export function migrateV2(
  value: Record<string, unknown>,
): Record<string, unknown> {
  const copy = clone(value);
  copy.schemaVersion = 3;
  // Animation fields did not exist in v2. Never interpret unvalidated extension data.
  if (Array.isArray(copy.scenes))
    for (const scene of copy.scenes) {
      if (!isRecord(scene)) continue;
      if (
        scene.cameraAnimation !== undefined ||
        scene.backgroundAnimation !== undefined ||
        (Array.isArray(scene.elements) &&
          scene.elements.some((e) => isRecord(e) && e.animation !== undefined))
      )
        fail();
    }
  return copy;
}

export function migrateV3(
  value: Record<string, unknown>,
): Record<string, unknown> {
  if (
    ["audioAssets", "audioClips", "captions", "mixer", "captionStyle"].some(
      (k) => value[k] !== undefined,
    )
  )
    return fail();
  return { ...clone(value), schemaVersion: 4, ...emptyProduction() };
}
