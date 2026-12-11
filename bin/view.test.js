const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { findProjects, resolveInside } = require('./view.js');

test('resolveInside only allows .md files inside the project', () => {
  const dir = path.join(os.tmpdir(), 'rdk-proj');
  assert.strictEqual(resolveInside(dir, '03-SRS.md'), path.join(dir, '03-SRS.md'));
  assert.strictEqual(resolveInside(dir, 'Reports/R-2026-01-01.md'), path.join(dir, 'Reports', 'R-2026-01-01.md'));
  assert.strictEqual(resolveInside(dir, '../secret.md'), null);
  assert.strictEqual(resolveInside(dir, '../../package.json'), null);
  assert.strictEqual(resolveInside(dir, 'notes.txt'), null);
  assert.strictEqual(resolveInside(dir, path.join(dir, '03-SRS.md')), null);
  assert.strictEqual(resolveInside(dir, ''), null);
  assert.strictEqual(resolveInside(dir, null), null);
});

test('findProjects finds folders holding 00-Project-State.md', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rdk-root-'));
  fs.mkdirSync(path.join(root, 'ProjectDocuments', 'Shop'), { recursive: true });
  fs.mkdirSync(path.join(root, 'ProjectDocuments', 'Empty'), { recursive: true });
  fs.writeFileSync(path.join(root, 'ProjectDocuments', 'Shop', '00-Project-State.md'), '# State');
  assert.deepStrictEqual(findProjects(root).map(p => p.name), ['Shop']);
  assert.deepStrictEqual(findProjects(path.join(root, 'ProjectDocuments', 'Shop')).map(p => p.name), ['Shop']);
  fs.rmSync(root, { recursive: true, force: true });
});
