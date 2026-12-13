# ChipToons Rust Animation Core — experiment 1

An isolated, dependency-free Rust prototype that samples 2D position keyframes with smoothstep interpolation and deterministic frame timestamps. It prints CSV for a synthetic two-second movement at 24 fps (including both endpoints). This is not a rendering engine yet.

## Run (from repository root)
Install Rust using the official instructions at https://rust-lang.org/tools/install/ if needed.

```sh
cargo test --manifest-path experiments/rust-animation-core/Cargo.toml
cargo run --manifest-path experiments/rust-animation-core/Cargo.toml
```

Tests cover interpolation, endpoints, invalid inputs and the frame clock. The existing React/Vite studio, IndexedDB data, assets and exports are not accessed or modified. No AI API, GPU, or Tauri dependency is required.

Next: validate test results, compare sampling against the existing TypeScript timeline, then consider a read-only adapter and a visual preview. Tauri, GPU rendering, audio and video export are deliberately out of scope for this first experiment. Do not merge until reviewed.

## Experiment 2 — visual playback
From the repository root, generate a self-contained HTML file (Python 3 required):
```sh
mkdir rust-preview
cargo run --quiet --manifest-path experiments/rust-animation-core/Cargo.toml > rust-preview/frames.csv
python experiments/rust-animation-core/build_preview.py rust-preview/frames.csv rust-preview/preview.html
```
On Windows PowerShell, use `cargo run --quiet --manifest-path experiments/rust-animation-core/Cargo.toml | Set-Content -Encoding ascii rust-preview/frames.csv` instead of redirection if using Windows PowerShell 5.1. Open preview.html in a browser. Play, pause, restart, step and scrub the actual sampled positions. The GitHub Actions artifact includes the generated HTML, CSV and browser screenshots after the tests pass. The robot translates as a single shape; it does not yet have a walking rig. No changes to the production studio.

## Experiment 3 — articulated robot actions
Generate three separate two-second clips (walk, jump, dance), each with 49 frames at 24 fps including endpoints:
```sh
cargo run --quiet --manifest-path experiments/rust-animation-core/Cargo.toml -- --poses > rust-preview/poses.csv
python experiments/rust-animation-core/build_rig.py rust-preview/poses.csv rust-preview/robot-actions.html
```
For Windows PowerShell 5.1 use Set-Content -Encoding ascii as above. Open robot-actions.html; choose a clip, play, pause, restart or scrub. Rust supplies joint angles, body lift, position, tilt, eye openness and smile. This is a simple 2D hinge rig, not foot-locked walking or a general-purpose animation engine. The old preview remains available in the same artifact. No production data or application changes.

## Experiment 4 — Pip and Pop
Four-second two-character scenes: wave and reply, walk together, celebrate, and happy/surprised/worried faces. Walking plants each stance foot in world coordinates and lifts the swing foot. This is a simple 2D leg path, not anatomical inverse kinematics or a spin animation.
```sh
cargo run --quiet --manifest-path experiments/rust-animation-core/Cargo.toml -- --duo > rust-preview/duo.csv
python experiments/rust-animation-core/build_duo.py rust-preview/duo.csv rust-preview/robot-buddies.html
```
Open robot-buddies.html. The earlier previews are retained. Automated tests cover foot contact, response timing, spacing, expressions, playback and both viewport sizes. No production application, data, or deployment changes.

## Experiment 5 — Pip & Pop: A little adventure
A 12-second, three-scene preset storyboard with Rust-generated camera tracking, zoom, dialogue cues and fade transitions. Scene buttons jump past the first eight fade frames for a visible preview. Restart returns to frame zero; playback runs across all scenes. The browser draws the existing two-actor rig.
```sh
cargo run --quiet --manifest-path experiments/rust-animation-core/Cargo.toml -- --story > rust-preview/story.csv
python experiments/rust-animation-core/build_story.py rust-preview/duo.csv rust-preview/story.csv rust-preview/pip-pop-cartoon.html
```
Generate duo.csv as in Experiment 4 first. Open pip-pop-cartoon.html. The existing previews remain available. This is a preset story player with text dialogue, not yet an editable storyboard, audio or video exporter.

## Experiment 6 — voices and sound
The artifact includes pip-pop-sound.html with three embedded 12-second WAV tracks (voices, original music, and footsteps/robot effects). The voices are offline eSpeak NG synthetic speech with different pitches; they are not recordings, AI voice clones, or natural human voices. Python generates the original music and effects, and derives mouth opening from the speech waveform; Rust still supplies character poses, scene clock and dialogue cues. The browser uses a single Web Audio clock and synchronized stems for playback, pause and seeking. Separate gain controls and master mute are available. The prior silent previews are retained.

