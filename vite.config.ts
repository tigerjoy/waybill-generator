import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

function normalizeBasePath(raw?: string): string {
  const trimmed = (raw || '/waybill-generator/').trim();
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function stagingManifestPlugin(base: string, isStaging: boolean): Plugin {
  let outDir = 'dist';
  let rootDir = process.cwd();

  return {
    name: 'staging-manifest',
    configResolved(config) {
      outDir = config.build.outDir;
      rootDir = config.root;
    },
    closeBundle() {
      const manifestPath = resolve(rootDir, outDir, 'manifest.webmanifest');
      try {
        const raw = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<
          string,
          unknown
        >;
        raw.id = base;
        raw.start_url = base;
        raw.scope = base;
        if (isStaging) {
          raw.name = 'Daily Way Bill (Staging)';
          raw.short_name = 'Way Bill Staging';
        }
        writeFileSync(manifestPath, `${JSON.stringify(raw, null, 2)}\n`);
      } catch {
        // Ignore when no manifest was emitted (e.g. non-build commands)
      }
    },
  };
}

const base = normalizeBasePath(process.env.VITE_BASE_PATH);
const isStaging = process.env.VITE_APP_ENV === 'staging';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), stagingManifestPlugin(base, isStaging)],
  base,
});
