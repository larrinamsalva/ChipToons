import { useMemo, useState } from "react";
import type { Project } from "../model";
import { CHAPTERS } from "../story-model";
import type { ChapterId } from "../story-model";
import { findStoryboardScenes } from "../scene-finder";
import type { SceneReviewFilter } from "../scene-finder";

export function SceneFinder({ project, selected, onSelect }: {
  project: Project; selected: number; onSelect: (index: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [chapter, setChapter] = useState<ChapterId | "">("");
  const [review, setReview] = useState<SceneReviewFilter>("all");
  const results = useMemo(() => findStoryboardScenes(project, query, chapter, review), [project, query, chapter, review]);
  return <details className="category-directions storyboard-finder">
    <summary>Find a scene</summary>
    <div className="category-directions-body">
      <p className="field-hint">Search by scene number, title, narration or dialogue, or choose a story chapter. Selecting a result jumps to that scene without changing your cartoon.</p>
      <label>Search storyboard scenes
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="e.g. 14 or friendship" />
      </label>
      <label>Filter by story chapter
        <select value={chapter} onChange={event => setChapter(event.target.value as ChapterId | "")}>
          <option value="">All chapters</option>
          {CHAPTERS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <label>Filter by scene review
        <select value={review} onChange={event => setReview(event.target.value as SceneReviewFilter)}>
          <option value="all">All scenes</option>
          <option value="pending">Not reviewed</option>
          <option value="reviewed">Reviewed</option>
        </select>
      </label>
      {(query || chapter || review !== "all") && <button className="button text small" onClick={() => { setQuery(""); setChapter(""); setReview("all"); }}>Clear scene search</button>}
      <p className="field-hint" aria-live="polite">{results.length} of {project.scenes.length} scenes found</p>
      {!results.length && <p>Try a different search or clear the chapter filter.</p>}
      <ul className="storyboard-finder-results" aria-label="Scene search results">
        {results.map(result => <li key={result.id}>
          <button className="button secondary small" aria-current={result.index === selected ? "true" : undefined} onClick={() => onSelect(result.index)}>
            <strong>{result.index + 1}. {result.title}</strong>
            <span>{result.chapterLabel} · {result.duration}s · {result.reviewed ? "Reviewed" : "Not reviewed"}{result.index === selected ? " · Current scene" : ""}</span>
          </button>
        </li>)}
      </ul>
    </div>
  </details>;
}
