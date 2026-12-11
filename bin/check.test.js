const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ids = require('./ids.js');
const { checkProject } = require('./check.js');

test('TYPES matches the type table in Output Rules Section 4', () => {
  const rules = fs.readFileSync(path.join(__dirname, '..', 'Agent', '01-Core', '05-Output Rules.md'), 'utf8');
  const section = rules.slice(rules.indexOf('## 4.'), rules.indexOf('## 5.'));
  const listed = [...section.matchAll(/^\| `([A-Z]+)` \|/gm)].map(m => m[1]);
  assert.deepStrictEqual([...ids.TYPES].sort(), listed.sort());
});

test('scan tells definitions from index rows, process steps and placeholders', () => {
  const md = [
    '| Requirement ID | Name | Priority | Status |', '|---|---|---|---|', '| FR-AUTH-001 | Sign in | Must | DRAFT |', '',
    '#### FR-AUTH-001 Sign in', '',
    '| Process ID | Step | Participant |', '|---|---|---|', '| BP-GEN-001 | 1 | Clerk |', '| BP-GEN-001 | 2 | Clerk |', '',
    '| State ID | Entity |', '|---|---|', '| STATE-GEN-001 | Order |', '',
    'Limit: `<for example NFR-PERF-004>`',
  ].join('\n');
  const r = ids.scan(md);
  assert.deepStrictEqual(r.defs.map(d => d.id + ':' + d.kind), ['FR-AUTH-001:heading', 'BP-GEN-001:row', 'STATE-GEN-001:row']);
  assert.ok(!r.refs.some(x => x.id === 'NFR-PERF-004'));
  assert.ok(r.refs.some(x => x.id === 'FR-AUTH-001' && x.table === 'ref'));
});

test('check reports duplicates, broken references, table of contents gaps and untranslated keywords', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rdk-check-'));
  fs.writeFileSync(path.join(dir, '00-Project-State.md'), '# State\n');
  fs.writeFileSync(path.join(dir, '02-PRD.md'), [
    '| Goal ID | Goal |', '|---|---|', '| BG-GEN-001 | Grow |',
  ].join('\n'));
  fs.writeFileSync(path.join(dir, '03-SRS.md'), [
    '---', 'output_language: vi', '---', '# SRS', '',
    '## Table Of Contents', '', '- [1. One](#1-one)', '- [2. Two](#2-two)', '- [3. Gone](#3-gone)', '',
    '## 1. One', '', '### 1.1 Not Listed', '', '## 2. Two', '',
    '| Goal ID | Goal |', '|---|---|', '| BG-GEN-001 | Grow again |', '',
    '#### FR-GEN-001 Do', '', 'Parent: FR-GEN-999', '',
    '1. Given a cart, when the user pays, then the order is created.',
  ].join('\n'));
  const r = checkProject(dir);
  const rules = r.errors.map(e => e.rule).sort();
  assert.deepStrictEqual(rules, ['duplicate', 'toc-broken', 'toc-missing', 'undefined']);
  assert.ok(r.errors.find(e => e.rule === 'undefined').message.includes('FR-GEN-999'));
  assert.ok(r.warnings.some(w => w.rule === 'keywords'));

  fs.appendFileSync(path.join(dir, '03-SRS.md'), '\n\n| Term | Definition |\n|---|---|\n| Given / When / Then | Cho trước / Khi / Thì |\n');
  assert.ok(!checkProject(dir).warnings.some(w => w.rule === 'keywords'));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('the shipped templates pass their own table of contents check', () => {
  const ctx = path.join(__dirname, '..', 'Context');
  for (const f of fs.readdirSync(ctx).filter(f => f.endsWith('-Template.md'))) {
    const r = ids.scan(fs.readFileSync(path.join(ctx, f), 'utf8'));
    if (!r.toc.length) continue;
    const slugs = new Set(r.headings.map(h => h.slug)), listed = new Set(r.toc.map(t => t.anchor));
    const end = r.toc[r.toc.length - 1].n;
    assert.deepStrictEqual(r.toc.filter(t => !slugs.has(t.anchor)).map(t => t.anchor), [], f);
    assert.deepStrictEqual(r.headings.filter(h => h.n > end && h.level <= 3 && h.level >= 2 && !listed.has(h.slug) && !ids.ONLY_ID.test(h.text.split(' ')[0])).map(h => h.text), [], f);
  }
});
