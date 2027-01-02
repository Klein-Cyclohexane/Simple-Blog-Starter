(async () => {
  const response = await fetch('/_local/session', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({path: location.pathname.replace(/index\.html$/, '')})
  });
  if (!response.ok) throw new Error('Could not load the local editor.');
  const {post, today, categories, token, toolbar} = await response.json();
  if (!post) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/assets/css/post.css';
    document.head.append(style);
  }
  document.body.insertAdjacentHTML('beforeend', toolbar);
  const edit = document.querySelector('#write');
  const reader = document.querySelector('main.main');
  const compose = document.querySelector('#compose');
  const form = compose.querySelector('form');
  const fields = form.elements;
  const status = form.querySelector('output');
  const result = form.querySelector('#result');
  const toggle = form.querySelector('#toggle');
  const body = fields.namedItem('body');
  const save = form.querySelector('#save');
  const cancel = form.querySelector('#cancel');
  let dirty = false, busy = false;
  reader.after(compose);
  for (const tag of categories) fields.category.add(new Option(tag, tag));
  fields.date.value = today;
  if (post) {
    edit.textContent = 'Edit post';
    for (const name of ['title', 'date', 'slug', 'summary', 'category', 'body']) fields.namedItem(name).value = post[name];
    fields.slug.readOnly = true;
  }

  edit.onclick = () => {
    reader.hidden = edit.hidden = true;
    reader.style.display = 'none';
    compose.hidden = false;
    window.scrollTo(0, 0);
    fields.title.focus();
  };
  cancel.onclick = () => {
    if (dirty && !confirm('Discard unsaved changes?')) return;
    dirty = false;
    location.reload();
  };
  form.oninput = () => {
    dirty = true;
    status.textContent = 'Unsaved changes';
  };
  window.addEventListener('beforeunload', e => {
    if (dirty || busy) { e.preventDefault(); e.returnValue = ''; }
  });
  function insert(left, right) {
    const start = body.selectionStart;
    const end = body.selectionEnd;
    body.setRangeText(left + body.value.slice(start, end) + right, start, end);
    body.setSelectionRange(start + left.length, end + left.length);
    body.focus();
    form.oninput();
  }
  for (const b of form.querySelectorAll('[data-mark]')) {
    b.onclick = () => insert(b.dataset.mark, b.dataset.mark);
  }
  form.querySelector('#image').onclick = () => {
    const path = prompt('Image URL or path in assets/media/', '/media/');
    if (path) insert('![', '](' + path.replaceAll(' ', '%20') + ')');
  };
  function preview(show) {
    result.classList.toggle('post-content', show);
    body.hidden = show;
    result.hidden = !show;
    toggle.textContent = show ? 'Edit' : 'Preview';
    form.querySelectorAll('[data-mark],#image').forEach(b => b.disabled = show);
  }
  async function submit(action) {
    if (busy) return;
    const data = Object.fromEntries(new FormData(form));
    data.version = post?.version || '';
    busy = true;
    form.inert = true;
    status.textContent = action === 'save' ? 'Saving…' : 'Loading…';
    try {
      const response = await fetch('/_local/' + action, {
        method: 'POST', headers: {'Content-Type':'application/json','X-Local-Editor':token},
        body: JSON.stringify(data)
      });
      const reply = await response.json();
      if (!response.ok) throw new Error(reply.error);
      if (action === 'save') {
        dirty = false;
        busy = false;
        status.textContent = 'Saved locally';
        location.assign(reply.url);
      } else {
        result.innerHTML = reply.html;
        preview(true);
        status.textContent = 'Previewing Markdown';
      }
    } catch (err) { status.textContent = err.message; }
    finally { busy = false; form.inert = false; }
  }
  toggle.onclick = () => {
    if (!body.hidden) return submit('preview');
    preview(false);
    status.textContent = dirty ? 'Unsaved changes' : 'Local editor';
  };
  form.onsubmit = e => { e.preventDefault(); submit('save'); };
  form.onkeydown = e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      form.requestSubmit(save);
    }
  };
})();
