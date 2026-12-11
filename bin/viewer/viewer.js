/* RDK Reader: renders the project's Markdown files, links requirement IDs, searches, and reloads on change. */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const ID_RE = /\b[A-Z]{1,4}-[A-Z]{2,5}-\d{3}\b/g;
  const HAS_ID = /\b[A-Z]{1,4}-[A-Z]{2,5}-\d{3}\b/;
  const LABELS = {
    '00-Project-State.md': ['Project State', 'Where the project is'],
    'OQ-Answers.md': ['Open Questions', 'Answer sheet'],
    '01-BRS.md': ['BRS', 'Business Requirements Specification'],
    '01-BRD.md': ['BRD', 'Business Requirements Document'],
    '02-StRS.md': ['StRS', 'Stakeholder Requirements'],
    '02-PRD.md': ['PRD', 'Product Requirements'],
    '03-SRS.md': ['SRS', 'Software Requirements'],
    '04-Backlog.md': ['Backlog', 'Product Backlog'],
    '04-Release-Plan.md': ['Release Plan', 'Releases and milestones'],
  };
  const ORDER = ['00-Project-State.md', '01-BRS.md', '01-BRD.md', '02-StRS.md', '02-PRD.md', '03-SRS.md', '04-Backlog.md', '04-Release-Plan.md', 'OQ-Answers.md'];
  const STATUS = { ok: ['APPROVED', 'BASELINED', 'BASELINE', 'ACCEPTED', 'ANSWERED', 'RESOLVED', 'CLOSED', 'DONE', 'VERIFIED'], open: ['OPEN', 'REVIEW', 'IN REVIEW', 'PROPOSED', 'PENDING'], gone: ['DEPRECATED', 'REJECTED', 'WITHDRAWN', 'SUPERSEDED'], plain: ['DRAFT', 'DEFERRED'] };

  const state = { projects: [], project: null, files: [], text: {}, mtime: {}, ids: {}, current: null };

  // ---------- helpers ----------
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // GitHub-style heading slug, so the templates' own "Table Of Contents" links keep working.
  const slug = s => s.toLowerCase().trim().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
  const label = p => LABELS[p] || [p.replace(/^.*\//, '').replace(/\.md$/i, '').replace(/[-_]/g, ' '), ''];
  const route = (file, anchor) => '#/' + encodeURIComponent(state.project) + '/' + encodeURIComponent(file) + (anchor ? '/' + encodeURIComponent(anchor) : '');
  const api = (u, as) => fetch(u, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r[as](); });

  function splitFrontMatter(md) {
    const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(md);
    if (!m) return { meta: {}, body: md };
    const meta = {};
    m[1].split(/\r?\n/).forEach(line => {
      const kv = /^([A-Za-z_]+):\s*"?([^"#]*?)"?\s*(#.*)?$/.exec(line);
      if (kv && kv[2]) meta[kv[1]] = kv[2];
    });
    return { meta, body: md.slice(m[0].length) };
  }

  // Headings in source order with the same slugs the renderer gives them (duplicates get -1, -2).
  function headings(md) {
    const out = [], seen = {};
    let fence = false;
    for (const line of md.split(/\r?\n/)) {
      if (/^\s*(```|~~~)/.test(line)) fence = !fence;
      if (fence) continue;
      const h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
      if (!h) continue;
      const text = h[2].replace(/[`*_]/g, '');
      let s = slug(text);
      if (seen[s] != null) s = s + '-' + (++seen[s]); else seen[s] = 0;
      out.push({ level: h[1].length, text, slug: s, line });
    }
    return out;
  }

  // ---------- requirement ID index ----------
  // An ID is "defined" by a heading that starts with it, otherwise by the first table row whose first cell is it.
  function buildIndex() {
    const ids = {};
    for (const f of state.files) {
      const md = state.text[f.path];
      if (md == null) continue;
      const body = splitFrontMatter(md).body;
      for (const h of headings(body)) {
        const m = /^([A-Z]{1,4}-[A-Z]{2,5}-\d{3})\b\s*(.*)$/.exec(h.text);
        if (m && !(ids[m[1]] && ids[m[1]].heading)) ids[m[1]] = { file: f.path, anchor: h.slug, title: m[2], heading: true };
      }
      for (const line of body.split(/\r?\n/)) {
        const m = /^\|\s*([A-Z]{1,4}-[A-Z]{2,5}-\d{3})\s*\|(.*)$/.exec(line);
        if (!m) continue;
        const cells = m[2].split('|').map(c => c.trim().replace(/`/g, '')).filter(Boolean);
        const prev = ids[m[1]];
        if (!prev) ids[m[1]] = { file: f.path, anchor: 'id-' + m[1], title: cells[0] || '', detail: cells.slice(1, 3).join(' · ') };
        else if (!prev.detail) prev.detail = cells.slice(1, 3).join(' · ');
      }
    }
    state.ids = ids;
  }

  // ---------- rendering ----------
  const renderer = new marked.Renderer();
  renderer.html = ({ text }) => esc(text); // never run HTML from a document; it may quote outside material

  function renderDoc(file, keepScroll) {
    const md = state.text[file];
    const content = $('content');
    const y = window.scrollY;
    if (md == null) { content.innerHTML = '<p class="empty">This file could not be read.</p>'; return; }
    const { meta, body } = splitFrontMatter(md);
    content.innerHTML = marked.parse(body, { renderer, gfm: true });

    const hs = headings(body);
    content.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((el, i) => { if (hs[i]) el.id = hs[i].slug; });
    content.querySelectorAll('table').forEach(t => {
      const wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      t.replaceWith(wrap);
      wrap.appendChild(t);
    });
    content.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href').trim();
      if (/^(javascript|data|vbscript):/i.test(href)) { a.removeAttribute('href'); return; }
      const local = /^(?:\.\/)?([^:#?]+\.md)(?:#(.*))?$/i.exec(href);
      if (local) a.setAttribute('href', route(resolvePath(file, local[1]), local[2]));
      else if (href.startsWith('#')) a.setAttribute('href', route(file, href.slice(1)));
      else if (/^https?:/i.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    });
    decorate(content, file);
    mermaidBlocks(content);

    const [name, sub] = label(file);
    $('crumb').textContent = sub ? name + ' — ' + sub : name;
    $('meta').innerHTML = ['version', 'status', 'last_updated', 'tier']
      .filter(k => meta[k] && !/^</.test(meta[k]) && !/YYYY/.test(meta[k]))
      .map(k => '<span>' + esc((k === 'last_updated' ? 'Updated ' : k === 'version' ? 'v' : k === 'tier' ? 'Tier ' : '') + meta[k]) + '</span>').join('');
    document.title = name + ' · ' + state.project + ' · RDK Reader';
    buildToc();
    if (keepScroll) window.scrollTo(0, y);
  }

  function resolvePath(from, rel) {
    const parts = from.split('/').slice(0, -1);
    for (const p of rel.split('/')) { if (p === '..') parts.pop(); else if (p !== '.') parts.push(p); }
    return parts.join('/');
  }

  // Requirement IDs become links, status words become pills.
  function decorate(root, file) {
    root.querySelectorAll('tr').forEach(tr => {
      const first = tr.cells[0];
      const id = first && first.textContent.trim();
      if (id && /^[A-Z]{1,4}-[A-Z]{2,5}-\d{3}$/.test(id)) {
        const def = state.ids[id];
        if (def && def.file === file && def.anchor === 'id-' + id && !document.getElementById(def.anchor)) tr.id = def.anchor;
        first.innerHTML = '<span class="defn">' + esc(id) + '</span>';
      }
    });
    root.querySelectorAll('td').forEach(td => {
      const word = td.textContent.trim().toUpperCase();
      for (const kind in STATUS) {
        if (STATUS[kind].includes(word) && td.children.length === 0) td.innerHTML = '<span class="pill ' + kind + '">' + esc(word) + '</span>';
      }
    });
    root.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => {
      const m = /^([A-Z]{1,4}-[A-Z]{2,5}-\d{3})\b/.exec(h.textContent);
      if (m) h.innerHTML = h.innerHTML.replace(m[1], '<span class="defn">' + m[1] + '</span>');
    });
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement.closest('a,pre,h1,h2,h3,h4,h5,h6,.defn') || !HAS_ID.test(n.nodeValue) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) {
      const frag = document.createDocumentFragment();
      let last = 0;
      n.nodeValue.replace(ID_RE, (id, at) => {
        frag.append(n.nodeValue.slice(last, at));
        const def = state.ids[id];
        if (def) {
          const a = document.createElement('a');
          a.className = 'ref';
          a.href = route(def.file, def.anchor);
          a.dataset.id = id;
          a.textContent = id;
          frag.append(a);
        } else frag.append(id);
        last = at + id.length;
      });
      frag.append(n.nodeValue.slice(last));
      n.replaceWith(frag);
    }
  }

  let mermaidLib = null;
  function mermaidBlocks(root) {
    const blocks = [...root.querySelectorAll('pre > code.language-mermaid')];
    if (!blocks.length) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    // shortcut: diagrams load mermaid from jsDelivr, so they need internet; ship it in vendor/ if offline diagrams matter.
    mermaidLib = mermaidLib || import('https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs').then(m => m.default);
    mermaidLib.then(mermaid => {
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark ? 'dark' : 'neutral', fontFamily: 'inherit' });
      const nodes = blocks.filter(c => c.isConnected).map(code => {
        const div = document.createElement('div');
        div.className = 'mermaid';
        div.textContent = code.textContent;
        code.parentElement.replaceWith(div);
        return div;
      });
      return mermaid.run({ nodes });
    }).catch(() => {
      blocks.forEach(code => {
        if (!code.isConnected || code.parentElement.nextElementSibling?.classList.contains('note')) return;
        const p = document.createElement('p');
        p.className = 'note';
        p.textContent = 'Diagram shown as text: drawing it needs an internet connection.';
        code.parentElement.after(p);
      });
    });
  }

  // ---------- table of contents with scroll-spy ----------
  let spy = null;
  function buildToc() {
    const list = $('toc');
    list.innerHTML = '';
    if (spy) spy.disconnect();
    const hs = [...$('content').querySelectorAll('h2,h3')];
    for (const h of hs) {
      const li = document.createElement('li');
      if (h.tagName === 'H3') li.className = 'sub';
      const a = document.createElement('a');
      a.href = route(state.current, h.id);
      a.textContent = h.textContent;
      a.dataset.target = h.id;
      li.append(a);
      list.append(li);
    }
    spy = new IntersectionObserver(entries => {
      const hit = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!hit) return;
      list.querySelectorAll('a.active').forEach(a => a.classList.remove('active'));
      const a = list.querySelector('a[data-target="' + CSS.escape(hit.target.id) + '"]');
      if (a) {
        a.classList.add('active');
        // Scroll only the outline panel; scrollIntoView would also stop the page's own scrolling.
        const box = list.closest('.toc'), r = a.getBoundingClientRect();
        if (r.top < 0 || r.bottom > innerHeight) box.scrollTop += r.top - innerHeight / 3;
      }
    }, { rootMargin: '0px 0px -75% 0px' });
    hs.forEach(h => spy.observe(h));
  }

  // ---------- navigation ----------
  function buildNav() {
    const groups = { Documents: [], 'Change Requests': [], Reports: [], Other: [] };
    for (const f of state.files) {
      if (/^Change-Requests\//i.test(f.path)) groups['Change Requests'].push(f);
      else if (/^Reports\//i.test(f.path)) groups.Reports.push(f);
      else if (!f.path.includes('/')) groups.Documents.push(f);
      else groups.Other.push(f);
    }
    const rank = p => { const i = ORDER.indexOf(p); return i < 0 ? 99 : i; };
    groups.Documents.sort((a, b) => rank(a.path) - rank(b.path) || a.path.localeCompare(b.path));
    groups.Reports.sort((a, b) => b.path.localeCompare(a.path));
    const nav = $('nav');
    nav.innerHTML = '';
    for (const g in groups) {
      if (!groups[g].length) continue;
      const sec = document.createElement('div');
      sec.className = 'group';
      sec.innerHTML = '<p class="label">' + g + '</p><ul>' + groups[g].map(f => {
        const [name, sub] = label(f.path);
        return '<li><a href="' + route(f.path) + '" data-file="' + esc(f.path) + '">' + esc(name) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</a></li>';
      }).join('') + '</ul>';
      nav.append(sec);
    }
    markNav();
    const st = state.text['00-Project-State.md'];
    const m = st && /^\|\s*Current Stage\s*\|\s*`?([^|`]+?)`?\s*\|/m.exec(st);
    const stage = m && !m[1].startsWith('<') ? m[1].replace(/^S\d\s+/, '') : '';
    $('stage').hidden = !stage;
    $('stage').innerHTML = stage ? 'Current step: <strong>' + esc(stage) + '</strong>' : '';
  }
  function markNav() {
    $('nav').querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', a.dataset.file === state.current));
    $('nav').querySelectorAll('a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
  }

  function parseHash() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    return { project: parts[0], file: parts[1], anchor: parts[2] };
  }

  async function onRoute() {
    const r = parseHash();
    if (r.project && r.project !== state.project && state.projects.some(p => p.name === r.project)) await selectProject(r.project);
    const file = state.files.some(f => f.path === r.file) ? r.file
      : state.files.some(f => f.path === '00-Project-State.md') ? '00-Project-State.md' : state.files[0] && state.files[0].path;
    if (!file) { $('content').innerHTML = '<p class="empty">No documents yet.</p>'; return; }
    if (file !== state.current) { state.current = file; renderDoc(file); markNav(); }
    const target = r.anchor && document.getElementById(r.anchor);
    if (target) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      if (target.tagName === 'TR') { target.classList.add('flash'); setTimeout(() => target.classList.remove('flash'), 1600); }
    } else window.scrollTo(0, 0);
  }

  async function selectProject(name) {
    state.project = name;
    state.text = {};
    state.mtime = {};
    state.current = null;
    $('project-name').textContent = name;
    $('project').value = name;
    await sync(true);
  }

  // ---------- data and live reload ----------
  async function sync(force) {
    const projects = await api('/api/projects', 'json');
    state.projects = projects;
    const p = projects.find(x => x.name === state.project);
    if (!p) return false;
    const changed = p.files.filter(f => force || state.mtime[f.path] !== f.mtime);
    const removed = state.files.some(f => !p.files.some(g => g.path === f.path));
    await Promise.all(changed.map(async f => {
      state.text[f.path] = await api('/api/file?project=' + encodeURIComponent(state.project) + '&path=' + encodeURIComponent(f.path), 'text').catch(() => null);
      state.mtime[f.path] = f.mtime;
    }));
    const structural = force || removed || p.files.length !== state.files.length;
    state.files = p.files;
    if (!changed.length && !structural) return false;
    buildIndex();
    buildNav();
    if (!force && state.current && changed.some(f => f.path === state.current)) renderDoc(state.current, true);
    $('updated').textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return true;
  }

  // ---------- hover preview ----------
  function peek() {
    const box = $('peek');
    document.addEventListener('mouseover', e => {
      const a = e.target.closest && e.target.closest('a.ref');
      if (!a) return;
      const def = state.ids[a.dataset.id];
      if (!def) return;
      box.innerHTML = '<b>' + esc(a.dataset.id) + '</b>' + esc(def.title || '') + (def.detail ? '<i>' + esc(def.detail.slice(0, 220)) + '</i>' : '') + '<i>' + esc(label(def.file)[0]) + '</i>';
      const r = a.getBoundingClientRect();
      box.hidden = false;
      const top = r.bottom + 8 + box.offsetHeight > innerHeight ? r.top - box.offsetHeight - 8 : r.bottom + 8;
      box.style.top = top + 'px';
      box.style.left = Math.min(r.left, innerWidth - box.offsetWidth - 12) + 'px';
    });
    document.addEventListener('mouseout', e => { if (e.target.closest && e.target.closest('a.ref')) box.hidden = true; });
    addEventListener('scroll', () => { box.hidden = true; }, { passive: true });
  }

  // ---------- search ----------
  function search() {
    const dlg = $('search'), input = $('search-input'), list = $('search-results');
    let hits = [], sel = 0;
    const open = () => { dlg.hidden = false; input.value = ''; draw(); input.focus(); };
    const close = () => { dlg.hidden = true; };
    function run(q) {
      hits = [];
      const needle = q.toLowerCase();
      if (needle.length < 2) return;
      for (const f of state.files) {
        const md = state.text[f.path];
        if (!md) continue;
        const hs = headings(md);
        let hi = -1, fence = false;
        for (const line of md.split(/\r?\n/)) {
          if (/^\s*(```|~~~)/.test(line)) fence = !fence;
          if (!fence && hs[hi + 1] && line === hs[hi + 1].line) hi++;
          const at = line.toLowerCase().indexOf(needle);
          if (at < 0 || /^---$/.test(line)) continue;
          const h = hs[hi];
          hits.push({ file: f.path, anchor: h && h.slug, where: label(f.path)[0] + (h ? ' › ' + h.text : ''), line: line.replace(/^[#>|\s-]+/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*|__/g, '').replace(/\s*\|\s*$/, '').replace(/\s*\|\s*/g, ' · ').replace(/`/g, '') });
          if (hits.length >= 60) return;
        }
      }
    }
    function draw() {
      const q = input.value.trim();
      run(q);
      sel = 0;
      if (!hits.length) { list.innerHTML = q.length >= 2 ? '<li class="none">No matches</li>' : ''; return; }
      const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
      list.innerHTML = hits.map((h, i) => '<li role="option" data-i="' + i + '"' + (i === 0 ? ' aria-selected="true"' : '') + '><div class="where">' + esc(h.where) + '</div><div class="what">' + esc(h.line).replace(re, m => '<mark>' + m + '</mark>') + '</div></li>').join('');
    }
    function go(i) {
      const h = hits[i];
      if (!h) return;
      close();
      location.hash = route(h.file, h.anchor);
    }
    function move(d) {
      if (!hits.length) return;
      sel = (sel + d + hits.length) % hits.length;
      list.querySelectorAll('li').forEach((li, i) => li.setAttribute('aria-selected', i === sel));
      list.children[sel].scrollIntoView({ block: 'nearest' });
    }
    input.addEventListener('input', draw);
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') go(sel);
      else if (e.key === 'Escape') close();
    });
    list.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) go(+li.dataset.i); });
    dlg.addEventListener('mousedown', e => { if (e.target === dlg) close(); });
    $('search-open').addEventListener('click', open);
    document.addEventListener('keydown', e => {
      const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); open(); }
      else if (e.key === 'Escape' && !dlg.hidden) close();
    });
  }

  // ---------- start ----------
  function theme() {
    const btn = $('theme');
    const show = () => { btn.textContent = document.documentElement.dataset.theme === 'dark' ? 'Light' : 'Dark'; };
    show();
    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('rdk-theme', next);
      show();
      if (state.current) renderDoc(state.current, true);
    });
  }

  async function start() {
    theme();
    peek();
    search();
    try {
      state.projects = await api('/api/projects', 'json');
    } catch (e) {
      $('content').innerHTML = '<p class="empty">The reader server is not running. Start it again with <code>npx requirements-documentation-kit view</code>.</p>';
      return;
    }
    const pick = $('project');
    if (state.projects.length > 1) {
      pick.closest('label').hidden = false;
      pick.innerHTML = state.projects.map(p => '<option>' + esc(p.name) + '</option>').join('');
      pick.addEventListener('change', () => { location.hash = '#/' + encodeURIComponent(pick.value); });
    }
    const wanted = parseHash().project;
    await selectProject(state.projects.some(p => p.name === wanted) ? wanted : state.projects[0].name);
    addEventListener('hashchange', onRoute);
    await onRoute();
    setInterval(() => sync(false).catch(() => { $('updated').textContent = 'Reader stopped'; }), 2000);
  }

  start();
})();
