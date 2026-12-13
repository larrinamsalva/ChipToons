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
