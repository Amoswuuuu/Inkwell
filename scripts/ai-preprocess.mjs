#!/usr/bin/env node
/**
 * Inkwell AI 预处理脚本
 * 
 * 功能：
 * - 扫描博文源文件
 * - 调用 AI 生成摘要（ai_summary）和 SEO 描述（description）
 * - 写回 frontmatter
 * 
 * 使用：
 *   node scripts/ai-preprocess.mjs              # 只处理没有摘要的博文（默认）
 *   node scripts/ai-preprocess.mjs --force      # 强制重新生成所有博文
 *   node scripts/ai-preprocess.mjs --dry-run    # 只列出符合条件的站点文章，不调用 AI 或写入
 * 
 * 配置：
 *   config.yml 中的 ai 部分配置 provider 和参数
 *   .env 中配置 API Key
 */

import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import { parseArgs } from 'node:util';
import { ROOT, markdownFiles, publicPost, readSiteConfig, resolvePostsDir } from './post-source.mjs';

const { values } = parseArgs({
  options: { 'dry-run': { type: 'boolean' }, force: { type: 'boolean' } },
});
const DRY_RUN = values['dry-run'];
const FORCE = values.force;

// ── 加载 .env 文件 ──────────────────────────────────
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;

  const lines = fs.readFileSync(filePath, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, '');

    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
}

// ── 解析环境变量占位符 ──────────────────────────────────
function resolveEnvVar(value) {
  if (typeof value !== 'string') return value;
  
  // 匹配 ${VAR_NAME} 格式
  const match = value.match(/^\$\{(.+)\}$/);
  if (match) {
    const envValue = process.env[match[1]];
    if (!envValue) {
      throw new Error(`Environment variable ${match[1]} is not set. Please add it to .env`);
    }
    return envValue;
  }
  
  return value;
}

async function prepareProvider(ai) {
  loadEnvFile(path.join(ROOT, '.env'));
  const settings = ai.providers?.[ai.provider];
  if (!settings) throw new Error('Unknown AI provider in config.yml.');
  if (settings.apiKey) settings.apiKey = resolveEnvVar(settings.apiKey);

  const { createProvider } = await import('./ai/providers/index.js');
  return createProvider(ai);
}

// ── 主流程 ──────────────────────────────────
async function run() {
  console.log('🤖 Inkwell AI Preprocessor\n');
  
  if (DRY_RUN) {
    console.log('⚠️  DRY RUN MODE - No files will be modified\n');
  }
  
  const config = readSiteConfig();
  if (!config.ai) throw new Error('Invalid config.yml: missing ai section.');
  const postsDir = resolvePostsDir(config);
  const { enabled, summary, description } = config.ai;
  if (enabled !== true) {
    console.log('AI preprocessing is disabled in config.yml.');
    return;
  }

  let aiProvider;
  let processed = 0;
  let skipped = 0;
  let failed = 0;

  for (const filePath of markdownFiles(postsDir)) {
    const content = fs.readFileSync(filePath, 'utf8');
    const parts = publicPost(content);
    if (!parts?.hasHeader) continue;
    const frontmatter = parts.attributes;
    const title = typeof frontmatter.title === 'string' ? frontmatter.title : path.basename(filePath);

    // 默认跳过已有摘要的博文（节省 token），--force 强制重新生成
    if (!FORCE && Array.isArray(frontmatter.ai_summary) && frontmatter.ai_summary.length > 0) {
      console.log(`⏭️  Skipping "${title}" (already has summary)`);
      skipped++;
      continue;
    }

    if (DRY_RUN) {
      console.log(`Would process "${title}"`);
      processed++;
      continue;
    }

    aiProvider ??= await prepareProvider(config.ai);
    try {
      console.log(`📝 Processing "${title}"...`);
      
      // 生成摘要
      const summaryPoints = await aiProvider.generateSummary({
        title,
        content: parts.body,
        prompt: summary?.prompt,
      });
      
      console.log(`   Summary: ${JSON.stringify(summaryPoints)}`);
      
      // 生成 SEO 描述
      let seoDescription = frontmatter.description;
      if (description?.autoGenerate !== false) {
        seoDescription = await aiProvider.generateDescription(summaryPoints);
        console.log(`   SEO: ${seoDescription.slice(0, 60)}${seoDescription.length > 60 ? '...' : ''}`);
      }
      
      // 更新 frontmatter
      frontmatter.ai_summary = summaryPoints;
      if (seoDescription && seoDescription !== frontmatter.description) {
        frontmatter.description = seoDescription;
      }

      if (fs.readFileSync(filePath, 'utf8') !== content) {
        throw new Error('Post changed during processing. Run again.');
      }
      const nextContent = `---\n${yaml.dump(frontmatter, { indent: 2, lineWidth: -1 })}---\n${parts.body}`;
      fs.writeFileSync(filePath, nextContent);
      console.log('   ✅ Updated\n');

      processed++;
    } catch (error) {
      console.error(`   ❌ Failed: ${error instanceof Error ? error.message : String(error)}\n`);
      failed++;
    }
  }

  console.log('─'.repeat(50));
  const action = DRY_RUN ? 'eligible' : 'processed';
  console.log(`✨ Finished: ${processed} ${action}, ${skipped} skipped, ${failed} failed`);
  
  if (failed) process.exitCode = 1;
  if (DRY_RUN) {
    console.log('\n⚠️  This was a dry run. Run without --dry-run to apply changes.');
  }
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
