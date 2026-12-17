#!/usr/bin/env node
// requirements-documentation-kit [update | view | check]

const path = require('path');
const command = process.argv[2];

if (command === 'view') require('./view.js');
else if (command === 'check') require('./check.js');
else {
  const { install } = require('./install.js');
  const { version } = require('../package.json');
  const r = install({ sourceDir: path.join(__dirname, '..'), cwd: process.cwd(), version });
  const changes = `${r.added.length} added, ${r.updated.length} updated, ${r.removed.length} removed`;
  const saved = r.backup ? `\nYour previous copies of replaced files are in ${r.backup}/` : '';

  if (command === 'update') {
    if (r.from === version && !r.added.length && !r.updated.length && !r.removed.length) console.log(`RDK is up to date (${version}).`);
    else console.log(`RDK updated ${r.from || 'from an earlier version'} -> ${version}: ${changes}.${saved}`);
  } else {
    console.log(r.from ? `Requirements Documentation Kit ${r.from} -> ${version}: ${changes}.${saved}` : `Requirements Documentation Kit ${version} installed in RDK/.`);
    console.log(`Skill in .agents/skills/ (Codex, Antigravity), linked from .claude/skills/ (Claude Code): ${r.skills.join(', ')}`);
    console.log('Start with /rdk in Claude Code or Antigravity, or $rdk in Codex.');
    console.log('Subcommands: /rdk status, /rdk validate, /rdk change, /rdk delivery, /rdk view.');
    console.log('Read your documents in the browser: npx requirements-documentation-kit view');
    console.log('Check IDs, references and tables of contents: npx requirements-documentation-kit check');
    console.log('The kit updates itself once a day when you run an RDK command; to update now: npx requirements-documentation-kit@latest update');
  }
}
