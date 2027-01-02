import { config, base, posts, gallery, lyrics } from '../../lib/site.mjs';
import { render, read } from '../../lib/content.mjs';
import { genres } from '../../../assets/tags/Lyrics/tracks.js';

export function GET() {
  const items = posts.map(({ title, date, summary, category, url, body }) => {
    const { minutes, text } = render(body, base);
    return { title, date, summary, tag: category, url, minutes, text };
  });
  items.push({ title: 'About', tag: 'Page', url: base + 'about/', text: render(read('about.md'), base).text });
  if (gallery) items.push({ title: 'Gallery', tag: 'Page', url: base + 'tags/Gallery/',
    text: (config.photos ?? []).map(p => p.title + ' ' + p.caption).join(' ') });
  if (lyrics) {
    const url = base + 'tags/Lyrics/';
    items.push({ title: 'Lyrics', tag: 'Page', url, text: 'Listening notes' });
    for (const genre of genres) {
      for (const track of genre.tracks) {
        items.push({ title: track.title, tag: 'Lyrics',
          text: [genre.title, track.caption, track.note, track.excerpt].filter(Boolean).join(' · '),
          url: url + '?' + new URLSearchParams({genre: genre.id, track: track.id}) });
      }
    }
  }
  return Response.json(items);
}
