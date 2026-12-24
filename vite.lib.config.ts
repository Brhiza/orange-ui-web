import { resolve } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function buildCompiledStylesPlugin() {
  return {
    name: 'build-orange-compiled-styles',
    async closeBundle() {
      const output = await build({
        configFile: false,
        root: __dirname,
        logLevel: 'silent',
        plugins: [tailwindcss()],
        build: {
          write: false,
          cssMinify: true,
          rollupOptions: {
            input: resolve(__dirname, 'src/styles/orange.css'),
          },
        },
      });
      const outputs = Array.isArray(output) ? output : [output];
      let cssSource = '';
      for (const item of outputs) {
        if ('output' in item) {
          for (const chunk of item.output) {
            if (chunk.type === 'asset' && chunk.fileName.endsWith('.css')) {
              cssSource += typeof chunk.source === 'string' ? chunk.source : new TextDecoder().decode(chunk.source);
            }
          }
        }
      }
      if (!cssSource) {
        throw new Error('Failed to compile dist/styles.css from src/styles/orange.css');
      }

      // De-prioritize Tailwind theme layer variables so consumer @theme overrides always win
      cssSource = cssSource.replace(
        /@layer theme\{:root,:host\{/g,
        '@layer theme{:where(:root,:host){',
      );

      // Guard against minifier stripping standard backdrop-filter
      if (!cssSource.includes('-webkit-backdrop-filter:blur(') || !/[^-]backdrop-filter:blur\(/.test(cssSource)) {
        throw new Error('dist/styles.css is missing either -webkit-backdrop-filter or standard backdrop-filter');
      }

      // Guard against dark:* variant collisions leaking into compiled styles
      if (/\[data-orange-theme=dark\]/.test(cssSource) && /\.dark\\:/.test(cssSource)) {
        throw new Error('dist/styles.css leaked dark:* utility rules');
      }

      mkdirSync(resolve(__dirname, 'dist'), { recursive: true });
      writeFileSync(resolve(__dirname, 'dist/styles.css'), cssSource, 'utf8');

      // Also emit pure token/component stylesheet (no Tailwind Preflight or utilities)
      const tokensCss = readFileSync(resolve(__dirname, 'src/styles/tokens.css'), 'utf8');
      writeFileSync(resolve(__dirname, 'dist/tokens.css'), tokensCss, 'utf8');

      // Emit type declaration for `orange-ui-web/tokens` JSON export with exact palette keys
      const rawTokens = JSON.parse(readFileSync(resolve(__dirname, 'tokens/orange-tokens.json'), 'utf8')) as {
        colors: { light: Record<string, string> };
      };
      const colorKeyUnion = Object.keys(rawTokens.colors.light)
        .map((k) => `'${k}'`)
        .join(' | ');
      const tokensDts = `export type OrangeTokenColorKey = ${colorKeyUnion};

declare const tokens: {
  version: string;
  colors: {
    light: Record<OrangeTokenColorKey, string>;
    dark: Record<OrangeTokenColorKey, string>;
  };
  seedPresets: Record<string, { label: string; seedColor: string | null }>;
  spacing: Record<string, number>;
  typography: Record<string, { fontSize: number; lineHeight: number; fontWeight: number }>;
  breakpoints: {
    compactMax: number;
    mediumMax: number;
    expandedMin: number;
    permanentSidebarMin: number;
    ultrawideMin: number;
  };
  glass: Record<'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5', {
    blurPx: number;
    saturate: number;
    lightBg: string;
    darkBg: string;
    lightRim: string;
    darkRim: string;
    innerLightOpacity: number;
  }>;
  motion: {
    defaultEasing: string;
    liquidScale: { button: number; fab: number; card: number; toolbar: number };
  };
};
export default tokens;
`;
      writeFileSync(resolve(__dirname, 'dist/tokens.d.ts'), tokensDts, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), buildCompiledStylesPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'OrangeUIWeb',
      formats: ['es'],
      fileName: () => 'orange-ui-web.js',
    },
    rollupOptions: {
      external: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'lucide-react',
        'clsx',
        'tailwind-merge',
        /^@radix-ui\/.*/,
      ],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: (chunkInfo) =>
          chunkInfo.name === 'index' ? 'orange-ui-web.js' : '[name].js',
      },
    },
  },
});
