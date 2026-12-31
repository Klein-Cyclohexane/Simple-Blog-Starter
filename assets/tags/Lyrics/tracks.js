// Replace the placeholders with your own listening notes and artwork.
// Leave out "excerpt" for instrumental tracks.
const media = document.documentElement.dataset.base + 'media/';
export const genres = [{
  id: 'instrumental',
  title: 'Instrumental',
  description: 'Listening notes',
  tracks: [{
    id: 'sample',
    title: 'Still water',
    caption: 'Example listening note',
    image: media + 'lake.svg',
    alt: 'Reflections on a lake',
    note: 'Replace this entry with a track you love and the memory it brings back.'
  }]
}];
