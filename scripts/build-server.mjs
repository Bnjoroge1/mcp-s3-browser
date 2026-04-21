import { build } from 'esbuild';

await build({
  entryPoints: ['server/src/index.js'],
  outfile: 'server/dist/index.mjs',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  sourcemap: 'inline',
  legalComments: 'none'
});
