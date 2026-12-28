import { isUtf8 } from 'node:buffer';
import { lstatSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import yaml from 'js-yaml';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { visit } from 'unist-util-visit';

export const polarization = 'inkwell:polarization';

// Portable, note-relative paths only. In particular, a Windows junction or an
// alternate data stream must not grant access to a file outside this note.
function localSegments(src) {
  const parts = src.split('/');
  if (parts.shift() !== '.' || !/\.html$/i.test(src) || parts.some(part =>
    !part || part.startsWith('.') || part.trim() !== part || part.endsWith('.') ||
    /[\\:%?#<>"|\x00-\x1f*]/.test(part) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part))) {
    throw new Error('inkwell-demo requires a relative HTML path, e.g. ./experiment/index.html.');
  }
  return parts;
}

export function demoFence(value) {
  let data;
  try {
    data = yaml.load(value, { schema: yaml.FAILSAFE_SCHEMA });
  } catch {
    throw new Error('Invalid YAML in an inkwell-demo block.');
  }
  if (typeof data?.src !== 'string' || !data.src.trim()) {
    throw new Error('Missing src in an inkwell-demo block.');
  }
  const src = data.src.trim();
  if (src !== polarization) localSegments(src);
  const title = typeof data.title === 'string' && data.title.trim() || '交互演示';
  const alt = typeof data.alt === 'string' && data.alt.trim() || '';
  return { src, title, alt };
}

// A longer, enclosing Markdown example must never opt an attachment in.
export function localDemos(body) {
  const paths = new Set();
  if (!body?.includes('inkwell-demo')) return paths;
  visit(fromMarkdown(body), 'code', node => {
    if (node.lang !== 'inkwell-demo') return;
    const { src } = demoFence(node.value);
    if (src !== polarization) paths.add(src);
  });
  return paths;
}

export function readDemoFile(notePath, src) {
  let file = dirname(notePath);
  const parts = localSegments(src);
  for (const segment of parts) {
    file = join(file, segment);
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat || stat.isSymbolicLink() || !(stat.isDirectory() || stat.isFile())) {
      throw new Error('Missing or unsafe HTML attachment in an inkwell-demo block.');
    }
  }
  if (!lstatSync(file).isFile()) throw new Error('Expected an HTML file in an inkwell-demo block.');
  const bytes = readFileSync(file);
  if (!bytes.length || bytes.includes(0) || !isUtf8(bytes)) {
    throw new Error('Expected a UTF-8 HTML document for inkwell-demo.');
  }
  return { file, bytes };
}

// RSS consumers get the same explanation as a reader without scripting.
export function demoText(body) {
  if (!body?.includes('inkwell-demo')) return body;
  let result = '';
  let cursor = 0;
  visit(fromMarkdown(body), 'code', node => {
    if (node.lang !== 'inkwell-demo') return;
    const { title, alt } = demoFence(node.value);
    result += body.slice(cursor, node.position.start.offset) + [title, alt].filter(Boolean).join(' — ');
    cursor = node.position.end.offset;
  });
  return result + body.slice(cursor);
}
