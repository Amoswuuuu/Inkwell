#!/usr/bin/env node
/**
 * inkwell CLI — Hexo-style commands for the Inkwell blog theme
 *
 * Usage (after npm link or via package.json scripts):
 *   inkwell generate   Build site + run Pagefind indexing
 *   inkwell build      Alias for generate
 *   inkwell server     Start dev server (hot-reload, no search)
 *   inkwell preview    Serve the built dist/ with a static HTTP server (search works)
 *   inkwell clean      Remove dist/ and .astro/ cache
 *   inkwell deploy     generate + deploy to GitHub Pages via gh-pages
 *   inkwell ai         Run AI abstract pre-processing script
 */

import { execFileSync, spawn } from 'child_process';
import { existsSync, readFileSync, rmSync } from 'fs';
import { resolve, join, relative, sep, parse } from 'path';
import { parseArgs } from 'node:util';
import { ROOT, markdownFiles, publicPost, readSiteConfig, resolvePostsDir } from './post-source.mjs';

const cmd = process.argv[2];

// Use only installed CLIs. This also avoids .cmd shims on Windows.
function runBuildTool(name, args, env) {
  const folder = join(ROOT, 'node_modules', name);
  const { bin } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
  const entry = typeof bin === 'string' ? bin : bin?.[name];
  if (!entry) throw new Error('Missing local executable for ' + name);
  run(NODE, [join(folder, entry), ...args], { env });
}

const COLORS = {
  reset: '\x1b[0m',
  cyan:  '\x1b[36m',
  green: '\x1b[32m',
  yellow:'\x1b[33m',
  red:   '\x1b[31m',
  bold:  '\x1b[1m',
};

function log(msg, color = COLORS.cyan) {
  console.log(`${color}${COLORS.bold}[inkwell]${COLORS.reset} ${msg}`);
}

// Always use the same Node binary that launched this script (ensures Node 24 is used)
const NODE = process.execPath;

function run(file, args, opts = {}) {
  // Safe command execution using array args (no shell injection)
  log(`$ ${file}${args ? ' ' + args.join(' ') : ''}`, COLORS.yellow);
  execFileSync(file, args, { cwd: ROOT, stdio: 'inherit', ...opts });
}

function spawnInteractive(command, args, opts = {}) {
  // If command is "node", use the explicit binary
  const bin = command === 'node' ? NODE : command;
  // On Windows, .cmd shims (npx, serve, etc.) require shell:true to be found
  const useShell = process.platform === 'win32' && bin !== NODE;
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd: ROOT, stdio: 'inherit', shell: useShell, ...opts });
    child.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`Process exited with code ${code}`));
    });
  });
}

