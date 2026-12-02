import { existsSync } from "node:fs";
import { URL, fileURLToPath } from "node:url";

/**
 * Test-only resolver: lets `node --test` load the app modules that use the
 * Vite `@/…` alias and extensionless imports, so the suite exercises the real
 * server code instead of a copy of it.
 */
const SRC = new URL("../src/", import.meta.url);

function resolveFile(url) {
  if (existsSync(fileURLToPath(url))) return url.href;
  for (const suffix of [".js", ".jsx", "/index.js", "/index.jsx"]) {
    const candidate = new URL(`${url.href}${suffix}`);
    if (existsSync(fileURLToPath(candidate))) return candidate.href;
  }
  return url.href;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    return nextResolve(resolveFile(new URL(specifier.slice(2), SRC)), context);
  }
  return nextResolve(specifier, context);
}