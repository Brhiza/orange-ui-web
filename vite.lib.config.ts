import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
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
      mkdirSync(resolve(__dirname, 'dist'), { recursive: true });
      writeFileSync(resolve(__dirname, 'dist/styles.css'), cssSource, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), buildCompiledStylesPlugin()],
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
    },
  },
});
