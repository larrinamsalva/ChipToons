import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Project } from "./model";
import { validateProject } from "./model";
import { frameAt } from "./timeline";
import { Stage } from "./components/Stage";
import { captionText } from "./production";
import { paintCaptions } from "./captions";
import { mixingGraph, prepareAudio, scheduleAudio } from "./audio-engine";
import { webmDuration } from "./webm";
import { EXPORT_RECORDING_LEAD_SECONDS, exportRange, rangeArtwork } from "./segments";
import type { SceneRange } from "./segments";
import type { AudioDecodeCache } from "./audio-engine";

export interface ExportSettings {
  mime: string;
  width: 800 | 1280 | 1920;
  fps: 15 | 24;
  /** Opt into frame-by-frame 720p. 1080p always uses this path. */
  offline?: boolean;
  captions: boolean;
  audio: boolean;
  range?: SceneRange;
}
export interface ExportProgress {
  phase: string;
  seconds: number;
  fraction: number;
}
export function supportedVideoFormats() {
  return typeof MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function" &&
    typeof AudioContext !== "undefined"
    ? ["video/webm;codecs=vp8,opus", "video/webm;codecs=vp9,opus"].filter((m) =>
        MediaRecorder.isTypeSupported(m),
      )
    : [];
}
export function exportLimit() {
  return typeof window !== "undefined" &&
    window.matchMedia("(max-width: 740px)").matches
    ? 60
    : 120;
}
const aborted = () =>
  new DOMException(
    "Export cancelled. Your project is unchanged.",
    "AbortError",
  );
