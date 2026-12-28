import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const importer = 'obsidian-publish.mjs';
const cli = 'inkwell.mjs';
const ai = 'ai-preprocess.mjs';
const lint = 'lint-md.mjs';
const isolated = ['--skip-ai', '--skip-webhook'];
const optIn = '\uFEFF---\r\ntitle: Lunar Orchard\r\npublished: true\r\ndraft: false\r\n---\r\n#Moon\r\n';
const legacy = '---\ntitle: Cedar Kite\ndate: 2020-06-03\n---\n#Kite\n';
const confidential = '---\ntitle: CANARY\npublished: false\n---\n#CANARY\n';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(import.meta.dirname, '.inkwell-test-'));
  t.after(() => {
    assert.equal(path.dirname(fs.realpathSync(root)), fs.realpathSync(import.meta.dirname));
    assert.ok(path.basename(root).startsWith('.inkwell-test-'));
    fs.rmSync(root, { recursive: true, force: true });
  });

  function put(name, data) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    return file;
  }

  for (const name of [importer, cli, ai, lint, 'post-source.mjs', 'demos.mjs']) {
    put('scripts/' + name, fs.readFileSync(path.join(import.meta.dirname, name)));
  }
  put('config.yml', 'content:\n  postsDir: configured\nai:\n  enabled: true\nwebhook:\n  enabled: true\n');
  put('configured/other.md', '#ConfiguredOnly');
  put('src/content/posts/other.md', '#DefaultOnly');

  function run(script, args, postsDir, expected = 0) {
    const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, npm_config_offline: 'true' };
    if (postsDir !== undefined) env.INKWELL_POSTS_DIR = postsDir;
    const result = spawnSync(process.execPath, ['scripts/' + script, ...args], {
      cwd: root, env, encoding: 'utf8', timeout: 15000,
    });
    assert.ifError(result.error);
    const output = result.stdout + result.stderr;
    assert.equal(result.status, expected, output);
    assert.doesNotMatch(output, /CANARY/);
    return output;
  }
  const read = name => fs.readFileSync(path.join(root, name), 'utf8');
  const exists = name => fs.existsSync(path.join(root, name));
  return { root, put, read, exists, run };
}

test('Obsidian requires an explicit boolean opt-in, preserves bytes and can run twice', t => {
  const { root, put, read, exists, run } = fixture(t);
  const target = path.join(root, 'selected posts');
  put('notes/series/moon.md', optIn);
  put('notes/CANARY-absent.md', legacy);
  put('notes/CANARY-hidden.md', confidential);
  put('notes/CANARY-draft.md', '---\npublished: true\ndraft: true\n---\n');
  put('notes/CANARY-string.md', '---\npublished: "true"\n---\n');
  put('notes/CANARY-null.md', '---\npublished: null\n---\n');
  put('notes/CANARY-invalid.md', '---\npublished: true\ntitle: [CANARY\n---\n');
  put('notes/CANARY-none.md', '# CANARY');
  put('notes/CANARY-merge.md', '---\n<<: { published: true }\n---\n');
  put('notes/CANARY-draft-string.md', '---\npublished: true\ndraft: "false"\n---\n');
  put('notes/CANARY-private.md', '---\npublished: true\nprivate: true\n---\n');
  put('notes/.obsidian/CANARY.md', optIn);

  assert.match(run(importer, ['notes', '--dry-run'], target), /Would copy: 1/);
  assert.equal(exists('selected posts'), false);
  assert.match(run(importer, ['notes'], target), /Copied: 1/);
  assert.deepEqual(fs.readdirSync(target), ['series']);
  assert.equal(read('selected posts/series/moon.md'), optIn);
  assert.equal(read('notes/series/moon.md'), optIn);
  assert.equal(read('notes/CANARY-absent.md'), legacy);
  assert.equal(read('notes/CANARY-hidden.md'), confidential);
  assert.match(run(importer, ['notes'], target), /Copied: 0, unchanged: 1/);
  assert.match(run(importer, ['notes/CANARY-absent.md'], target), /Copied: 0/);
  assert.equal(exists('configured/series'), false);
});

function demoBlock(src) {
  return '```inkwell-demo\nsrc: ' + JSON.stringify(src) + '\n```\n';
}