const COMMANDS = {
  async generate() {
    const { values } = parseArgs({
      args: process.argv.slice(3),
      options: {
        fix: { type: 'boolean' },
        'skip-ai': { type: 'boolean' },
        'skip-webhook': { type: 'boolean' },
      },
    });
    const config = readSiteConfig();
    const postsDir = resolvePostsDir(config);
    const env = { ...process.env, INKWELL_POSTS_DIR: postsDir };
    log(`Posts source: ${postsDir}`, COLORS.cyan);

    log('Running Markdown check…', COLORS.cyan);
    const lintArgs = ['scripts/lint-md.mjs'];
    if (values.fix) lintArgs.push('--fix');
    run(NODE, lintArgs, { env });

    if (!values['skip-ai'] && config.ai?.enabled === true) {
      log('Running AI preprocessing…', COLORS.cyan);
      try {
        run(NODE, ['scripts/ai-preprocess.mjs'], { env });
      } catch (e) {
        log(`AI preprocessing failed: ${e.message}`, COLORS.yellow);
        log('Continuing with build…', COLORS.yellow);
      }
    }

    log('Building site…');
    runBuildTool('astro', ['build'], env);
    log('Indexing with Pagefind…');
    runBuildTool('pagefind', ['--site', 'dist'], env);

    if (!values['skip-webhook'] && config.webhook?.enabled === true) {
      log('Triggering webhooks…', COLORS.cyan);
      try {
        run(NODE, ['scripts/webhook-trigger.mjs', 'deploy'], { env });
      } catch (e) {
        log(`Webhook failed: ${e.message}`, COLORS.yellow);
      }
    }

    log('Done! Output → dist/', COLORS.green);
  },

  async build() {
    return COMMANDS.generate();
  },

  async server() {
    log('Starting dev server (search unavailable in dev mode)…');
    await spawnInteractive(NODE, ['node_modules/astro/dist/cli/index.js', 'dev']);
  },

  async preview() {
    const distPath = resolve(ROOT, 'dist');
    if (!existsSync(distPath)) {
      log('dist/ not found. Run `inkwell generate` first.', COLORS.red);
      process.exit(1);
    }
    log('Serving dist/ at http://localhost:4321 (search is available)…', COLORS.green);
    // Use serve (npx serve) for reliable static file serving including /pagefind/
    await spawnInteractive('npx', ['serve', 'dist', '--listen', '4321', '--no-clipboard']);
  },

  async clean() {
    const targets = ['dist', '.astro'];
    for (const t of targets) {
      const p = resolve(ROOT, t);
      if (existsSync(p)) {
        rmSync(p, { recursive: true, force: true });
        log(`Removed ${t}/`, COLORS.yellow);
      }
    }
    log('Clean done.', COLORS.green);
  },

  async deploy() {
    log('Building before deploy…');
    await COMMANDS.generate();
    log('Deploying to GitHub Pages…');
    // Push dist/ to gh-pages branch using git
    try {
      run('npx', ['gh-pages', '-d', 'dist', '-m', 'deploy: site update']);
    } catch (e) {
      log(`Deploy failed: ${e.message}`, COLORS.red);
      log('Hint: Make sure gh-pages is available or use GitHub Actions for deployment.', COLORS.yellow);
      process.exit(1);
    }
    log('Deploy complete!', COLORS.green);
  },

  async ai() {
    log('Running AI abstract pre-processing…');
    run(NODE, ['scripts/ai-preprocess.mjs', ...process.argv.slice(3)]);
    log('AI processing complete.', COLORS.green);
  },

  async lint() {
    const args = process.argv.slice(3);
    const lintArgs = ['scripts/lint-md.mjs'];
    if (args.includes('--fix')) lintArgs.push('--fix');
    run(NODE, lintArgs);
  },

  async export() {
    const postsDir = resolvePostsDir(readSiteConfig());
    log(`Exporting posts metadata from ${postsDir}…`, COLORS.cyan);
    const files = markdownFiles(postsDir, { mdx: false });

    const posts = Array.from(files).flatMap(fullPath => {
      const raw = readFileSync(fullPath, 'utf8');
      const parsed = publicPost(raw);
      if (!parsed) return [];
      const file = relative(postsDir, fullPath).split(sep).join('/');
      const { base } = parse(file);
      const id = base.replace(/\.md$/, '');
      const dateMatch = parsed.attributes?.date instanceof Date
        ? parsed.attributes.date
        : new Date(parsed.attributes?.date || Date.now());
      const tags = parsed.attributes?.tags
        ? (Array.isArray(parsed.attributes.tags) ? parsed.attributes.tags
          : (typeof parsed.attributes.tags === 'string' ? parsed.attributes.tags.split(',').map(s => s.trim()) : [String(parsed.attributes.tags)]))
        : [];
      const categories = parsed.attributes?.categories
        ? (Array.isArray(parsed.attributes.categories) ? parsed.attributes.categories : [parsed.attributes.categories])
        : [];

      return {
        id,
        title: parsed.attributes?.title || id,
        slug: parsed.attributes?.abbrlink || id,
        date: dateMatch.toISOString(),
        updated: parsed.attributes?.updated instanceof Date
          ? parsed.attributes.updated.toISOString()
          : (parsed.attributes?.updated ? new Date(parsed.attributes.updated).toISOString() : null),
        description: parsed.attributes?.description || '',
        categories,
        tags,
        cover: parsed.attributes?.cover || null,
        draft: parsed.attributes?.draft || false,
        license: parsed.attributes?.license || null,
        ai_summary: parsed.attributes?.ai_summary || [],
        reading_time: Math.max(1, Math.round(parsed.body.length / 400)),
        file_path: file,
      };
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const format = process.argv[3];
    if (format === '--csv' || format === '-c') {
      // CSV export
      const header = 'id,title,slug,date,updated,description,categories,tags,cover,draft,license,reading_time';
      const rows = posts.map(p => [
        p.id, `"${p.title.replace(/"/g, '""')}"`, p.slug, p.date, p.updated || '',
        `"${(p.description || '').replace(/"/g, '""')}"`,
        `"${p.categories.join(';')}"`, `"${p.tags.join(';')}"`,
        p.cover || '', p.draft, p.license || '', p.reading_time,
      ].join(','));
      console.log([header, ...rows].join('\n'));
    } else {
      // Default JSON export
      console.log(JSON.stringify({ version: '1.0', total: posts.length, posts }, null, 2));
    }
    log(`Exported ${posts.length} posts.`, COLORS.green);
  },

  async status() {
    const distExists = existsSync(resolve(ROOT, 'dist'));
    const postsDir = resolvePostsDir(readSiteConfig());
    let postCount = 0;
    for (const file of markdownFiles(postsDir, { mdx: false })) {
      if (publicPost(readFileSync(file, 'utf8'))) postCount++;
    }

    console.log(`
${COLORS.bold}${COLORS.cyan}Inkwell Status${COLORS.reset}

  ${COLORS.green}dist/${COLORS.reset}  ${distExists ? COLORS.green + '✓ exists' + COLORS.reset : COLORS.red + '✗ missing' + COLORS.reset}
  Posts   ${postCount} files in ${postsDir}
`);
  },
};

const aliases = { g: 'generate', b: 'build', s: 'server', p: 'preview', c: 'clean', d: 'deploy', a: 'ai', e: 'export', st: 'status', l: 'lint' };
const resolved = aliases[cmd] ?? cmd;

if (!resolved || !COMMANDS[resolved]) {
  console.log(`
${COLORS.bold}${COLORS.cyan}Inkwell CLI${COLORS.reset}  A refined blog theme for writers

${COLORS.bold}Usage:${COLORS.reset}
  inkwell <command> [options]

${COLORS.bold}Commands:${COLORS.reset}
  ${COLORS.green}generate/g${COLORS.reset}  Build site + Pagefind index [--skip-ai] [--skip-webhook]
  ${COLORS.green}build/b${COLORS.reset}    Alias for generate
  ${COLORS.green}server/s${COLORS.reset}    Start dev server (hot-reload)
  ${COLORS.green}preview/p${COLORS.reset}   Serve dist/ with search support
  ${COLORS.green}clean/c${COLORS.reset}     Remove dist/ and .astro/ cache
  ${COLORS.green}deploy/d${COLORS.reset}    Generate + deploy to GitHub Pages
  ${COLORS.green}ai/a${COLORS.reset}        Run AI abstract pre-processing
  ${COLORS.green}lint/l${COLORS.reset}      Scan markdown formatting (add --fix to auto-resolve)
  ${COLORS.green}export/e${COLORS.reset}    Export posts metadata (JSON or CSV)
  ${COLORS.green}status/st${COLORS.reset}   Show blog status

${COLORS.bold}Examples:${COLORS.reset}
  inkwell g           ${COLORS.yellow}# Build the site${COLORS.reset}
  inkwell s           ${COLORS.yellow}# Start dev server${COLORS.reset}
  inkwell c && inkwell g  ${COLORS.yellow}# Clean + build${COLORS.reset}
  inkwell g --fix     ${COLORS.yellow}# Auto-fix markdown then build${COLORS.reset}
  inkwell lint        ${COLORS.yellow}# Scan formatting issues without fixing${COLORS.reset}
  inkwell e           ${COLORS.yellow}# Export posts as JSON${COLORS.reset}
  inkwell e --csv     ${COLORS.yellow}# Export posts as CSV${COLORS.reset}
`);
  process.exit(0);
}

COMMANDS[resolved]().catch(err => {
  console.error(`${COLORS.red}Error:${COLORS.reset}`, err.message);
  process.exit(1);
});
