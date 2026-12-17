// Installs or updates the kit in a project. Same path for both: new files are added, changed kit files are
// backed up then replaced, files dropped from the kit are backed up then removed. Project documents are never touched.

const fs = require('fs');
const path = require('path');

const KIT_FOLDERS = ['Agent', 'Context', 'User'];
const OWNED = /^(RDK\/(Agent|Context|User)|\.agents\/skills|\.claude\/skills)\//; // the only places install may write or delete
const today = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD, local time

function walk(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, base));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

function readStamp(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return {}; }
}

function install({ sourceDir, cwd, version }) {
  const stampFile = path.join(cwd, 'RDK', '.rdk-version');
  const old = readStamp(stampFile);
  const backupRel = `RDK/.backup/${old.version || 'previous'}-${today()}`;
  const result = { from: old.version || null, to: version, added: [], updated: [], removed: [], backup: null };
  const files = [];

  const backup = rel => {
    const dest = path.join(cwd, backupRel, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(cwd, rel), dest);
    result.backup = backupRel;
  };

  const put = (src, rel) => {
    files.push(rel);
    const dest = path.join(cwd, rel);
    const data = fs.readFileSync(src);
    if (fs.existsSync(dest)) {
      if (fs.readFileSync(dest).equals(data)) return;
      backup(rel);
      result.updated.push(rel);
    } else result.added.push(rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, data);
  };

  const putTree = (srcDir, destRel) => walk(srcDir).forEach(f => put(path.join(srcDir, f), `${destRel}/${f}`));

  for (const folder of KIT_FOLDERS) putTree(path.join(sourceDir, folder), `RDK/${folder}`);

  // One shared copy in .agents/skills (Codex, Antigravity); .claude/skills links to it for Claude Code.
  const skills = fs.readdirSync(path.join(sourceDir, 'Skills'));
  for (const skill of skills) {
    const src = path.join(sourceDir, 'Skills', skill);
    putTree(src, `.agents/skills/${skill}`);
    const claude = path.join(cwd, '.claude', 'skills', skill);
    let link = null;
    try { link = fs.lstatSync(claude); } catch (e) { /* not there yet */ }
    if (link && link.isSymbolicLink()) continue; // follows .agents/skills already
    if (!link) {
      fs.mkdirSync(path.dirname(claude), { recursive: true });
      try {
        // 'junction' lets Windows link folders without admin rights; other systems ignore the type.
        fs.symlinkSync(path.join(cwd, '.agents', 'skills', skill), claude, 'junction');
        continue;
      } catch (e) { /* fall through to a copy */ }
    }
    putTree(src, `.claude/skills/${skill}`);
  }

  // Files an earlier version installed that this version no longer ships.
  const keep = new Set(files);
  const dropped = new Set();
  for (const rel of old.files || []) {
    if (keep.has(rel) || !OWNED.test(rel) || rel.split('/').includes('..')) continue;
    const full = path.join(cwd, rel);
    if (!fs.existsSync(full)) continue;
    backup(rel);
    fs.unlinkSync(full);
    result.removed.push(rel);
    const m = rel.match(/^\.agents\/skills\/([^/]+)\//);
    if (m) dropped.add(m[1]);
  }

  // A skill this version no longer ships leaves an empty folder and a dangling .claude link behind.
  for (const name of dropped) {
    if (skills.includes(name)) continue;
    const link = path.join(cwd, '.claude', 'skills', name);
    try { if (fs.lstatSync(link).isSymbolicLink()) fs.unlinkSync(link); } catch (e) { /* not linked */ }
    for (const dir of [path.join(cwd, '.agents', 'skills', name), link]) {
      try { fs.rmdirSync(dir); } catch (e) { /* missing, or holds files that are not the kit's */ }
    }
  }

  fs.writeFileSync(stampFile, JSON.stringify({ version, checked: today(), files }, null, 2) + '\n');
  result.skills = skills;
  return result;
}

module.exports = { install, walk };