test('public HTML attachments precede Markdown, retain bytes and deduplicate repeated imports', t => {
  const { root, put, read, exists, run } = fixture(t);
  const target = path.join(root, 'selected posts');
  const html = Buffer.from('\uFEFF<!doctype html>\r\n<title>Optics</title>\r\n<script>const n = 1;</script>\r\n');
  const note = optIn + demoBlock('./demo/index.html') + demoBlock('./demo/index.html');
  put('notes/series/a.md', note);
  put('notes/series/b.mdx', optIn + demoBlock('./demo/index.html'));
  put('notes/series/demo/index.html', html);
  put('notes/series/demo/unreferenced.html', '<p>Unused</p>');
  put('notes/series/demo/image.png', Buffer.from([0, 1, 2]));
  const relative = path.join('series', 'demo', 'index.html');
  const dry = run(importer, ['notes', '--dry-run'], target);
  assert.match(dry, /Would copy: 3, unchanged: 0/);
  assert.equal(exists('selected posts'), false);
  const output = run(importer, ['notes'], target);
  assert.match(output, /Copied: 3, unchanged: 0/);
  assert.ok(output.indexOf('Copied: ' + relative) < output.indexOf('Copied: ' + path.join('series', 'a.md')));
  assert.ok(output.indexOf('Copied: ' + relative) < output.indexOf('Copied: ' + path.join('series', 'b.mdx')));
  assert.equal(output.split('Copied: ' + relative).length - 1, 1);
  assert.deepEqual(fs.readFileSync(path.join(target, relative)), html);
  assert.equal(read('selected posts/series/a.md'), note);
  assert.equal(exists('selected posts/series/demo/unreferenced.html'), false);
  assert.equal(exists('selected posts/series/demo/image.png'), false);
  assert.match(run(importer, ['notes'], target), /Copied: 0, unchanged: 3/);
  assert.match(run(importer, ['notes/series/a.md'], path.join(root, 'single')), /Copied: 2/);
  assert.deepEqual(fs.readFileSync(path.join(root, 'single/demo/index.html')), html);
});

test('nonpublic notes never parse demo directives or read their HTML attachments', t => {
  const { put, exists, run } = fixture(t);
  for (const [name, header] of [
    ['hidden', 'published: false'], ['private', 'published: true\nprivate: true'],
    ['draft', 'published: true\ndraft: true'], ['absent', 'title: Hidden'],
  ]) {
    put(`notes/${name}.md`, `---\n${header}\n---\n` + demoBlock('./CANARY/index.html'));
  }
  put('notes/invalid.md', confidential + demoBlock('../CANARY.html'));
  put('scripts/no-html-read.mjs', [
    "import fs from 'node:fs';",
    'const read = fs.readFileSync;',
    'fs.readFileSync = (file, ...args) => {',
    "  if (String(file).endsWith('.html')) throw new Error('CANARY attachment was read');",
    '  return read(file, ...args);',
    '};',
    "await import('./obsidian-publish.mjs');",
  ].join('\n'));
  assert.match(run('no-html-read.mjs', ['notes']), /Copied: 0, unchanged: 0/);
  assert.equal(exists('configured/CANARY'), false);
});

test('built-in demos, ordinary code and enclosing directive examples do not opt HTML in', t => {
  const { put, exists, run, read } = fixture(t);
  const note = optIn + demoBlock('inkwell:polarization') +
    '```yaml\nsrc: ./missing.html\n```\n' +
    '````markdown\n' + demoBlock('./missing.html') + '````\n' +
    'Inline `inkwell-demo src: ./missing.html`\n';
  put('notes/example.md', note);
  assert.match(run(importer, ['notes']), /Copied: 1/);
  assert.equal(read('configured/example.md'), note);
  assert.equal(exists('configured/missing.html'), false);
});

test('demo paths reject escapes, ambiguous paths and missing or invalid attachments before any copy', t => {
  const { put, exists, run } = fixture(t);
  put('notes/a.md', optIn);
  put('notes/demo/empty.html', '');
  put('notes/demo/binary.html', Buffer.from([0, 1, 2]));
  put('notes/demo/invalid-utf8.html', Buffer.from([0xc3, 0x28]));
  for (const src of [
    '../outside.html', './demo/../outside.html', '/outside.html', 'C:/outside.html',
    './demo\\index.html', './demo/.hidden.html', './demo/index.html?x=1',
    './demo/%2e%2e/index.html', './demo/index.html:stream', './demo/CON.html',
    './missing.html', './demo/empty.html', './demo/binary.html', './demo/invalid-utf8.html',
  ]) {
    put('notes/z.md', optIn + demoBlock(src));
    for (const args of [['notes', '--dry-run'], ['notes']]) {
      run(importer, args, undefined, 1);
      assert.equal(exists('configured/a.md'), false);
      assert.equal(exists('configured/z.md'), false);
      assert.equal(exists('configured/demo'), false);
    }
  }
});

