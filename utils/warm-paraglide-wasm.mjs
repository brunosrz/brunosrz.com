import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Usage: node utils/warm-paraglide-wasm.mjs <app>   (app: web | blog)
const app = process.argv[2] ?? "web";
const appRequire = createRequire(
  new URL(`../apps/${app}/package.json`, import.meta.url),
);
const sdkEntry = appRequire.resolve("@lix-js/sdk");
const wasmPath = resolve(dirname(sdkEntry), "wasm/lix_js_sdk_bg.wasm");

await readFile(wasmPath);