To build locally, install eSpeak NG and make sure espeak-ng is on PATH, then generate pip-pop-cartoon.html as in Experiment 5:
```sh
python experiments/rust-animation-core/build_sound.py rust-preview/pip-pop-cartoon.html rust-preview/pip-pop-sound.html
```
The generated HTML can be opened offline without Rust, Python or eSpeak installed. Actual sound requires a supported browser, a Play gesture and working speakers. Mouth cues are amplitude-based, not phoneme lip sync. No video export or recording is implemented in this experiment.

## Experiment 7 — movie production
Generate the earlier sound preview and WAV stems first. With Node, the repository's Playwright/Chromium dependencies, and FFmpeg/ffprobe on PATH, run from the repository root:
```sh
node experiments/rust-animation-core/render_movie.mjs
python experiments/rust-animation-core/verify_movie.py
```
The renderer captures each of the 288 Rust-driven animation frames at 1920x1080 using Chromium. FFmpeg encodes H.264/AAC MP4 at 1080p and downscales to 720p, mixing all three WAV stems with the default sound mixer gains. Frame progress is printed in the terminal or GitHub Actions log. Independent verification checks both resolutions, codec, duration, decoded frame count, scene differences and non-silent audio. Open movie.html in the extracted artifact to preview either pre-rendered movie, save either MP4, save the thumbnail, or inspect the verification report. The original preview remains available. This is a preset offline renderer, not a Rust-native encoder or an interactive custom movie exporter. No publishing, main-branch changes, or production data access.

### Offline download correction
The first Phase 7 run encoded and independently decoded both movies, but Chromium did not emit a download event for the original file:// Save link. Run `python experiments/rust-animation-core/package_movie.py` after verification to generate the viewer with embedded Blob downloads. The new browser test requires actual downloads of both MP4s, the thumbnail and the report, and compares their SHA-256 hashes to the originals. Playback still uses the adjacent MP4 files. This duplicates movie bytes in the HTML and is intended only for this short demo, not long episodes.

## Experiment 8 — editable cartoon storyboard
Generate the Phase 5 preview, then run:
```sh
python experiments/rust-animation-core/build_editor.py rust-preview/pip-pop-cartoon.html rust-preview/cartoon-editor.html
```
Open cartoon-editor.html. Customize two robot names and body colors, choose among three backgrounds and three Rust motion clips, set each scene to 2–8 seconds, choose camera mode, and write dialogue captions. Add, remove and reorder up to eight scenes. Preview and scrub the full story. Save a JSON project locally and reopen it with the file picker; invalid projects are rejected without replacing existing edits. Save before closing or resetting the page. Scene timing resamples existing Rust clips rather than generating new skeletal motion. The editor uses text captions only; custom audio and video export remain future work. Earlier sound and MP4 previews are preserved.

## Experiment 9 — custom movie export
After building the Phase 8 editor, use the repository's Playwright install, Python, FFmpeg/ffprobe and eSpeak NG:
```sh
node experiments/rust-animation-core/custom_render.mjs experiments/rust-animation-core/custom-sample.json rust-preview/custom-sample-720p 720p rust-preview/cartoon-editor.html
```
The renderer validates the selected JSON project in the existing editor, creates a new output directory (never overwrites one), synthesizes both characters' actual text lines, generates a soundtrack and renders every frame at 24 fps. It independently decodes the H.264/AAC result and checks timing and dialogue cue metadata. Outputs include the source project copy, soundtrack, cues, thumbnail, MP4 and verification report. Up to eight 2–8 second scenes. Dialogue is compressed to fit half each scene and may sound rushed; speech is synthetic and mouth opening is amplitude based. The original editor is still caption-only. This is a separate local renderer, not an in-browser exporter. The artifact packages a Windows launcher and setup directions; local dependencies are not bundled or installed automatically. No project upload, main-branch change, or deployment.

## Experiment 10 — integrated local studio
The packaged custom-renderer folder now includes Start ChipToons.cmd, Setup Rendering.cmd, studio-server.mjs and studio-panel.html. The Node server binds only to 127.0.0.1:8766, checks Host/Origin and a per-session render token, validates project input, allows one active render, and serves only known completed output files with byte ranges. It calls the existing verified custom renderer with a new output folder and reports frame progress. The editor displays a tool readiness check, quality selector, render button, progress, verified video playback and download links. No user files are uploaded. Node is necessary for the studio; Python, eSpeak NG, FFmpeg/ffprobe, Playwright and Chromium are necessary for rendering. The setup script installs browser dependencies with user initiation, not system tools. Windows launcher and real hardware still need physical testing. Output files persist in movies/ but the latest-job display is session-only. The standalone editor and CLI are unchanged.