test('HTML conflicts stop all writes and matching HTML is reused without overwriting', t => {
  const { put, exists, read, run } = fixture(t);
  put('notes/a.md', optIn);
  put('notes/z.md', optIn + demoBlock('./demo/index.html'));
  put('notes/demo/index.html', '<p>Source</p>');
  put('configured/demo/index.html', '<p>Local edit</p>');
  for (const args of [['notes', '--dry-run'], ['notes']]) {
    assert.match(run(importer, args, undefined, 1), /Import conflicts/);
    assert.equal(read('configured/demo/index.html'), '<p>Local edit</p>');
    assert.equal(exists('configured/a.md'), false);
    assert.equal(exists('configured/z.md'), false);
  }
  put('configured/demo/index.html', '<p>Source</p>');
  assert.match(run(importer, ['notes']), /Copied: 2, unchanged: 1/);
  put('notes/demo/index.html', '<p>Updated source</p>');
  run(importer, ['notes'], undefined, 1);
  assert.equal(read('configured/demo/index.html'), '<p>Source</p>');
});

test('source and destination directory links cannot redirect HTML attachment imports', t => {
  const { root, put, exists, run } = fixture(t);
  put('notes/moon.md', optIn + demoBlock('./demo/index.html'));
  put('outside/index.html', '<p>Outside</p>');
  fs.symlinkSync(path.join(root, 'outside'), path.join(root, 'notes/demo'), 'junction');
  run(importer, ['notes'], undefined, 1);
  assert.equal(exists('configured/moon.md'), false);
  fs.unlinkSync(path.join(root, 'notes/demo'));
  put('notes/demo/index.html', '<p>Source</p>');
  fs.symlinkSync(path.join(root, 'outside'), path.join(root, 'configured/demo'), 'junction');
  run(importer, ['notes'], undefined, 1);
  assert.equal(exists('configured/moon.md'), false);
  assert.equal(fs.readFileSync(path.join(root, 'outside/index.html'), 'utf8'), '<p>Outside</p>');
});

test('staged and unstaged HTML deletions remain conflicts', t => {
  const { root, put, exists, run } = fixture(t);
  fs.mkdirSync(path.join(root, '.git'));
  put('notes/moon.md', optIn + demoBlock('./demo/a.html') + demoBlock('./demo/b.html'));
  put('notes/demo/a.html', '<p>A</p>');
  put('notes/demo/b.html', '<p>B</p>');
  put('scripts/html-deletions.mjs', [
    "import child from 'node:child_process';",
    "import { syncBuiltinESMExports } from 'node:module';",
    "child.execFileSync = () => ' D configured/demo/a.html\\0D  configured/demo/b.html\\0';",
    'syncBuiltinESMExports();',
    "await import('./obsidian-publish.mjs');",
  ].join('\n'));
  assert.match(run('html-deletions.mjs', ['notes'], undefined, 1), /Import conflicts/);
  assert.equal(exists('configured/moon.md'), false);
  assert.equal(exists('configured/demo'), false);
});

test('a concurrent HTML creator wins and prevents the dependent Markdown from being copied', t => {
  const { put, exists, read, run } = fixture(t);
  put('notes/moon.md', optIn + demoBlock('./demo/index.html'));
  put('notes/demo/index.html', '<p>Source</p>');
  put('scripts/html-race.mjs', [
    "import fs from 'node:fs';",
    'const link = fs.linkSync;',
    'fs.linkSync = (source, destination) => {',
    "  if (destination.endsWith('.html')) fs.writeFileSync(destination, '<p>Concurrent</p>', { flag: 'wx' });",
    '  return link(source, destination);',
    '};',
    "await import('./obsidian-publish.mjs');",
  ].join('\n'));
  run('html-race.mjs', ['notes'], undefined, 1);
  assert.equal(read('configured/demo/index.html'), '<p>Concurrent</p>');
  assert.equal(exists('configured/moon.md'), false);
});

