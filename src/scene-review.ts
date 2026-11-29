import type { Project, Scene } from "./model";

function same(a: unknown, b: unknown): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

function content(scene: Scene) {
  const rest = { ...scene };
  delete rest.creatorReviewed;
  return rest;
}

// Only reset previously reviewed scenes when their own authored content,
// scene-linked clips or captions change. A review checkbox is not an edit
// to the scene itself. Undo/redo restores the historical project snapshot.
export function reopenEditedSceneReviews(previous: Project, next: Project): Project {
  if (previous.id !== next.id || !previous.scenes.some(scene => scene.creatorReviewed)) return next;
  const oldScenes = new Map(previous.scenes.map(scene => [scene.id, scene]));
  let changed = false;
  const scenes = next.scenes.map(scene => {
    const old = oldScenes.get(scene.id);
    if (!old?.creatorReviewed || !scene.creatorReviewed) return scene;
    const sceneChanged = old !== scene && !same(content(old), content(scene));
    const audioChanged = previous.audioClips !== next.audioClips &&
      !same(previous.audioClips.filter(clip => clip.sceneId === scene.id), next.audioClips.filter(clip => clip.sceneId === scene.id));
    const captionsChanged = previous.captions !== next.captions &&
      !same(previous.captions.filter(caption => caption.sceneId === scene.id), next.captions.filter(caption => caption.sceneId === scene.id));
    if (!sceneChanged && !audioChanged && !captionsChanged) return scene;
    changed = true;
    return { ...scene, creatorReviewed: false };
  });
  return changed ? { ...next, scenes } : next;
}
