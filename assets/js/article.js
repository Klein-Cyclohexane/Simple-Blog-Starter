(() => {
  const article = document.querySelector('article.post');
  const content = article.querySelector('.post-content');
  const node = (name, className = '', text = '') => {
    const el = document.createElement(name);
    el.className = className;
    el.textContent = text;
    return el;
  };
  function button(label, icon) {
    const b = node('button', 'read-btn', icon);
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    return b;
  }

  const viewer = node('dialog', 'photo-viewer');
  viewer.setAttribute('aria-label', 'Article images');
  const close = button('Close image', '×'), previous = button('Previous image', '‹');
  const next = button('Next image', '›'), zoom = button('Zoom image', '+');
  const photo = node('img'), caption = node('div', 'photo-caption');
  const stage = node('div', 'photo-stage');
  caption.setAttribute('aria-live', 'polite');
  stage.append(photo);
  viewer.append(stage, close, previous, next, zoom, caption);
  document.body.append(viewer);
  let pictures, position, touch;
  function show(index) {
    position = (index + pictures.length) % pictures.length;
    const image = pictures[position];
    photo.src = image.currentSrc || image.src;
    photo.alt = image.alt;
    const label = image.closest('figure')?.querySelector('figcaption')?.textContent || image.alt;
    caption.textContent = [position + 1 + ' / ' + pictures.length, label].filter(Boolean).join('   ·   ');
    previous.hidden = next.hidden = pictures.length < 2;
    stage.classList.remove('zoomed');
    zoom.textContent = '+';
    stage.scrollTo(0, 0);
  }
  function openImage(image) {
    if (document.body.classList.contains('local-session')) return;
    pictures = [...content.querySelectorAll('img')].filter(isPhoto);
    if (!pictures.includes(image)) return;
    show(pictures.indexOf(image));
    viewer.showModal();
  }
  function isPhoto(image) {
    const link = image.closest('a');
    return !link || link.href === image.src || /\.(?:avif|webp|png|gif|jpe?g)(?:[?#]|$)/i.test(link.href);
  }
  function prepare() {
    for (const image of content.querySelectorAll('img:not(a img)')) {
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-label', image.alt || 'Open image');
    }
  }
  prepare();
  document.addEventListener('markdown-rendered', prepare);
  content.addEventListener('click', e => {
    if (e.target.tagName !== 'IMG' || !isPhoto(e.target) || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (document.body.classList.contains('local-session')) return;
    e.preventDefault();
    openImage(e.target);
  });
  content.addEventListener('keydown', e => {
    if (![' ', 'Enter'].includes(e.key) || document.body.classList.contains('local-session')) return;
    const img = e.target.matches('img') ? e.target : e.target.closest('a')?.querySelector('img');
    if (img && isPhoto(img)) { e.preventDefault(); openImage(img); }
  });
  close.onclick = () => viewer.close();
  previous.onclick = () => show(position - 1);
  next.onclick = () => show(position + 1);
  zoom.onclick = photo.onclick = () => {
    const big = stage.classList.toggle('zoomed');
    zoom.textContent = big ? '−' : '+';
    stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, (stage.scrollHeight - stage.clientHeight) / 2);
  };
  stage.onclick = e => { if (e.target === stage) viewer.close(); };
  viewer.onkeydown = e => {
    if (e.key === 'ArrowLeft') previous.click();
    if (e.key === 'ArrowRight') next.click();
  };
  stage.ontouchstart = e => { touch = e.touches.length === 1 ? e.touches[0] : null; };
  stage.ontouchend = e => {
    if (!touch || stage.classList.contains('zoomed')) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.6) show(position + (dx < 0 ? 1 : -1));
    touch = null;
  };
})();
