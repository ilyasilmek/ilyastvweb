import { mkdir, copyFile, rm } from 'node:fs/promises';
await mkdir('dist/server', { recursive: true });
await copyFile('worker/index.js', 'dist/server/index.js');
const manifest = 'dist/.openai/hosting.json';
await mkdir('dist/.openai', { recursive: true });
try {
  await copyFile('.openai/hosting.json', manifest);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  await rm(manifest, { force: true });
  console.log('No hosting manifest supplied. Built worker only.');
}
console.log('İlyasTV-Web built.');
