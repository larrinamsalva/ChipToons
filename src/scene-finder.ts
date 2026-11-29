import type { Project } from "./model";
import { chapterOf } from "./story";
import { CHAPTERS } from "./story-model";
import type { ChapterId } from "./story-model";

export type SceneReviewFilter = "all" | "pending" | "reviewed";

export function findStoryboardScenes(project: Project, query: string, chapter: ChapterId | "", review: SceneReviewFilter = "all") {
  const search = query.trim().toLowerCase();
  const numbered = /^(?:#|scene\s+)?(\d+)$/.exec(search);
  return project.scenes.flatMap((scene, index) => {
    const chapterId = chapterOf(scene, index, project.scenes.length);
    const chapterLabel = CHAPTERS.find(item => item.id === chapterId)!.label;
    if (chapter && chapter !== chapterId) return [];
    const reviewed = scene.creatorReviewed === true;
    if (review === "pending" && reviewed || review === "reviewed" && !reviewed) return [];
    const text = [scene.title, scene.narration, scene.dialogue, chapterLabel].join(" ").toLowerCase();
    if (numbered ? Number(numbered[1]) !== index + 1 : search && !text.includes(search)) return [];
    return [{ id: scene.id, index, title: scene.title, chapterLabel, duration: scene.duration, reviewed }];
  });
}
