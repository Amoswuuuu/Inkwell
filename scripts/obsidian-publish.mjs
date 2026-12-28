#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';
import { markdownFiles, publicPost, readSiteConfig, resolvePostsDir } from './post-source.mjs';

function contains(directory, file) {
  const relative = path.relative(directory, file);
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

function pathKey(file) {
  return process.platform === 'win32' ? file.toLowerCase() : file;
}

// A missing destination may be an intentional local deletion, including a staged one.
function deletedPaths(directory) {
  let repo = directory;
  while (!fs.existsSync(path.join(repo, '.git'))) {
    const parent = path.dirname(repo);
    if (parent === repo) return new Set();
    repo = parent;
  }
  const status = execFileSync('git', [
    '--no-optional-locks', '--literal-pathspecs', 'status',
    '--porcelain=v1', '-z', '--no-renames', '--untracked-files=no',
    '--ignore-submodules=all', '--', path.relative(repo, directory) || '.',
  ], { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return new Set(status.split('\0')
    .filter(line => line.slice(0, 2).includes('D'))
    .map(line => pathKey(path.resolve(repo, line.slice(3)))));
}

function checkDestination(root, relative, bytes, deleted) {
  const target = path.join(root, relative);
  let destination = root;
  for (const segment of relative.split(path.sep)) {
    destination = path.join(destination, segment);
    const stat = fs.lstatSync(destination, { throwIfNoEntry: false });
    if (!stat) continue;
    if (stat.isSymbolicLink()) return 'conflict';
    if (destination === target) {
      if (stat.isFile() && bytes.equals(fs.readFileSync(destination))) return 'unchanged';
      return 'conflict';
    }
    if (!stat.isDirectory()) return 'conflict';
  }
  return deleted.has(pathKey(target)) ? 'conflict' : 'create';
}

function createPost(destination, bytes) {
  const folder = path.dirname(destination);
  fs.mkdirSync(folder, { recursive: true });
  // Link the verified snapshot only after the write is complete. A concurrent creator wins.
  const temporary = path.join(folder, '.inkwell-' + randomUUID() + '.tmp');
  const fd = fs.openSync(temporary, 'wx');
  try {
    fs.writeFileSync(fd, bytes);
    fs.linkSync(temporary, destination);
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(temporary);
  }
}

function importNotes() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { 'dry-run': { type: 'boolean' } },
  });
  if (positionals.length !== 1 || !positionals[0].trim()) {
    throw new Error('Usage: node scripts/obsidian-publish.mjs <file-or-directory> [--dry-run]');
  }

  const source = path.resolve(positionals[0]);
  const stat = fs.lstatSync(source, { throwIfNoEntry: false });
  if (!stat || !(stat.isDirectory() || (stat.isFile() && /\.mdx?$/i.test(source)))) {
    throw new Error('Expected an existing Markdown file or notes directory.');
  }
  const posts = resolvePostsDir(readSiteConfig(), { allowMissing: true });
  if (stat.isDirectory() && (contains(source, posts) || contains(posts, source))) {
    throw new Error('The notes and posts directories must be separate.');
  }

  let base = stat.isDirectory() ? source : path.dirname(source);
  if (stat.isFile() && contains(posts, source)) base = posts;
  const files = stat.isDirectory() ? markdownFiles(source, { obsidian: true }) : [source];
  const planned = [];
  const conflicts = [];
  let deleted;
  let unchanged = 0;
  for (const file of files) {
    const bytes = fs.readFileSync(file);
    if (!publicPost(bytes.toString('utf8'), { obsidian: true })) continue;

    const relative = path.relative(base, file);
    deleted ??= deletedPaths(posts);
    const action = checkDestination(posts, relative, bytes, deleted);
    if (action === 'conflict') conflicts.push(relative);
    if (action === 'unchanged') unchanged++;
    if (action === 'create') planned.push({ file, relative, bytes });
  }

  if (conflicts.length) {
    throw new Error('Import conflicts. Resolve existing files or local deletions first:\n' + conflicts.sort().join('\n'));
  }
  for (const { file, relative, bytes } of planned) {
    if (values['dry-run']) {
      console.log('Would copy: ' + relative);
      continue;
    }
    if (!bytes.equals(fs.readFileSync(file))) throw new Error('Source changed during import. Run again.');
    createPost(path.join(posts, relative), bytes);
    console.log('Copied: ' + relative);
  }
  console.log((values['dry-run'] ? 'Would copy: ' : 'Copied: ') + planned.length + ', unchanged: ' + unchanged);
}

try {
  importNotes();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
