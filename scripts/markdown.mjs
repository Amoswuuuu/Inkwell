import { h } from 'hastscript';
import { findAndReplace } from 'mdast-util-find-and-replace';
import { visit } from 'unist-util-visit';
import { demoFence } from './demos.mjs';

const text = (value) => ({ type: 'text', value });

function callout(quote) {
  const paragraph = quote.children[0];
  if (paragraph?.type !== 'paragraph') return;
  const first = paragraph.children[0];
  if (first?.type !== 'text') return;
  const match = /^\[!([a-z][\w-]*)\]([+-])?[ \t]*/i.exec(first.value);
  if (!match) return;

  const kind = match[1].toLowerCase();
  const fold = match[2];
  first.value = first.value.slice(match[0].length);
  // A soft break can be inside the first text node or after a formatted title.
  const title = [];
  while (paragraph.children.length) {
    const child = paragraph.children.shift();
    if (child.type === 'break') break;
    if (child.type === 'text' && child.value.includes('\n')) {
      const end = child.value.indexOf('\n');
      if (end > 0) title.push(text(child.value.slice(0, end)));
      const rest = child.value.slice(end + 1);
      if (rest) paragraph.children.unshift(text(rest));
      break;
    }
    if (child.type !== 'text' || child.value) title.push(child);
  }
  if (!paragraph.children.length) quote.children.shift();
  if (!title.length) title.push(text(kind.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase())));

  quote.data = {
    ...quote.data,
    hName: fold ? 'details' : 'aside',
    hProperties: {
      className: ['callout', 'callout-' + kind],
      dataCallout: kind,
      open: fold === '+',
    },
  };
  quote.children.unshift({
    type: 'paragraph',
    data: { hName: fold ? 'summary' : 'div', hProperties: { className: ['callout-title'] } },
    children: title,
  });
}

// Both fences can belong to one paragraph, or surround multiple Markdown blocks.
function foldBlocks(parent) {
  const blocks = parent.children;
  const starts = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.type !== 'paragraph') continue;
    const first = block.children[0];
    const last = block.children.at(-1);
    const open = first?.type === 'text' && /^(:{3,})[ \t]*details(?:[ \t]+([^\n]*))?(?:\n|$)/i.exec(first.value);
    if (open) starts.push({ index: i, first, open });
    const close = last?.type === 'text' && /(?:^|\n)(:{3,})[ \t]*$/.exec(last.value);
    if (!close || !starts.length || close[1].length < starts.at(-1).open[1].length) continue;

    const start = starts.pop();
    last.value = last.value.slice(0, close.index);
    start.first.value = start.first.value.slice(start.open[0].length);
    const body = blocks.splice(start.index, i - start.index + 1);
    const content = body.filter(node => node.type !== 'paragraph'
      || node.children.some(child => child.type !== 'text' || child.value.trim()));
    const title = start.open[2]?.trim() || '展开查看';
    blocks.splice(start.index, 0, {
      type: 'fold',
      data: { hName: 'details', hProperties: { className: ['fold'] } },
      children: [
        { type: 'paragraph', data: { hName: 'summary' }, children: [text(title)] },
        { type: 'foldBody', data: { hName: 'div', hProperties: { className: ['fold-body'] } }, children: content },
      ],
    });
    i = start.index;
  }
}

function wikiLink(_match, destination, alias) {
  const target = destination.trim();
  if (!target) return false;
  // Only the final, published pages know which cross-post targets really exist.
  return {
    type: 'wikiLink',
    data: { hName: 'span', hProperties: { className: ['wikilink', 'wikilink-missing'], dataWiki: target } },
    children: [text(alias?.trim() || target)],
  };
}

// CommonMark can pair the closing ** of a quoted phrase with the next opening **.
// Only repair plain runs where every delimiter has a pair. Leave rich inline nodes intact.
function repairQuotedBold(node, source) {
  if (!node.children.some(child => child.type === 'text' && child.value.includes('**'))) return;
  const start = node.children[0].position?.start.offset;
  const end = node.children.at(-1).position?.end.offset;
  if (start == null || end == null) return;
  const raw = source.slice(start, end);
  if (!/[\p{Script=Han}]\*\*[“‘「『《【（]|[”’」』》】）]\*\*[\p{Script=Han}]/u.test(raw)) return;
  if (/[\\\n&]/.test(raw) || raw.includes('__')) return;
  const plain = child => child.type === 'text' || (child.type === 'strong' && child.children.every(plain));
  if (!node.children.every(plain)) return;

  const pairs = [...raw.matchAll(/(?<!\*)\*\*(?!\s)([^*]+?)(?<!\s)\*\*(?!\*)/g)];
  if (pairs.length * 2 !== raw.split('**').length - 1) return;
  const children = [];
  let cursor = 0;
  for (const pair of pairs) {
    if (pair.index > cursor) children.push(text(raw.slice(cursor, pair.index)));
    children.push({ type: 'strong', children: [text(pair[1])] });
    cursor = pair.index + pair[0].length;
  }
  if (cursor < raw.length) children.push(text(raw.slice(cursor)));
  node.children = children;
}

