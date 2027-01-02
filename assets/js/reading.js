(() => {
  'use strict';
  const base = document.documentElement.dataset.base;
  const header = document.querySelector('.header-container');
  if (!header) return;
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

  let request;
  function catalog() {
    if (!request) request = fetch(base + 'js/catalog.json').then(res => {
      if (!res.ok) throw new Error();
      return res.json();
    }).catch(err => { request = null; throw err; });
    return request;
  }

  // Search is fully local once the public index has loaded.
  const trigger = button('Search · Ctrl / ⌘ K', '');
  trigger.classList.add('search-trigger');
  trigger.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
  trigger.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15.3 15.3 6 6"/></svg>';
  header.insertBefore(trigger, header.querySelector('.theme-toggle'));
  const search = node('dialog', 'site-search');
  search.setAttribute('aria-label', 'Search site');
  search.innerHTML = '<form method="dialog"><input type="search" aria-label="Search posts and pages" placeholder="Search posts, pages and tags…" autocomplete="off" autofocus><button aria-label="Close search">Esc</button></form><div class="search-count" role="status"></div><div class="search-results"></div>';
  document.body.append(search);
  const input = search.querySelector('input');
  const count = search.querySelector('.search-count');
  const results = search.querySelector('.search-results');
  let entries = [], current = -1, searchIndex;
  function highlight(parent, text, pattern) {
    if (!pattern) { parent.textContent = text; return; }
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      parent.append(text.slice(last, match.index), node('mark', '', match[0]));
      last = match.index + match[0].length;
    }
    parent.append(text.slice(last));
  }

  function render() {
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const pattern = terms.length ? new RegExp(terms.map(t => t.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('|'), 'gi') : null;
    const found = [];
    for (const item of entries) {
      const fields = [item.title, item.tag, item.summary, item.date, item.text].map(s => (s || '').toLowerCase());
      const ranks = terms.map(t => fields.findIndex(field => field.includes(t)));
      if (ranks.includes(-1)) continue;
      const rank = ranks.reduce((sum, n) => sum + n, 0);
      found.push({item, rank});
    }
    found.sort((a,b) => a.rank - b.rank);
    count.textContent = !terms.length ? 'Recent posts' : found.length ? found.length + (found.length === 1 ? ' result' : ' results') : 'No matches. Try another keyword.';
    current = -1;
    results.replaceChildren();
    for (const {item} of terms.length ? found : found.slice(0, 5)) {
      const link = node('a', 'search-hit');
      link.href = item.url;
      const heading = node('strong');
      highlight(heading, item.title, pattern);
      link.append(node('small', '', [item.tag, item.date].filter(Boolean).join('  ·  ')), heading);
      const at = pattern ? item.text.search(pattern) : -1;
      const snippet = at >= 0 ? item.text : item.summary || item.text;
      const start = Math.max(0, at - 42);
      const line = node('span');
      highlight(line, (start ? '…' : '') + snippet.slice(start, start + 135) + (snippet.length > start + 135 ? '…' : ''), pattern);
      link.append(line);
      results.append(link);
    }
    results.scrollTop = 0;
  }
  async function openSearch() {
    if (search.open || document.querySelector('dialog[open]')) return;
    search.showModal();
    input.value = '';
    input.focus();
    results.replaceChildren();
    count.textContent = 'Loading…';
    try {
      searchIndex ||= catalog();
      entries = await searchIndex;
      render();
    } catch { searchIndex = null; count.textContent = 'Could not load search. Reopen to retry.'; }
  }
  trigger.onclick = openSearch;
  input.oninput = render;
  search.addEventListener('click', e => { if (e.target === search || e.target.closest('a')) search.close(); });
  document.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
    if (!search.open || e.target !== input) return;
    if (e.key === 'Escape') { e.preventDefault(); search.close(); return; }
    const links = results.children;
    if (e.key === 'Enter') {
      e.preventDefault();
      links[Math.max(0, current)]?.click();
    } else if (links.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      links[current]?.classList.remove('chosen');
      if (current === -1 && e.key === 'ArrowUp') current = 0;
      current = (current + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links[current].classList.add('chosen');
      links[current].scrollIntoView({block: 'nearest'});
    }
  });
})();
