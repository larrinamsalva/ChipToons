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