test('an attachment changed after planning stops before its Markdown is written', t => {
  const { put, exists, run } = fixture(t);
  put('notes/moon.md', optIn + demoBlock('./demo/index.html'));
  put('notes/demo/index.html', '<p>Source</p>');
  put('scripts/html-source-change.mjs', [
    "import fs from 'node:fs';",
    "import { syncBuiltinESMExports } from 'node:module';",
    'const read = fs.readFileSync;',
    'let htmlReads = 0;',
    'fs.readFileSync = (file, ...args) => {',
    "  if (String(file).endsWith('.html') && ++htmlReads === 2) fs.writeFileSync(file, '<p>Changed</p>');",
    '  return read(file, ...args);',
    '};',
    'syncBuiltinESMExports();',
    "await import('./obsidian-publish.mjs');",
  ].join('\n'));
  assert.match(run('html-source-change.mjs', ['notes'], undefined, 1), /Source changed during import/);
  assert.equal(exists('configured/demo/index.html'), false);
  assert.equal(exists('configured/moon.md'), false);
});

test('conflicts stop the whole batch before copying, including in dry run', t => {
  const { put, read, exists, run } = fixture(t);
  put('notes/a.md', optIn);
  put('notes/b.md', optIn);
  put('configured/b.md', 'local edit');
  for (const args of [['--dry-run', 'notes'], ['notes']]) {
    assert.match(run(importer, args, undefined, 1), /conflicts.*\nb.md/);
    assert.equal(read('configured/b.md'), 'local edit');
    assert.equal(exists('configured/a.md'), false);
  }
  run(importer, ['notes/a.md']);
  assert.equal(read('configured/a.md'), optIn);
  run(importer, ['notes'], 'notes/nested', 1);
  assert.equal(exists('notes/nested'), false);
});

test('read-only Git status protects both staged and unstaged deletions', t => {
  const { root, put, run, exists } = fixture(t);
  fs.mkdirSync(path.join(root, '.git'));
  put('notes/a.md', optIn);
  put('notes/b.md', optIn);
  put('scripts/deletions.mjs', [
    "import child from 'node:child_process';",
    "import { syncBuiltinESMExports } from 'node:module';",
    "import assert from 'node:assert/strict';",
    "child.execFileSync = (file, args) => {",
    "  assert.equal(file, 'git');",
    "  assert.ok(args.includes('status') && args.includes('--no-optional-locks'));",
    "  return ' D configured/a.md\\0D  configured/b.md\\0';",
    "};",
    "syncBuiltinESMExports();",
    "await import('./obsidian-publish.mjs');",
  ].join('\n'));
  const result = run('deletions.mjs', ['notes'], undefined, 1);
  assert.match(result, /conflicts.*\na.md\nb.md/);
  assert.equal(exists('configured/a.md'), false);
  assert.equal(exists('configured/b.md'), false);
});

test('a raw Obsidian folder cannot use legacy site defaults through an override', t => {
  const { put, run, read } = fixture(t);
  put('notes/.obsidian/marker', '');
  put('notes/sub/CANARY.md', legacy);
  run(ai, ['--dry-run'], 'notes/sub', 1);
  run(cli, ['generate', '--fix', ...isolated], 'notes', 1);
  assert.equal(read('notes/sub/CANARY.md'), legacy);
});

test('an embedded vault is rejected before building or collecting notes as legacy posts', t => {
  const { put, run, read } = fixture(t);
  put('mixed/library/.obsidian/marker', '');
  put('mixed/library/CANARY.md', legacy);
  assert.match(run(ai, ['--dry-run'], 'mixed', 1), /obsidian-publish/);
  const output = run(cli, ['generate', '--fix', ...isolated], 'mixed', 1);
  assert.doesNotMatch(output, /Building site|Running AI|Triggering webhooks/);
  assert.equal(read('mixed/library/CANARY.md'), legacy);
});

test('directory links cannot redirect an import', t => {
  const { root, put, exists, run } = fixture(t);
  put('notes/series/moon.md', optIn);
  fs.mkdirSync(path.join(root, 'outside'));
  fs.symlinkSync(path.join(root, 'outside'), path.join(root, 'configured/series'), 'junction');
  run(importer, ['notes'], undefined, 1);
  assert.equal(exists('outside/moon.md'), false);
});

