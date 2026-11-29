import type { Project, Scene } from "./model";

function same(a: unknown, b: unknown): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

function content(scene: Scene) {
  const rest = { ...scene };
  delete rest.creatorReviewed;
  return rest;
}

function changedIds<T extends { id: string }>(before: T[], after: T[]): Set<string> {
  if (before === after) return new Set();
  const old = new Map(before.map(item => [item.id, item]));
  const next = new Map(after.map(item => [item.id, item]));
  return new Set([...new Set([...old.keys(), ...next.keys()])].filter(id => !same(old.get(id), next.get(id))));
}

function usesChangedArtwork(project: Project, scene: Scene, characters: Set<string>, assets: Set<string>): boolean {
  if (!characters.size && !assets.size) return false;
  const changedAsset = (id?: string) => id !== undefined && assets.has(id);
  if (scene.picturePanel && changedAsset(project.pictureSourceId)) return true;
  if (scene.objectTracks?.some(track => track.states.some(state => state.art.kind === "image" && changedAsset(state.art.assetId)))) return true;
  for (const element of scene.elements) {
    if (changedAsset(element.assetId) || element.frameSequence?.assetIds.some(changedAsset)) return true;
    if (element.kind === "prop" || element.kind === "art") continue;
    if (characters.has(element.characterId)) return true;
    const character = project.characters.find(item => item.id === element.characterId);
    if (changedAsset(character?.assetId) ||
      character?.puppet?.parts.some(part => changedAsset(part.assetId) || changedAsset(part.alternateAssetId))) return true;
  }
  return false;
}

function sceneOffsets(project: Project) {
  let start = 0;
  return new Map(project.scenes.map(scene => {
    const entry = [scene.id, start] as const;
    start += scene.duration;
    return entry;
  }));
}

// Include only episode-wide clips overlapping this scene, with their
// scene-relative start. Moving a scene can change the sound it encounters.
function globalAudio(project: Project, scene: Scene, start: number) {
  return project.audioClips.filter(clip => !clip.sceneId &&
    clip.start < start + scene.duration && clip.start + clip.duration > start)
    .map(clip => ({ clip, relativeStart: clip.start - start }));
}

// Reopen reviews for authored scene content, scene-linked audio/captions,
// or changed shared artwork and cast used by the scene. Manual marks are
// not content edits. Undo/redo restores historical project snapshots.
export function reopenEditedSceneReviews(previous: Project, next: Project): Project {
  if (previous.id !== next.id || !previous.scenes.some(scene => scene.creatorReviewed)) return next;
  const oldScenes = new Map(previous.scenes.map(scene => [scene.id, scene]));
  const changedCharacters = changedIds(previous.characters, next.characters);
  const changedAssets = changedIds(previous.assets, next.assets);
  const changedAudio = changedIds(previous.audioAssets, next.audioAssets);
  const mixerChanged = !same(previous.mixer, next.mixer);
  const oldOffsets = sceneOffsets(previous), newOffsets = sceneOffsets(next);
  const hasGlobalAudio = previous.audioClips.some(clip => !clip.sceneId) || next.audioClips.some(clip => !clip.sceneId);
  let changed = false;
  const scenes = next.scenes.map(scene => {
    const old = oldScenes.get(scene.id);
    if (!old?.creatorReviewed || !scene.creatorReviewed) return scene;
    const sceneChanged = old !== scene && !same(content(old), content(scene));
    const audioChanged = previous.audioClips !== next.audioClips &&
      !same(previous.audioClips.filter(clip => clip.sceneId === scene.id), next.audioClips.filter(clip => clip.sceneId === scene.id));
    const captionsChanged = previous.captions !== next.captions &&
      !same(previous.captions.filter(caption => caption.sceneId === scene.id), next.captions.filter(caption => caption.sceneId === scene.id));
    const artworkChanged = usesChangedArtwork(next, scene, changedCharacters, changedAssets);
    const oldGlobal = hasGlobalAudio ? globalAudio(previous, old, oldOffsets.get(old.id)!) : [];
    const newGlobal = hasGlobalAudio ? globalAudio(next, scene, newOffsets.get(scene.id)!) : [];
    const episodeAudioChanged = hasGlobalAudio && !same(oldGlobal, newGlobal);
    const sourceChanged = changedAudio.size > 0 &&
      (next.audioClips.some(clip => clip.sceneId === scene.id && changedAudio.has(clip.assetId)) ||
        newGlobal.some(item => changedAudio.has(item.clip.assetId)));
    if (!sceneChanged && !audioChanged && !captionsChanged && !artworkChanged &&
      !episodeAudioChanged && !sourceChanged && !mixerChanged) return scene;
    changed = true;
    return { ...scene, creatorReviewed: false };
  });
  return changed ? { ...next, scenes } : next;
}
