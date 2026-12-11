// Mechanical checks for RDK documents: `npx requirements-documentation-kit check [folder] [--json]`.
// Covers what a script can decide (IDs, references, tables of contents, markers); meaning stays with Macro Validation.

const fs = require('fs');
const path = require('path');
const ids = require('./ids.js');
const { findProjects, listMarkdown } = require('./view.js');

const typeOf = id => id.split('-')[0];
const IGNORE_UNDEFINED = ['Q', 'CR']; // kit question bank; change requests live in their own files
const RECORD_TYPES = ['DEC', 'CR', 'OQ', 'RISK', 'TBD']; // records that may name deprecated items
const UPSTREAM_TYPES = ['BG', 'STR', 'F', 'US', 'UC'];

function checkProject(dir) {
  // Only the documents themselves; Reports/ and Change-Requests/ quote IDs that may be gone or not yet applied.
  const files = listMarkdown(dir).map(f => f.path).filter(p => !p.includes('/'));
  const errors = [], warnings = [];
  const scans = {};
  for (const f of files) scans[f] = ids.scan(fs.readFileSync(path.join(dir, f), 'utf8'));

  const sites = {}, deprecated = new Set();
  for (const f of files) {
    if (f === 'OQ-Answers.md') continue; // copies of questions owned by other documents
    for (const d of scans[f].defs) (sites[d.id] = sites[d.id] || []).push({ file: f, n: d.n, kind: d.kind });
    for (const r of scans[f].rows) if (r.kind === 'deprecated') deprecated.add(r.id);
  }

  for (const id in sites) {
    const s = sites[id];
    const byFile = [...new Set(s.map(x => x.file))];
    const twice = byFile.some(f => s.filter(x => x.file === f && x.kind === 'heading').length > 1 || s.filter(x => x.file === f && x.kind === 'row').length > 1);
    if (byFile.length > 1 || twice) errors.push({ file: s[0].file, line: s[0].n, id, rule: 'duplicate', message: `${id} is defined more than once: ${s.map(x => x.file + ':' + x.n).join(', ')}` });
    if (deprecated.has(id)) errors.push({ file: s[0].file, line: s[0].n, id, rule: 'deprecated-active', message: `${id} is in a Deprecated Items register but still defined in the body` });
  }

  const referenced = {}, reported = new Set(), unknown = new Set();
  let usesGwt = [], definesGiven = false;
  for (const f of files) {
    const r = scans[f];
    for (const ref of r.refs) {
      referenced[ref.id] = (referenced[ref.id] || 0) + 1;
      const type = typeOf(ref.id);
      if (!ids.TYPES.includes(type)) { unknown.add(ref.id); continue; }
      const key = f + ref.id;
      if (!sites[ref.id] && !deprecated.has(ref.id) && !IGNORE_UNDEFINED.includes(type) && !reported.has(key)) {
        reported.add(key);
        errors.push({ file: f, line: ref.n, id: ref.id, rule: 'undefined', message: `${ref.id} is referenced but never defined` });
      }
      const owner = ref.owner && typeOf(ref.owner);
      if (deprecated.has(ref.id) && !['deprecated', 'history'].includes(ref.table) && !RECORD_TYPES.includes(owner) && !reported.has('d' + key)) {
        reported.add('d' + key);
        warnings.push({ file: f, line: ref.n, id: ref.id, rule: 'deprecated-ref', message: `${ref.id} is deprecated but still referenced` });
      }
    }

    // Table of contents: every link resolves, and every ## and ### heading after it is listed.
    if (r.toc.length) {
      const slugs = new Set(r.headings.map(h => h.slug));
      const listed = new Set(r.toc.map(t => t.anchor));
      const end = r.toc[r.toc.length - 1].n;
      for (const t of r.toc) if (!slugs.has(t.anchor)) errors.push({ file: f, line: t.n, rule: 'toc-broken', message: `Table of contents links to "#${t.anchor}", which is not a heading` });
      for (const h of r.headings) {
        if (h.n > end && (h.level === 2 || h.level === 3) && !listed.has(h.slug) && !new RegExp('^' + ids.ID).test(h.text)) {
          errors.push({ file: f, line: h.n, rule: 'toc-missing', message: `Heading "${h.text}" is missing from the table of contents` });
        }
      }
    }

    const lang = r.meta.output_language;
    if (r.gwt && lang && !/^en\b/i.test(lang)) usesGwt.push({ file: f, count: r.gwt, lang });
    if (r.definesGiven) definesGiven = true;
  }

  for (const id in sites) if (!ids.TYPES.includes(typeOf(id))) unknown.add(id);
  for (const id of unknown) warnings.push({ id, rule: 'unknown-type', message: `${id} uses type "${typeOf(id)}", which is not in Output Rules Section 4` });
  if (!definesGiven) for (const g of usesGwt) {
    warnings.push({ file: g.file, rule: 'keywords', message: `${g.count} English Given/When/Then lines in a "${g.lang}" document, and no glossary row defines them (Terminology-Glossary Handling, Output Language is not English)` });
  }

  const counts = {};
  for (const id in sites) counts[typeOf(id)] = (counts[typeOf(id)] || 0) + 1;
  const markers = {};
  for (const f of files) for (const k in scans[f].markers) markers[k] = (markers[k] || 0) + scans[f].markers[k];
  const unreferenced = Object.keys(sites).filter(id => UPSTREAM_TYPES.includes(typeOf(id)) && !referenced[id]).sort();

  return { files, errors, warnings, counts, markers, unreferenced };
}

function print(name, r) {
  const at = x => x.file ? `${x.file}${x.line ? ':' + x.line : ''}  ` : '';
  console.log(`RDK check: ${name} (${r.files.length} documents)`);
  if (r.errors.length) { console.log(`\nErrors (${r.errors.length})`); r.errors.forEach(e => console.log('  ' + at(e) + e.message)); }
  if (r.warnings.length) { console.log(`\nWarnings (${r.warnings.length})`); r.warnings.forEach(w => console.log('  ' + at(w) + w.message)); }
  console.log('\nIDs defined: ' + (Object.entries(r.counts).sort().map(([t, n]) => `${t} ${n}`).join(', ') || 'none'));
  console.log('Markers: ' + Object.entries(r.markers).map(([k, n]) => `[${k}] ${n}`).join(', '));
  if (r.unreferenced.length) console.log('Not referenced by any other item: ' + r.unreferenced.join(', '));
  console.log(`\n${r.errors.length} errors, ${r.warnings.length} warnings.`);
}

function main(argv) {
  const json = argv.includes('--json');
  const root = path.resolve(argv.filter(a => !a.startsWith('--'))[0] || process.cwd());
  const projects = findProjects(root);
  if (!projects.length) {
    console.error(`No RDK project found in ${root}. Pass the documents folder: npx requirements-documentation-kit check <folder>`);
    process.exit(2);
  }
  const results = projects.map(p => Object.assign({ project: p.name }, checkProject(p.dir)));
  if (json) console.log(JSON.stringify(results, null, 2));
  else results.forEach((r, i) => { if (i) console.log('\n'); print(r.project, r); });
  process.exitCode = results.some(r => r.errors.length) ? 1 : 0;
}

module.exports = { checkProject };
if (require.main === module || process.argv[2] === 'check') main(process.argv.slice(require.main === module ? 2 : 3));