test('site inputs retain unmarked legacy posts and exclude drafts and nonpublic files', t => {
  const { put, read, run } = fixture(t);
  put('site/kite.md', legacy);
  put('site/moon.mdx', optIn);
  put('site/CANARY.md', confidential);
  put('site/draft.md', '---\ntitle: CANARY\ndraft: true\n---\n#CANARY');
  put('site/malformed.md', '---\ntitle: [CANARY\npublished: false\n---\n#CANARY');
  put('site/ambiguous.md', '---\ntitle: CANARY\npublished: "false"\n---\n#CANARY');
  put('site/private.md', '---\ntitle: CANARY\nprivate: true\n---\n#CANARY');
  const scan = run(ai, ['--force', '--dry-run'], 'site');
  assert.match(scan, /Cedar Kite/);
  assert.match(scan, /Lunar Orchard/);
  assert.match(run(cli, ['ai', '--dry-run'], 'site'), /2 eligible/);
  assert.match(run(cli, ['export'], 'site'), /"total": 1/);
  assert.match(run(cli, ['status'], 'site'), /1 files/);
  run(lint, ['--fix'], 'site');
  assert.equal(read('site/CANARY.md'), confidential);
  assert.equal(read('site/kite.md'), legacy.replace('#Kite', '# Kite'));
  assert.equal(read('configured/other.md'), '#ConfiguredOnly');
});

test('a second Astro build removes the last withdrawn article from the cached collection', t => {
  const { root, put, read } = fixture(t);
  const config = path.resolve(import.meta.dirname, '../src/content.config.ts');
  const astro = path.resolve(import.meta.dirname, '../node_modules/astro/bin/astro.mjs');
  put('src/content.config.ts', fs.readFileSync(config));
  put('src/content/pages/about.md', '---\ntitle: About\n---\n');
  put('src/pages/posts.json.ts', [
    "import { getCollection } from 'astro:content';",
    'export async function GET() {',
    "  const posts = await getCollection('posts');",
    '  return Response.json(posts.map(post => post.id));',
    '}',
  ].join('\n'));

  function build() {
    const result = spawnSync(process.execPath, [astro, 'build'], {
      cwd: root,
      env: { ...process.env, INKWELL_POSTS_DIR: path.join(root, 'site'), ASTRO_TELEMETRY_DISABLED: '1' },
      encoding: 'utf8',
      timeout: 60000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return JSON.parse(read('dist/posts.json'));
  }

  put('site/kite.md', legacy);
  assert.deepEqual(build(), ['kite']);
  put('site/kite.md', legacy.replace('title:', 'private: true\ntitle:'));
  assert.deepEqual(build(), []);
});

test('generate and build pass the same absolute override to lint and local tool stand-ins', t => {
  const { root, put, read, run } = fixture(t);
  put('selected posts/kite.md', legacy);
  put('selected posts/CANARY.md', confidential);
  for (const name of ['astro', 'pagefind']) {
    put('node_modules/' + name + '/package.json', JSON.stringify({ bin: { [name]: 'stand-in.mjs' } }));
    put('node_modules/' + name + '/stand-in.mjs',
      "console.log('" + name + "-stub', process.argv.slice(2).join(' '), process.env.INKWELL_POSTS_DIR);");
  }
  for (const command of ['generate', 'build']) {
    const output = run(cli, [command, '--fix', ...isolated], 'selected posts');
    const expected = path.join(root, 'selected posts');
    assert.ok(output.includes('astro-stub build ' + expected), output);
    assert.ok(output.includes('pagefind-stub --site dist ' + expected), output);
    assert.doesNotMatch(output, /ai-preprocess|webhook-trigger|Running AI|Triggering webhooks/);
  }
  assert.equal(read('selected posts/kite.md'), legacy.replace('#Kite', '# Kite'));
  assert.equal(read('selected posts/CANARY.md'), confidential);
  assert.equal(read('configured/other.md'), '#ConfiguredOnly');
  assert.equal(read('src/content/posts/other.md'), '#DefaultOnly');
});

test('invalid configuration and invalid overrides fail before falling back or modifying input', t => {
  const { put, read, run } = fixture(t);
  for (const dir of [' ', 'missing', 'configured/other.md']) {
    const result = run(cli, ['generate', '--fix', ...isolated], dir, 1);
    assert.doesNotMatch(result, /Running Markdown|Building site/);
  }
  run(ai, ['--dry-run'], 'missing', 1);
  put('config.yml', 'content:\n  postsDir: null\n');
  run(lint, ['--fix'], undefined, 1);
  put('config.yml', 'content: [CANARY');
  run(cli, ['generate', ...isolated], undefined, 1);
  run(lint, ['--fix'], undefined, 1);
  assert.equal(read('src/content/posts/other.md'), '#DefaultOnly');
  assert.equal(read('configured/other.md'), '#ConfiguredOnly');
  put('config.yml', '{}');
  run(lint, ['--fix']);
  assert.equal(read('src/content/posts/other.md'), '# DefaultOnly');
});
