const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { install } = require('./install.js');

const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const read = file => fs.readFileSync(file, 'utf8');

function fakeKit(root, files) {
  fs.rmSync(root, { recursive: true, force: true });
  for (const [rel, text] of Object.entries(files)) write(path.join(root, rel), text);
}

test('install, then update: backs up changed and dropped kit files, never touches project files', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rdk-install-'));
  const kit = path.join(tmp, 'kit'), cwd = path.join(tmp, 'project');
  fs.mkdirSync(cwd);

  fakeKit(kit, { 'Agent/AGENTS.md': 'v1 rules', 'Agent/Old.md': 'old', 'Context/T.md': 't', 'User/G.md': 'g', 'Skills/rdk/SKILL.md': 's1' });
  const first = install({ sourceDir: kit, cwd, version: '1.0.0' });
  assert.strictEqual(first.from, null);
  assert.strictEqual(read(path.join(cwd, 'RDK/Agent/AGENTS.md')), 'v1 rules');
  assert.strictEqual(read(path.join(cwd, '.claude/skills/rdk/SKILL.md')), 's1');

  // The user's own material next to the kit.
  write(path.join(cwd, 'RDK/Context/Context.md'), 'my idea');
  write(path.join(cwd, 'ProjectDocuments/Shop/03-SRS.md'), 'my srs');

  fakeKit(kit, { 'Agent/AGENTS.md': 'v2 rules', 'Context/T.md': 't', 'User/G.md': 'g', 'Skills/rdk/SKILL.md': 's2' });
  const second = install({ sourceDir: kit, cwd, version: '2.0.0' });
  assert.strictEqual(second.from, '1.0.0');
  assert.strictEqual(read(path.join(cwd, 'RDK/Agent/AGENTS.md')), 'v2 rules');
  assert.strictEqual(read(path.join(cwd, '.claude/skills/rdk/SKILL.md')), 's2');
  assert.ok(!fs.existsSync(path.join(cwd, 'RDK/Agent/Old.md')));
  assert.deepStrictEqual(second.removed, ['RDK/Agent/Old.md']);
  assert.strictEqual(read(path.join(cwd, second.backup, 'RDK/Agent/AGENTS.md')), 'v1 rules');
  assert.strictEqual(read(path.join(cwd, second.backup, 'RDK/Agent/Old.md')), 'old');
  assert.strictEqual(read(path.join(cwd, 'RDK/Context/Context.md')), 'my idea');
  assert.strictEqual(read(path.join(cwd, 'ProjectDocuments/Shop/03-SRS.md')), 'my srs');

  const third = install({ sourceDir: kit, cwd, version: '2.0.0' });
  assert.deepStrictEqual([third.added, third.updated, third.removed], [[], [], []]);

  // A tampered stamp cannot make install delete files outside the kit.
  const stamp = path.join(cwd, 'RDK/.rdk-version');
  const s = JSON.parse(read(stamp));
  s.files.push('ProjectDocuments/Shop/03-SRS.md', 'RDK/Agent/../../ProjectDocuments/Shop/03-SRS.md');
  fs.writeFileSync(stamp, JSON.stringify(s));
  install({ sourceDir: kit, cwd, version: '2.0.0' });
  assert.strictEqual(read(path.join(cwd, 'ProjectDocuments/Shop/03-SRS.md')), 'my srs');

  fs.rmSync(tmp, { recursive: true, force: true });
});

test('update from several skills to one removes the dropped skills, their folders and their links', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rdk-skills-'));
  const kit = path.join(tmp, 'kit'), cwd = path.join(tmp, 'project');
  fs.mkdirSync(cwd);
  const base = { 'Agent/A.md': 'a', 'Context/T.md': 't', 'User/G.md': 'g' };

  fakeKit(kit, { ...base, 'Skills/rdk/SKILL.md': 's', 'Skills/rdk-status/SKILL.md': 'st' });
  install({ sourceDir: kit, cwd, version: '1.0.0' });
  assert.ok(fs.existsSync(path.join(cwd, '.claude/skills/rdk-status/SKILL.md')));

  fakeKit(kit, { ...base, 'Skills/rdk/SKILL.md': 's', 'Skills/rdk/commands/status.md': 'st' });
  install({ sourceDir: kit, cwd, version: '2.0.0' });
  for (const rel of ['.agents/skills/rdk-status', '.claude/skills/rdk-status']) {
    assert.throws(() => fs.lstatSync(path.join(cwd, rel)), rel);
  }
  assert.strictEqual(read(path.join(cwd, '.claude/skills/rdk/commands/status.md')), 'st');

  fs.rmSync(tmp, { recursive: true, force: true });
});
