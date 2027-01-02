// The overview and track templates are rendered at build time.
const params = new URLSearchParams(location.search);
const genreId = params.get('genre');
const trackId = params.get('track');
const content = document.querySelector('.lyrics-content');
const path = document.querySelector('.lyrics-path');

function title(name, description) {
  document.querySelector('.lyrics-intro h1').textContent = name;
  const subtitle = document.querySelector('.lyrics-description');
  subtitle.textContent = description ?? '';
  subtitle.hidden = !description;
  document.title = name + ' · Lyrics · ' + document.querySelector('.logo').textContent;
  path.hidden = false;
}

if (genreId !== null || trackId !== null) {
  const genre = [...content.querySelectorAll('[data-genre]')].find(el => el.dataset.genre === genreId);
  const tracks = [...(genre?.querySelectorAll('[data-track]') ?? [])];
  const track = tracks.find(row => row.dataset.track === trackId);
  if (track) {
    const back = genre.querySelector('.lyrics-view-all');
    back.textContent = genre.querySelector('h2').textContent;
    path.append(back);
    title(track.querySelector('.lyrics-card-title').textContent, track.querySelector('.lyrics-card-caption')?.textContent);
    content.replaceChildren(track.querySelector('template').content.cloneNode(true));
  } else if (genre && trackId === null) {
    title(genre.querySelector('h2').textContent, [genre.dataset.description,
      tracks.length + (tracks.length === 1 ? ' track' : ' tracks')].filter(Boolean).join(' · '));
    tracks.forEach(row => { row.hidden = false; });
    content.replaceChildren(genre.querySelector('.lyrics-grid'));
  } else {
    title('Page unavailable', 'This genre or track could not be found.');
    content.replaceChildren();
  }
}
