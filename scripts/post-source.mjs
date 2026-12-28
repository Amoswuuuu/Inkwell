import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

export const ROOT = path.resolve(fileURLToPath(new URL('../', import.meta.url)));

function isMapping(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date);
}

export function readSiteConfig() {
  let config;
  try {
    config = yaml.load(fs.readFileSync(path.join(ROOT, 'config.yml'), 'utf8'));
  } catch {
    // YAML exceptions can contain excerpts of credentials.
    throw new Error('Cannot read or parse config.yml.');
  }
  if (!isMapping(config) || (config.content !== undefined && !isMapping(config.content))) {
    throw new Error('Invalid config.yml or content section.');
  }
  return config;
}

// A vault may contain unmarked notes. Never apply legacy site defaults to it.
function assertSiteFolder(folder) {
  if (fs.existsSync(path.join(folder, '.obsidian'))) {
    throw new Error('Import public notes with obsidian-publish.mjs into a separate posts directory.');
  }
}

export function resolvePostsDir(config, { allowMissing = false } = {}) {
  const configured = config.content?.postsDir;
  const value = process.env.INKWELL_POSTS_DIR ??
    (configured === undefined ? './src/content/posts' : configured);
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('INKWELL_POSTS_DIR or content.postsDir must be a non-empty path.');
  }
  const directory = path.resolve(ROOT, value.trim());
  const entry = fs.lstatSync(directory, { throwIfNoEntry: false });
  if ((!entry && !allowMissing) || (entry && !entry.isDirectory())) {
    throw new Error('Expected an existing posts directory: ' + directory);
  }
  for (let folder = directory; ; folder = path.dirname(folder)) {
    assertSiteFolder(folder);
    if (folder === ROOT || path.dirname(folder) === folder) break;
  }
  return directory;
}

export function* markdownFiles(directory, { mdx = true, obsidian = false } = {}) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!obsidian) assertSiteFolder(file);
      yield* markdownFiles(file, { mdx, obsidian });
    } else if (entry.isFile() && (mdx ? /\.mdx?$/i : /\.md$/i).test(entry.name)) {
      yield file;
    }
  }
}

// Obsidian notes require an explicit opt-in. Only existing site posts may omit published.
export function publicPost(text, { obsidian = false } = {}) {
  const header = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)(?<=\n)---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!header) {
    if (obsidian || /^\uFEFF?---/.test(text)) return null;
    return { attributes: {}, body: text, hasHeader: false };
  }

  let attributes;
  try {
    // A YAML merge must not supply an implicit opt-in or hide a conflicting draft flag.
    attributes = yaml.load(header[1], { schema: obsidian ? yaml.CORE_SCHEMA : yaml.DEFAULT_SCHEMA });
  } catch {
    // Never include a potentially private YAML snippet in a diagnostic.
    return null;
  }
  if (!isMapping(attributes) || Object.hasOwn(attributes, '<<')) return null;
  const { published, draft, private: isPrivate } = attributes;
  if (published !== true && (obsidian || published !== undefined)) return null;
  if (draft !== undefined && draft !== false) return null;
  if (isPrivate !== undefined && isPrivate !== false) return null;
  return { attributes, body: text.slice(header[0].length), hasHeader: true };
}
