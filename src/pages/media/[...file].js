import { readFileSync } from 'node:fs';
import { mediaFiles } from '../../lib/content.mjs';

export function getStaticPaths() {
  return mediaFiles().map(file => ({ params: { file }, props: { file } }));
}
export function GET({ props: { file } }) {
  const ext = file.split('.').pop().toLowerCase();
  const mime = { svg: 'svg+xml', jpg: 'jpeg' }[ext] ?? ext;
  return new Response(readFileSync('assets/media/' + file), {
    headers: { 'Content-Type': 'image/' + mime }
  });
}
