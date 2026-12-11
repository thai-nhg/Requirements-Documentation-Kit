// Local reader for RDK documents: `npx requirements-documentation-kit view [folder] [--no-open] [--port N]`.
// Node standard library only; binds to 127.0.0.1 so nothing is exposed to the network.

const fs = require('fs');
const path = require('path');
const http = require('http');
const { exec } = require('child_process');

const VIEWER_DIR = path.join(__dirname, 'viewer');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };

// A project is a folder holding 00-Project-State.md (Agent/01-Core/09 §7.3), plus legacy Project/*.
function findProjects(root) {
  const found = [];
  for (const parent of ['ProjectDocuments', 'Project']) {
    const dir = path.join(root, parent);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.existsSync(path.join(full, '00-Project-State.md'))) found.push({ name, dir: full });
    }
  }
  if (!found.length && fs.existsSync(path.join(root, '00-Project-State.md'))) {
    found.push({ name: path.basename(root), dir: root });
  }
  return found;
}

function listMarkdown(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listMarkdown(full, base));
    else if (entry.name.toLowerCase().endsWith('.md')) {
      const stat = fs.statSync(full);
      out.push({ path: path.relative(base, full).split(path.sep).join('/'), mtime: stat.mtimeMs, size: stat.size });
    }
  }
  return out;
}

// Trust boundary: only .md files inside the project folder are readable.
function resolveInside(projectDir, rel) {
  if (typeof rel !== 'string' || !rel || path.isAbsolute(rel) || !rel.toLowerCase().endsWith('.md')) return null;
  const base = path.resolve(projectDir);
  const full = path.resolve(base, rel);
  return full.startsWith(base + path.sep) ? full : null;
}

function send(res, status, body, type = 'text/plain') {
  res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}

function createServer(projects) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/projects') {
      return send(res, 200, JSON.stringify(projects.map(p => ({ name: p.name, files: listMarkdown(p.dir) }))), 'application/json');
    }
    if (url.pathname === '/api/file') {
      const project = projects.find(p => p.name === url.searchParams.get('project'));
      const full = project && resolveInside(project.dir, url.searchParams.get('path'));
      if (!full || !fs.existsSync(full)) return send(res, 404, 'Not found');
      return send(res, 200, fs.readFileSync(full, 'utf8'), 'text/markdown');
    }
    if (url.pathname === '/ids.js') return send(res, 200, fs.readFileSync(path.join(__dirname, 'ids.js')), TYPES['.js']);
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const full = path.resolve(VIEWER_DIR, rel);
    if (!full.startsWith(VIEWER_DIR + path.sep) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      return send(res, 404, 'Not found');
    }
    send(res, 200, fs.readFileSync(full), TYPES[path.extname(full)] || 'application/octet-stream');
  });
}

function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

function main(argv) {
  const args = argv.filter(a => !a.startsWith('--'));
  const portFlag = argv.indexOf('--port');
  let port = portFlag >= 0 ? Number(argv[portFlag + 1]) : 1212;
  if (portFlag >= 0) args.splice(args.indexOf(argv[portFlag + 1]), 1);
  const root = path.resolve(args[0] || process.cwd());
  const projects = findProjects(root);
  if (!projects.length) {
    console.error(`No RDK project found in ${root}.`);
    console.error('Looked for ProjectDocuments/<ProjectName>/00-Project-State.md. Run this from your project folder, or pass the documents folder: npx requirements-documentation-kit view <folder>');
    process.exit(1);
  }
  const firstPort = port;
  const server = createServer(projects);
  server.on('error', err => {
    if (err.code === 'EADDRINUSE' && port < firstPort + 20) return server.listen(++port, '127.0.0.1');
    console.error(err.message);
    process.exit(1);
  });
  server.on('listening', () => {
    const url = `http://localhost:${port}/`;
    console.log(`Reading ${projects.map(p => p.name).join(', ')} at ${url}  (Ctrl+C to stop)`);
    if (!argv.includes('--no-open')) openBrowser(url);
  });
  server.listen(port, '127.0.0.1');
}

module.exports = { findProjects, listMarkdown, resolveInside, createServer };
if (require.main === module || process.argv[2] === 'view') main(process.argv.slice(require.main === module ? 2 : 3));
