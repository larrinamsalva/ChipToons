// The Rust curve is optional at runtime, with an identical offline JS fallback.
type Curve = (value: number) => number;
let wasmCurve: Curve | undefined;
export function smoothstep(value: number): number {
  const p = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  return wasmCurve ? wasmCurve(p) : p * p * (3 - 2 * p);
}
export async function loadRustMotion(): Promise<boolean> {
  try {
    const response = await fetch(import.meta.env.BASE_URL + "rust-motion.wasm", { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return false;
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
    const curve = instance.exports.smoothstep;
    if (typeof curve !== "function" || curve(0.25) !== 0.15625 || curve(0.75) !== 0.84375) return false;
    wasmCurve = curve as Curve;
    return true;
  } catch {
    return false;
  }
}