function trimAutolink(link, index, parent) {
  const label = link.children[0];
  if (link.children.length !== 1 || label.type !== 'text' || label.value !== link.url) return;
  if (!/^https?:\/\//i.test(link.url)) return;
  const boundary = link.url.search(/[，。；：？！、“”‘’《》「」【】（）]/);
  if (boundary < 0) return;
  const tail = link.url.slice(boundary);
  label.value = link.url = link.url.slice(0, boundary);
  parent.children.splice(index + 1, 0, text(tail));
}

export function remarkInkwell() {
  return (tree, file) => {
    const source = file.toString();
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang !== 'inkwell-demo') return;
      const { src, title, alt } = demoFence(node.value);
      parent.children[index] = {
        type: 'interactiveDemo',
        data: {
          hName: 'figure',
          hProperties: { className: ['inkwell-demo'], dataInkwellDemo: src, dataDemoTitle: title },
        },
        children: [{
          type: 'demoCaption',
          data: { hName: 'figcaption' },
          children: [text([title, alt].filter(Boolean).join(' · '))],
        }],
      };
    });
    visit(tree, ['paragraph', 'heading', 'tableCell'], node => repairQuotedBold(node, source));
    visit(tree, ['root', 'blockquote', 'listItem'], foldBlocks);
    visit(tree, 'blockquote', callout);
    visit(tree, 'link', (link, index, parent) => {
      // Explicit Markdown links can legitimately contain Chinese punctuation.
      const start = link.position?.start.offset;
      if (start != null && /^https?:/i.test(source.slice(start, start + 6))) {
        trimAutolink(link, index, parent);
      }
    });
    findAndReplace(tree, [
      [/(?<!!)\[\[([^\[\]|\n]+)(?:\|([^\[\]\n]*))?\]\]/g, wikiLink],
      [/(?<!=)==(?=[^\s=])((?:(?!==)[^\n])+?)(?<![\s=])==(?!=)/g, (_match, value) => ({
        type: 'mark',
        data: { hName: 'mark' },
        children: [text(value)],
      })],
    ], { ignore: ['link', 'linkReference', 'wikiLink', 'code', 'inlineCode', 'math', 'inlineMath'] });
  };
}

function plainText(node) {
  if (node.type === 'text') return node.value;
  return node.children?.map(plainText).join('') ?? '';
}

function codeBlock(figure, index, parent, diagrams, options) {
  const pre = figure.children.find(child => child.tagName === 'pre');
  if (!pre) return;
  const language = pre.properties['data-language'] || pre.properties.dataLanguage || 'text';
  const code = pre.children.find(child => child.tagName === 'code');
  if (code && options.showLineNumbers && plainText(code).includes('\n')) {
    code.properties.dataLineNumbers = '';
  }
  if (code && options.highlight === false) {
    visit(code, 'element', token => { delete token.properties.style; });
  }
  const label = ['text', 'txt', 'plaintext'].includes(language) ? '纯文本' : language;
  const toolbar = h('div.code-toolbar', { hidden: true, dataPagefindIgnore: '' }, [
    h('span', label),
    h('button.wrap-code', { type: 'button', ariaPressed: 'false' }, '自动换行'),
    h('button.copy-code', { type: 'button', ariaLive: 'polite' }, '复制代码'),
  ]);
  figure.properties.className ??= [];
  figure.properties.className.push('code-block');
  figure.properties.dataLanguage = language;
  figure.children.splice(figure.children.indexOf(pre), 0, toolbar);
  if (language.toLowerCase() === 'mermaid') {
    const diagram = h('figure.md-diagram', { dataDiagram: '' }, [figure]);
    parent.children[index] = diagram;
    diagrams.push({ diagram, figure, source: plainText(pre) });
  }
}

function taskLabel(item) {
  const line = item.children.find(child => child.tagName === 'p') ?? item;
  const input = line.children.find(child => child.tagName === 'input' && child.properties.type === 'checkbox');
  if (!input) return;
  const end = line.children.findIndex(child => ['ol', 'ul'].includes(child.tagName));
  const content = line.children.splice(0, end < 0 ? line.children.length : end);
  input.properties.disabled = false;
  line.children.unshift(h('label', content));
}

async function renderDiagrams(diagrams, file) {
  if (!diagrams.length) return;
  // Mermaid 13 renders in Node. An image isolates the SVG from the page's DOM.
  const { render } = await import('mermaid');
  for (const { diagram, figure, source } of diagrams) {
    try {
      const { svg } = await render('diagram', source);
      const src = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
      diagram.children = [
        h('img', { src, alt: 'Mermaid 图表', loading: 'lazy', decoding: 'async' }),
        h('details.diagram-source', [
          h('summary', { dataDiagramToggle: '', dataPagefindIgnore: '' }, '查看图表源码'),
          figure,
        ]),
      ];
    } catch {
      file.message('Mermaid diagram could not be rendered. Keeping its source.', figure);
      diagram.children.unshift(h('p.diagram-error', { dataPagefindIgnore: '' }, '图表无法显示，以下为源码。'));
    }
  }
}

export function rehypeInkwell(options = {}) {
  return async (tree, file) => {
    const diagrams = [];
    visit(tree, 'element', (node, index, parent) => {
      const props = node.properties;
      if (node.tagName === 'figure' && 'data-rehype-pretty-code-figure' in props) {
        codeBlock(node, index, parent, diagrams, options);
      } else if (node.tagName === 'table' && !parent.properties?.className?.includes('table-container')) {
        const caption = node.children.find(child => child.tagName === 'caption');
        parent.children[index] = h('div.table-container', {
          tabIndex: 0, role: 'region', ariaLabel: caption ? plainText(caption) : '数据表格',
        }, [node]);
      } else if (node.tagName === 'li' && props.className?.includes('task-list-item')) {
        taskLabel(node);
      } else if (node.tagName === 'a' && /^https?:\/\//i.test(props.href)) {
        props.target ??= '_blank';
        props.rel ??= ['noopener', 'noreferrer'];
      }
    });
    await renderDiagrams(diagrams, file);
  };
}
