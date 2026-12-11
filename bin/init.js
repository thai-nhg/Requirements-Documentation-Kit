#!/usr/bin/env node

if (process.argv[2] === 'view') {
  require('./view.js');
} else {

const fs = require('fs');
const path = require('path');

const foldersToCopy = ['Agent', 'Context', 'User'];
const sourceDir = path.join(__dirname, '..');
const targetDir = path.join(process.cwd(), 'RDK');
// One shared copy in .agents/skills (read by Codex and Antigravity); .claude/skills links to it for Claude Code.
const sharedSkillsDir = path.join(process.cwd(), '.agents', 'skills');
const claudeSkillsDir = path.join(process.cwd(), '.claude', 'skills');

function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  
  if (isDirectory) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach(function(childItemName) {
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else {
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(src, dest);
    } else {
      console.log(`Skipped existing file: ${dest}`);
    }
  }
}

console.log('Initializing Requirements Documentation Kit templates...');

foldersToCopy.forEach(folder => {
  const src = path.join(sourceDir, folder);
  const dest = path.join(targetDir, folder);
  
  if (fs.existsSync(src)) {
    copyRecursiveSync(src, dest);
    console.log(`Copied ${folder}/`);
  } else {
    console.warn(`Warning: Folder ${folder} not found in the package.`);
  }
});

const skills = fs.readdirSync(path.join(sourceDir, 'Skills'));
fs.mkdirSync(claudeSkillsDir, { recursive: true });
skills.forEach(skill => {
  const shared = path.join(sharedSkillsDir, skill);
  const claude = path.join(claudeSkillsDir, skill);
  copyRecursiveSync(path.join(sourceDir, 'Skills', skill), shared);
  if (fs.existsSync(claude)) {
    console.log(`Skipped existing skill: ${claude}`);
    return;
  }
  try {
    // 'junction' lets Windows link folders without admin rights; other systems ignore the type.
    fs.symlinkSync(shared, claude, 'junction');
  } catch (err) {
    // shortcut: this copy does not follow later updates to .agents/skills; delete it and re-run init to relink.
    copyRecursiveSync(shared, claude);
    console.log(`Could not link ${claude} (${err.code}); copied instead.`);
  }
});
console.log(`Installed skills in .agents/skills/ (Codex, Antigravity), linked from .claude/skills/ (Claude Code): ${skills.join(', ')}`);

console.log('Done! Templates have been copied to the RDK/ directory.');
console.log('Start with /rdk in Claude Code or Antigravity, or $rdk in Codex.');
console.log('Other commands: rdk-status, rdk-validate, rdk-change, rdk-delivery, rdk-view.');
console.log('Read your documents in the browser: npx requirements-documentation-kit view');
}