function check(signal: AbortSignal) {
  if (signal.aborted) throw aborted();
  if (document.visibilityState === "hidden")
    throw new Error(
      "Keep this tab visible during export. Your saved project is unchanged.",
    );
}
function loadImage(
  url: string,
  signal: AbortSignal,
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image(),
      timer = setTimeout(
        () =>
          finish(
            new Error(
              "Artwork decoding timed out. Try a smaller original image.",
            ),
          ),
        10000,
      );
    const abort = () => finish(aborted());
    function finish(error?: Error) {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      image.onload = null;
      image.onerror = null;
      if (error) {
        image.src = "";
        reject(error);
      } else resolve(image);
    }
    signal.addEventListener("abort", abort, { once: true });
    image.onload = () => finish();
    image.onerror = () =>
      finish(
        new Error(
          "An artwork image could not be decoded. Replace the missing or damaged source.",
        ),
      );
    image.src = url;
    if (signal.aborted) abort();
  });
}
export async function paintStage(
  context: CanvasRenderingContext2D,
  project: Project,
  time: number,
  settings: Pick<ExportSettings, "width" | "captions">,
  signal: AbortSignal,
  artworkOffset?: { id: string; x: number; y: number },
) {
  check(signal);
  const frame = frameAt(project, time),
    svg = renderToStaticMarkup(
      createElement(Stage, {
        project,
        scene: frame.scene,
        time: frame.localTime,
        labelled: false,
        artworkOffset,
      }),
    ),
    url = URL.createObjectURL(
      new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
    );
  try {
    const image = await loadImage(url, signal);
    check(signal);
    context.save();
    context.setTransform(
      settings.width / 800,
      0,
      0,
      settings.width / 800,
      0,
      0,
    );
    context.fillStyle = "#fffaf2";
    context.fillRect(0, 0, 800, 450);
    context.drawImage(image, 0, 0, 800, 450);
    if (settings.captions)
      paintCaptions(context, captionText(project, time), project.captionStyle);
    context.restore();
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function verifyVideo(blob: Blob, signal: AbortSignal, seekPoints: number[] = []) {
  if (blob.size < 1000)
    throw new Error(
      "The encoder produced an empty video. Your project is safe.",
    );
  const url = URL.createObjectURL(blob),
    video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  try {
    return await new Promise<{
      width: number;
      height: number;
      duration: number;
    }>((resolve, reject) => {
      const timeout = () => finish(
        new Error("This browser could not verify the recorded movie. Try WebM VP8 in a current Chromium browser."),
      );
      let timer = setTimeout(timeout, 10000);
      const abort = () => finish(aborted());
      let done = false;
      function finish(error?: Error) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        video.onloadeddata = null;
        video.onerror = null;
        video.onseeked = null;
        if (error) reject(error);
        else
          resolve({
            width: video.videoWidth,
            height: video.videoHeight,
            duration: video.duration,
          });
      }
      signal.addEventListener("abort", abort, { once: true });
      video.onerror = () =>
        finish(
          new Error("The recorded movie cannot be played by this browser."),
        );
      const points = seekPoints.values();
      function seekNext() {
        if (done) return;
        const { value, done: exhausted } = points.next();
        if (exhausted) { finish(); return; }
        if (value <= 0 || value >= video.duration || !Number.isFinite(video.duration)) {
          finish(new Error("The movie does not reach one of its expected seek points."));
          return;
        }
        clearTimeout(timer);
        timer = setTimeout(timeout, 10000);
        video.onseeked = () => {
          if (Math.abs(video.currentTime - value) > 0.05 || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA)
            finish(new Error("The movie did not decode a picture at one of its joins."));
          else seekNext();
        };
        video.currentTime = value;
      }
      video.onloadeddata = () => {
        video.onloadeddata = null;
        if (!video.videoWidth || !video.videoHeight) {
          finish(new Error("No video frames were recorded."));
          return;
        }
        void video
          .play()
          .then(() => {
            if (!seekPoints.length) finish();
            else { video.pause(); seekNext(); }
          })
          .catch(() =>
            finish(new Error("The recorded video could not begin playback.")),
          );
      };
      video.src = url;
      video.load();
      if (signal.aborted) abort();
    });
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
// High-definition SVG frames can take longer than one 15-fps clock interval
// on a typical desktop. Encode each original sampled frame with its intended
// timestamp instead of letting a real-time MediaRecorder silently drop it.
async function exportHighDefinition(
  project: Project,
  settings: ExportSettings,
  range: ReturnType<typeof exportRange>,
  signal: AbortSignal,
  onProgress: (p: ExportProgress) => void,
  cache?: AudioDecodeCache,
) {
  const {
    AudioBufferSource, BufferTarget, CanvasSource, Output, WebMOutputFormat, Mp4OutputFormat,
    canEncodeAudio, canEncodeVideo,
  } = await import("mediabunny");
  const width = settings.width;
  const height = width * 9 / 16;
  const bitrate = width === 1920 ? 4500000 : 2500000;
  const resolution = height + "p";
  const mp4 = settings.mime === "video/mp4";
  const codec = mp4 ? "avc" : settings.mime.includes("vp9") ? "vp9" : "vp8";
  const audioCodec = mp4 ? "aac" : "opus";
  const container = mp4 ? "MP4" : "WebM";
  if (!await canEncodeVideo(codec, { width, height, frameRate: settings.fps, bitrate }) ||
      settings.audio && (!globalThis.OfflineAudioContext ||
        !await canEncodeAudio(audioCodec, { sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 })))
    throw new Error("This browser cannot encode " + resolution + " " + container + " with the selected sound settings. Choose WebM or try a desktop browser with the required codecs.");
  check(signal);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas rendering is unavailable.");
  onProgress({ phase: "Preparing " + resolution + " artwork…", seconds: 0, fraction: 0 });
  for (const asset of rangeArtwork(project, range)) {
    await loadImage(asset.dataUrl, signal);
    check(signal);
  }

  let renderedAudio: AudioBuffer | undefined;
  if (settings.audio) {
    const decoder = new AudioContext({ sampleRate: 48000 });
    try {
      await decoder.resume();
      const buffers = await prepareAudio(decoder, project,
        phase => onProgress({ phase, seconds: 0, fraction: 0 }), range, cache);
      check(signal);
      const offline = new OfflineAudioContext(2, Math.ceil(range.duration * 48000), 48000);
      const graph = mixingGraph(offline, offline.destination, project.mixer);
      const nodes = new Set<AudioBufferSourceNode>();
      try {
        scheduleAudio(offline, project, buffers, graph, range.start, range.end,
          // Frame zero is the first authored picture. Only MediaRecorder
          // has a warm-up interval. Schedule offline PCM on the same clock.
          0, nodes);
        onProgress({ phase: "Mixing " + resolution + " sound…", seconds: 0, fraction: 0 });
        renderedAudio = await offline.startRendering();
        check(signal);
      } finally {
        graph.dispose();
      }
    } finally {
      await decoder.close();
    }
  }

  const target = new BufferTarget();
  const output = new Output({ format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target });
  const video = new CanvasSource(canvas, { codec, bitrate, keyFrameInterval: 2 });
  const sound = renderedAudio ? new AudioBufferSource({ codec: audioCodec, bitrate: 128000 }) : undefined;
  output.addVideoTrack(video);
  if (sound) output.addAudioTrack(sound);
  let finalized = false;
  const frames = Math.ceil(range.duration * settings.fps);
  try {
    await output.start();
    // The audio encoder may wait for video track progress. Run both tracks
    // concurrently, retaining the normal mixer and the shared episode clock.
    const audioJob = sound && renderedAudio ? sound.add(renderedAudio) : undefined;
    void audioJob?.catch(() => {});
    for (let i = 0; i < frames; i++) {
      check(signal);
      const at = i / settings.fps;
      await paintStage(context, project, Math.min(range.end - 0.001, range.start + at), settings, signal);
      await video.add(at, Math.min(1 / settings.fps, range.duration - at));
      if (i % settings.fps === 0 || i === frames - 1)
        onProgress({ phase: "Encoding every " + resolution + " frame…", seconds: at,
          fraction: Math.min(0.98, (i + 1) / frames) });
    }
    await audioJob;
    check(signal);
    await output.finalize();
    finalized = true;
  } finally {
    if (!finalized) await output.cancel().catch(() => {});
  }
  const buffer = target.buffer;
  if (!buffer || buffer.byteLength < 1000 || buffer.byteLength > 80 * 1024 * 1024)
    throw new Error("The " + resolution + " movie is empty or exceeds 80 MB. Export shorter scene parts.");
  const blob = new Blob([buffer], { type: mp4 ? "video/mp4" : "video/webm" });
  check(signal);
  onProgress({ phase: "Checking the playable " + resolution + " movie…", seconds: range.duration, fraction: 0.99 });
  const verified = await verifyVideo(blob, signal);
  if (verified.width !== width || verified.height !== height ||
      verified.duration < range.duration - 0.05 || verified.duration > range.duration + 1)
    throw new Error("The " + resolution + " movie has unexpected dimensions or duration.");
  onProgress({ phase: "Ready to download", seconds: range.duration, fraction: 1 });
  return { blob, mime: settings.mime, duration: range.duration, recordedDuration: verified.duration,
    frames, width, height, audio: settings.audio };
}
export async function exportVideo(
  source: Project,
  settings: ExportSettings,
  signal: AbortSignal,
  onProgress: (p: ExportProgress) => void,
  cache?: AudioDecodeCache,
) {
  const project = validateProject(source),
    range = exportRange(project, settings.range),
    { start, end, duration } = range;
  if (settings.mime !== "video/mp4" && !supportedVideoFormats().includes(settings.mime))
    throw new Error(
      "Video export is unavailable in this browser. Project backups, storyboards and subtitles remain available.",
    );
  if (duration > exportLimit())
    throw new Error(
      `Keep a video export to ${exportLimit()} seconds on this device. Split a longer story into shorter project copies.`,
    );
  if (![800, 1280, 1920].includes(settings.width) || ![15, 24].includes(settings.fps))
    throw new Error("Choose supported export settings.");
  if (settings.mime === "video/mp4" || settings.width === 1920 || (settings.width === 1280 && settings.offline))
    return exportHighDefinition(project, settings, range, signal, onProgress, cache);
  const height = (settings.width * 450) / 800,
    canvas = document.createElement("canvas");
  canvas.width = settings.width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas rendering is unavailable.");
  const audio = new AudioContext(),
    nodes = new Set<AudioBufferSourceNode>(),
    pending = new AbortController(),
    workSignal = AbortSignal.any([signal, pending.signal]);
  let stream: MediaStream | undefined,
    captured: MediaStream | undefined,
    mixed: MediaStream | undefined,
    recorder: MediaRecorder | undefined,
    graph: ReturnType<typeof mixingGraph> | undefined;
  try {
    await audio.resume();
    check(signal);
    onProgress({ phase: "Preparing artwork…", seconds: 0, fraction: 0 });
    for (const asset of rangeArtwork(project, range)) {
      await loadImage(asset.dataUrl, signal);
      check(signal);
    }
    const buffers = settings.audio
      ? await prepareAudio(
          audio,
          project,
          (phase) => onProgress({ phase, seconds: 0, fraction: 0 }),
          range,
          cache,
        )
      : new Map<string, AudioBuffer>();
    check(signal);
    await paintStage(context, project, start, settings, signal);
    captured = canvas.captureStream(settings.fps);
    const destination = audio.createMediaStreamDestination();
    mixed = destination.stream;
    graph = mixingGraph(audio, destination, project.mixer);
    stream = new MediaStream([
      ...captured.getVideoTracks(),
      ...(settings.audio ? destination.stream.getAudioTracks() : []),
    ]);
    recorder = new MediaRecorder(stream, {
      mimeType: settings.mime,
      videoBitsPerSecond: settings.width === 800 ? 2000000 : settings.width === 1280 ? 3500000 : 4500000,
      audioBitsPerSecond: 128000,
    });
    const chunks: BlobPart[] = [];
    let bytes = 0,
      rejectRecording: (e: Error) => void = () => {};
    const recorded = new Promise<Blob>((resolve, reject) => {
      rejectRecording = reject;
      recorder!.ondataavailable = (e) => {
        if (e.data.size) {
          chunks.push(e.data);
          bytes += e.data.size;
          if (bytes > 80 * 1024 * 1024) {
            reject(
              new Error(
                "This video exceeded the 80 MB recording limit. Try a shorter cartoon.",
              ),
            );
            if (recorder?.state !== "inactive") recorder?.stop();
          }
        }
      };
      recorder!.onerror = () =>
        reject(
          new Error(
            "The browser’s video encoder stopped. Try VP8, 800×450 and 15 fps.",
          ),
        );
      recorder!.onstop = () =>
        resolve(new Blob(chunks, { type: settings.mime.split(";")[0] }));
    });
    // Install a handler immediately so encoder errors are never unhandled while rendering.
    void recorded.catch(() => {});
    const fail = () => rejectRecording(aborted());
    signal.addEventListener("abort", fail, { once: true });
    try {
      recorder.start(250);
      const recordingStart = audio.currentTime;
      const anchor = audio.currentTime + EXPORT_RECORDING_LEAD_SECONDS;
      if (settings.audio)
        scheduleAudio(
          audio,
          project,
          buffers,
          graph,
          start,
          end,
          anchor,
          nodes,
        );
      let frames = 1,
        lastFrame = -1,
        lastTime = 0,
        renderError: Error | undefined;
      const render = async () => {
        while (true) {
          check(workSignal);
          if (audio.state !== "running")
            throw new Error(
              "Audio timing was interrupted. Keep the tab active and try again.",
            );
          const time = Math.max(0, audio.currentTime - anchor);
          if (time - lastTime > 0.5)
            throw new Error(
              "Frame timing was interrupted. Keep the tab visible and try 800×450, 15 fps or a shorter cartoon.",
            );
          lastTime = time;
          if (time >= duration) break;
          const frame = Math.floor(time * settings.fps);
          if (frame !== lastFrame) {
            const before = performance.now();
            await paintStage(
              context,
              project,
              start + time,
              settings,
              workSignal,
            );
            (
              captured!.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack
            ).requestFrame?.();
            frames++;
            lastFrame = frame;
            if (performance.now() - before > 1500)
              throw new Error(
                "This device is rendering too slowly. Use 800×450, 15 fps or a shorter cartoon.",
              );
            onProgress({
              phase: "Recording your cartoon…",
              seconds: Math.min(time, duration),
              fraction: Math.min(0.99, time / duration),
            });
          }
          await new Promise<void>((resolve, reject) => {
            const abort = () => {
              clearTimeout(handle);
              reject(aborted());
            };
            // Encoding must not depend on compositor RAF delivery, which can
            // pause for an occluded canvas even while its audio clock runs.
            const delay = Math.min(
              1000 / settings.fps,
              Math.max(
                4,
                ((lastFrame + 1) / settings.fps -
                  (audio.currentTime - anchor)) *
                  1000,
              ),
            );
            const handle = setTimeout(() => {
              workSignal.removeEventListener("abort", abort);
              resolve();
            }, delay);
            workSignal.addEventListener("abort", abort, { once: true });
          });
        }
      };
      await Promise.race([
        render().catch((e) => {
          renderError = e;
          throw e;
        }),
        recorded.then(() => {
          if (audio.currentTime - anchor < duration - 0.1 && !signal.aborted)
            throw new Error("The encoder stopped before the cartoon finished.");
        }),
      ]);
      if (renderError) throw renderError;
      check(signal);
      await paintStage(
        context,
        project,
        Math.max(start, end - 0.001),
        settings,
        signal,
      );
      if (recorder.state !== "inactive") recorder.stop();
      const raw = await recorded,
        elapsed = audio.currentTime - recordingStart,
        blob = new Blob(
          [
            webmDuration(
              new Uint8Array(await raw.arrayBuffer()),
              elapsed,
            ) as Uint8Array<ArrayBuffer>,
          ],
          { type: raw.type },
        );
      check(signal);
      onProgress({
        phase: "Checking the playable movie…",
        seconds: duration,
        fraction: 0.99,
      });
      const verified = await verifyVideo(blob, signal);
      if (verified.width !== settings.width || verified.height !== height)
        throw new Error("The recorded video has unexpected dimensions.");
      onProgress({
        phase: "Ready to download",
        seconds: duration,
        fraction: 1,
      });
      return {
        blob,
        mime: settings.mime,
        duration,
        recordedDuration: verified.duration,
        frames,
        width: settings.width,
        height,
        audio: settings.audio,
      };
    } finally {
      signal.removeEventListener("abort", fail);
    }
  } finally {
    pending.abort();
    if (recorder && recorder.state !== "inactive")
      try {
        recorder.stop();
      } catch {
        /* Encoder already closed. */
      }
    nodes.forEach((n) => {
      try {
        n.stop();
        n.disconnect();
      } catch {
        /* Already ended. */
      }
    });
    graph?.dispose();
    stream?.getTracks().forEach((t) => t.stop());
    captured?.getTracks().forEach((t) => t.stop());
    mixed?.getTracks().forEach((t) => t.stop());
    await audio.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
