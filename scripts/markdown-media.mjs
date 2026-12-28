import { readFileSync } from 'node:fs';
import { h } from 'hastscript';
import { visit } from 'unist-util-visit';

export const mediaFile = new URL('../media.json', import.meta.url);

export function loadMedia() {
  try {
    const entries = JSON.parse(readFileSync(mediaFile, 'utf8').replace(/^\uFEFF/, ''));
    if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
      throw new TypeError('media.json must map image URLs to image metadata.');
    }
    return entries;
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

function localPath(value) {
  return typeof value === 'string' && /^\/(?!\/)[^\s,\\]+$/.test(value);
}

function lookup(media, src) {
  if (Object.hasOwn(media, src)) return media[src];
  // Markdown percent-encodes URL paths, whereas the source map can use Unicode.
  try {
    const decoded = decodeURI(src);
    if (Object.hasOwn(media, decoded)) return media[decoded];
  } catch {
    // A literal percent sign in a source URL must not abort rendering.
  }
}

function applySizes(props, image) {
  const width = Number(image.width);
  const height = Number(image.height);
  if (Number.isSafeInteger(width) && width > 0 && Number.isSafeInteger(height) && height > 0) {
    props.width = width;
    props.height = height;
  }

  const variants = Object.entries(image.sizes ?? {})
    .map(([size, path]) => [Number(size), path])
    .filter(([size, path]) => Number.isSafeInteger(size) && size > 0 && localPath(path)
      && (!props.width || size < props.width))
    .sort(([left], [right]) => left - right);

  props.dataFull = image.src;
  props.src = variants.find(([size]) => size >= 720)?.[1] ?? image.src;
  delete props.srcSet;
  delete props.srcset;
  if (variants.length) {
    if (props.width) variants.push([props.width, image.src]);
    props.srcSet = variants.map(([size, path]) => path + ' ' + size + 'w').join(', ');
    props.sizes = '(max-width: 840px) 94vw, 760px';
  }
}

export function rehypeMedia({ media = {} } = {}) {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'img' || typeof node.properties.src !== 'string') return;
      const props = node.properties;
      props.loading ??= 'lazy';
      props.decoding ??= 'async';
      const image = lookup(media, props.src);
      if (image?.missing) {
        const label = props.alt ? '图片已失效：' + props.alt : '图片已失效';
        parent.children[index] = h('span.image-missing', { role: 'img', ariaLabel: label }, label);
      } else if (localPath(image?.src)) {
        applySizes(props, image);
      }
    });
  };
}
