import { readFileSync } from "node:fs";
import base44 from "@base44/vite-plugin";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Every runtime dependency is bundled at startup, for the browser and the SSR worker: one first imported
// mid-session makes Vite re-bundle, and a page rendered meanwhile on the server loads a second React.
// Not listed: React itself, the TanStack Start/Router framework (its plugin bundles it) and build-time plugins.
const NOT_PREBUNDLED = new Set(["react", "react-dom", "@base44/vite-plugin", "@tanstack/react-start", "@tanstack/react-router", "@tanstack/react-router-ssr-query", "tailwindcss-animate"]);
const { dependencies } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
// The SDK's realtime transports: not direct dependencies, but app code importing one would otherwise be a new one.
const SDK_TRANSPORTS = ["partysocket", "socket.io-client"];
const PREBUNDLE = [...Object.keys(dependencies).filter((name) => !NOT_PREBUNDLED.has(name)), ...SDK_TRANSPORTS];
// In dev the browser otherwise fetches the router as ~100 separate files after the load event, delaying hydration
// by seconds behind the preview proxy. Browser only, and every browser entry point of the router, so one copy loads
// (templates/tests/tanstack-dev-router checks it).
const BROWSER_PREBUNDLE = [
  "@tanstack/react-router", "@tanstack/react-router/ssr/client", "@tanstack/router-core", "@tanstack/router-core/isServer",
  "@tanstack/router-core/ssr/client",
  "@tanstack/router-core/scroll-restoration-script", "@tanstack/history", "@tanstack/start-fn-stubs",
  "seroval", "seroval-plugins/web", "cookie-es",
];

// Resolve aliases from Lucide's installed export table, not guessed filenames.
// This prevents the bundler from parsing every icon for each build environment.
function leanIconImports() {
  const exports = readFileSync(new URL('./node_modules/lucide-react/dist/esm/lucide-react.js', import.meta.url), 'utf8');
  const paths = new Map();
  for (const match of exports.matchAll(/export \{ ([^}]+) \} from '\.\/icons\/([^']+)';/g)) {
    for (const entry of match[1].split(',')) {
      const alias = entry.trim().match(/^default as (\w+)$/);
      if (alias) paths.set(alias[1], match[2]);
    }
  }
  return {
    name: 'lean-icon-imports',
    enforce: 'pre',
    apply: 'build',
    transform(code, id) {
      if (!id.includes('/src/') || !code.includes('lucide-react')) return null;
      const rewritten = code.replace(/import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"];?/g, (original, names) => {
        // A trailing comma (the usual shape of a multi-line import) used to produce an
        // empty name, which made the whole import look unknown and left the barrel in
        // place — pulling all ~3000 icon modules into both builds.
        const entries = names.split(',').map(name => name.trim()).filter(Boolean).map(name => name.split(/\s+as\s+/));
        if (entries.some(([name]) => !paths.has(name))) return original;
        return entries.map(([name, local]) => `import ${local || name} from 'lucide-react/icons/${paths.get(name).replace(/\.js$/, '')}';`).join('\n');
      });
      return rewritten === code ? null : { code: rewritten, map: null };
    },
  };
}

export default defineConfig({
  optimizeDeps: { include: [...PREBUNDLE, ...BROWSER_PREBUNDLE] },
  // Gzipping every emitted asset doubles the build's peak memory for a number
  // nobody reads on a CI builder; the app itself is unaffected.
  build: {
    reportCompressedSize: false,
    sourcemap: false,
    // Cloudflare Workers and every current browser run modern syntax: skipping the
    // downlevel pass removes one transform of every emitted chunk, which is a real
    // slice of the memory-limited builder's peak.
    target: "esnext",
    // Avoid the additional minifier peak on the memory-constrained builder.
    minify: false,
    cssMinify: false,
    // One stylesheet instead of one per chunk: less per-chunk work in a build that
    // emits hundreds of route chunks.
    cssCodeSplit: false,
    // The router already preloads the chunks it needs from the SSR manifest, so the
    // extra per-chunk preload graph is duplicated work (and memory) here.
    modulePreload: false,

    // Emitting hundreds of route chunks rewrites their import statements one by one;
    // each chunk re-declares what it needs, which is one full rewrite of every emitted
    // chunk. Skipping that hoisting pass lowers the peak of the emit phase, where the
    // memory-limited builder (exit 137) runs out first.
    rollupOptions: {
      output: {
        hoistTransitiveImports: false,
      },
    },
  },
  environments: {
    ssr: {
      optimizeDeps: { include: PREBUNDLE },
      build: {
        // No Worker source maps: generating them for every route was the single
        // largest memory and time cost of the production build, and it pushed the
        // builder into the OOM killer (exit 137). Errors still carry their message
        // and a stack; only the mapping back to the original files is gone.
        sourcemap: false,
        target: "esnext",
        // The worker's own bundle size is not a constraint (the <500 KB budget is for the
        // browser), and minifying it is a large slice of the build's peak memory.
        minify: false,
        cssMinify: false,
        // Many small worker chunks stream through the emit and the Cloudflare step;
        // one giant worker file made both of them hold the whole bundle at once.
        rollupOptions: { output: { hoistTransitiveImports: false } },
      },
    },
  },
  plugins: [
    leanIconImports(),
    base44({
      hmrNotifier: true,
      navigationNotifier: true,
      analyticsTracker: true,
      visualEditAgent: true,
    }),
    // No inspector: a restarted dev server would race the old one for port 9229 and crash.
    cloudflare({ viteEnvironment: { name: "ssr" }, inspectorPort: false }),
    tanstackStart({ srcDirectory: "src" }),
    react(),
  ],
});