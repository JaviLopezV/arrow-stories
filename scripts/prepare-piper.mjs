import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const runtime = dirname(require.resolve("onnxruntime-web/wasm"));
const destination = new URL("../public/piper/", import.meta.url);
mkdirSync(destination, { recursive: true });
for (const file of [
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
]) {
  copyFileSync(join(runtime, file), new URL(file, destination));
}
