/* RDK document scanner, shared by `check` (Node) and the reader (browser, as window.RDKIds).
   Where an ID is defined: Agent/01-Core/05-Output Rules.md Section 4.1. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RDKIds = factory();
})(this, function () {
  'use strict';

  const ID = '[A-Z]{1,5}-[A-Z]{2,8}-\\d{3}';
  const ONLY_ID = new RegExp('^' + ID + '$');
  const STARTS_ID = new RegExp('^(' + ID + ')\\b\\s*(.*)$');
  const idRe = () => new RegExp('\\b' + ID + '\\b', 'g');

  // Canonical types, Agent/01-Core/05-Output Rules.md Section 4 (a test keeps the two in step).
  const TYPES = ['FR', 'NFR', 'BR', 'UC', 'US', 'EP', 'TRN', 'RC', 'RLS', 'MS', 'AF', 'EF', 'CON', 'F', 'AC', 'PF', 'STK', 'UCL', 'STR', 'OPS', 'BP', 'ACT', 'EXT', 'BG', 'SC', 'ENT', 'REL', 'ATTR', 'VAL', 'MIG', 'UI', 'IF', 'SEC', 'STATE', 'TR', 'ERR', 'EDGE', 'DIA', 'REF', 'ASM', 'DEP', 'OQ', 'DEC', 'RISK', 'TBD', 'CR', 'Q'];

  // Tables that list or summarize items defined elsewhere, known by their header row.
  // Header names stay in English in every Output Language (Output Rules Section 12).
  const REFERENCE_TABLES = [
    /^Requirement ID \| Name \| Priority \| Status$/, // SRS 8.1 Functional Requirement Index
    /^ID \| Upstream/, // SRS 16.1 Traceability Matrix
    /^Feature ID \| Feature Name \| Use Cases/, // SRS 5.1 Feature Map
    /^Business Goal ID \| Summary \|/, // BRD 6.1
    /^Business Goal ID \| Goal Summary \|/, // StRS 3
    /^BRS Item ID \|/, // StRS 4
    /^STR ID \| Parent BG/, // StRS 9
    /^Question ID \| Owning Document/, // Project State 5
    /^Decision ID \| Decision \| Date \| Decided By/, // Project State 6
    /^Date Applied \|/, // OQ-Answers applied log
  ];

  const safeDecode = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const clean = s => s.trim().replace(/[`*]/g, '').trim();
  const cellsOf = line => line.trim().replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map(clean);

  function tableKind(header) {
    const h = header.join(' | ');
    if (/^ID \| Title \| Deprecated Date/.test(h)) return 'deprecated';
    if (/Change Description|Changed Sections/.test(h)) return 'history';
    return REFERENCE_TABLES.some(re => re.test(h)) ? 'ref' : 'def';
  }

  // GitHub-style heading slug, so the templates' own "Table Of Contents" links resolve.
  const slug = s => s.toLowerCase().trim().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

  function splitFrontMatter(md) {
    const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(md);
    if (!m) return { meta: {}, body: md, offset: 0 };
    const meta = {};
    m[1].split(/\r?\n/).forEach(line => {
      const kv = /^([A-Za-z_]+):\s*"?([^"#]*?)"?\s*(#.*)?$/.exec(line);
      if (kv && kv[2]) meta[kv[1]] = kv[2];
    });
    return { meta, body: md.slice(m[0].length), offset: m[0].split('\n').length - 1 };
  }

  // Headings in source order with the slugs the renderer gives them (duplicates get -1, -2).
  function headings(md) {
    const out = [], seen = {};
    let fence = false;
    md.split(/\r?\n/).forEach((line, i) => {
      if (/^\s*(```|~~~)/.test(line)) fence = !fence;
      if (fence) return;
      const h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
      if (!h) return;
      const text = h[2].replace(/[`*_]/g, '');
      let s = slug(text);
      if (seen[s] != null) s = s + '-' + (++seen[s]); else seen[s] = 0;
      out.push({ level: h[1].length, text, slug: s, line, n: i + 1 });
    });
    return out;
  }

  // One pass over a Markdown file. Line numbers (n) count from 1 in the whole file.
  function scan(md) {
    const { meta, body, offset } = splitFrontMatter(md);
    const lines = body.split(/\r?\n/);
    const hs = headings(body).map(h => Object.assign(h, { n: h.n + offset }));
    const defs = [], rows = [], refs = [], links = [];
    const markers = { TBD: 0, CONFLICT: 0, ASSUMPTION: 0, REVIEW: 0 };
    let fence = false, table = null, tableNo = 0, lastRowId = null, gwt = 0, definesGiven = false;
    const headingAt = {};
    hs.forEach(h => { headingAt[h.n] = h; });

    lines.forEach((line, i) => {
      const n = i + 1 + offset;
      if (/^\s*(```|~~~)/.test(line)) { fence = !fence; return; }
      if (fence) return;

      let defId = null, defining = false;
      if (/^\s*\|/.test(line)) {
        const cells = cellsOf(line);
        if (!table) { table = { header: cells, kind: tableKind(cells), no: ++tableNo }; lastRowId = null; return; }
        if (cells.every(c => /^:?-{2,}:?$/.test(c))) return;
        if (/^Given\b/i.test(cells[0])) definesGiven = true; // glossary row for the keyword
        if (ONLY_ID.test(cells[0])) {
          defId = cells[0];
          defining = table.kind === 'def' || table.kind === 'deprecated';
          if (defId !== lastRowId) rows.push({ id: defId, n, kind: table.kind, table: table.no, cells });
          lastRowId = defId;
        } else lastRowId = null;
      } else table = null;

      const h = headingAt[n];
      if (h) {
        const m = STARTS_ID.exec(h.text);
        if (m) { defId = m[1]; defining = true; defs.push({ id: m[1], n, kind: 'heading', anchor: h.slug, title: m[2] }); }
      }

      const link = /^\s*[-*]\s+\[([^\]]+)\]\(#([^)\s]+)\)/.exec(line);
      if (link) links.push({ text: link[1], anchor: safeDecode(link[2]), n });

      if (/\bGiven\b[^.]*\bwhen\b[^.]*\bthen\b/i.test(line)) gwt++;
      for (const k in markers) markers[k] += (line.match(new RegExp('\\[' + k + '[\\]:]', 'g')) || []).length;

      let skipped = false;
      line.replace(/<[^<>]*>/g, ' ').replace(idRe(), id => { // <...> is a template placeholder, not a reference
        if (defining && id === defId && !skipped) { skipped = true; return id; } // the defining mention itself
        refs.push({ id, n, table: table ? table.kind : null, owner: defId });
        return id;
      });
    });

    rows.filter(r => r.kind === 'def').forEach(r => defs.push({ id: r.id, n: r.n, kind: 'row', anchor: 'id-' + r.id, title: r.cells[1] || '', detail: r.cells.slice(2, 4).join(' · ') }));

    // The table of contents is the first run of three or more "- [text](#anchor)" lines.
    let toc = [];
    for (let i = 0; i < links.length && !toc.length; i++) {
      let j = i;
      while (j + 1 < links.length && links[j + 1].n === links[j].n + 1) j++;
      if (j - i >= 2) toc = links.slice(i, j + 1);
      i = j;
    }

    return { meta, headings: hs, defs, rows, refs, toc, markers, gwt, definesGiven };
  }

  return { ID, ONLY_ID, idRe, TYPES, tableKind, cellsOf, slug, splitFrontMatter, headings, scan };
});
