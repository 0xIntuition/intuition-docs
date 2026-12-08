#!/usr/bin/env node
'use strict';

// Resolve links from the same version table and route helper as the site.
const fs = require('node:fs');
const path = require('node:path');
const { versions } = require('../docs-versions.config');
const { redirects, createRedirects } = require('../redirects.config');
const { readDocs, walkFiles, normalizeRoute } = require('./lib/docs-tree');
const { createSlugger } = require('@docusaurus/utils');
const ROOT = path.resolve(__dirname, '..');
const { OUTPUTS, FORMATS } = require('./lib/llms-artifacts');
const LLMS_FILES = Object.values(FORMATS);
const BASE_URL = require('../docusaurus.config').url.replace(/\/$/, '');

function buildValidPaths(
  root = ROOT,
  markdownRoutes = new Set(),
  outputDir = path.join(root, 'static'),
) {
  const paths = new Set();
  for (const version of Object.values(versions)) {
    for (const doc of readDocs(root, version)) {
      paths.add(doc.route);
      markdownRoutes.add(doc.route);
    }
    const categorySlugger = createSlugger();
    for (const file of walkFiles(path.join(root, version.docsDir)).filter(
      (entry) => path.basename(entry) === '_category_.json',
    )) {
      const category = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (category.link?.type !== 'generated-index') continue;
      // Native generated index metadata uses its explicit slug when provided.
      const slug =
        category.link.slug ??
        `/category/${categorySlugger.slug(category.label)}`;
      paths.add(normalizeRoute(`${version.routeBase}/${slug}`));
    }
    for (const filename of LLMS_FILES) {
      if (
        fs.existsSync(
          path.join(
            outputDir,
            version.llmsDir.replace(/^static\/?/, ''),
            filename,
          ),
        )
      )
        paths.add(
          `/${path.posix.join(version.llmsDir.replace(/^static\/?/, ''), filename)}`,
        );
    }
  }
  for (const route of [...paths])
    for (const source of createRedirects(route) || []) paths.add(source);
  for (const { from } of redirects)
    for (const source of Array.isArray(from) ? from : [from]) paths.add(source);
  const staticDir = path.join(root, 'static');
  for (const file of walkFiles(path.join(staticDir, 'docs')))
    paths.add('/' + path.relative(staticDir, file).split(path.sep).join('/'));
  return paths;
}
function stripCodeAndComments(content, file) {
  if (/\.mdx?$/.test(file)) {
    return content
      .replace(/^\s*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\s*\1\s*$/gm, '')
      .replace(/`[^`\n]+`/g, '')
      .replace(/<!--[\s\S]*?-->/g, '');
  }
  // Preserve URLs and literal destinations; comments are not rendered links.
  return content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
}
function extractLinks(source, file) {
  const content = stripCodeAndComments(source, file);
  const matches = [];
  const patterns = [
    /\]\(\s*<?([^\s<>)]*)/g,
    /^\s*\[[^\]\n]+\]:\s*<?([^\s<>]*)/gm,
    /\b(?:href|to|link)\s*(?:=|:)\s*\{?\s*["'`]([^"'`\r\n]*)["'`]/g,
    /^(?:Source|source):\s*["']?([^\s"']+)/gm,
  ];
  for (const pattern of patterns)
    for (const match of content.matchAll(pattern)) {
      let target = match[1];
      if (/^(?:https?:)?\/\//i.test(target)) {
        const url = new URL(target, BASE_URL);
        if (url.origin !== BASE_URL) continue;
        target = url.pathname;
      }
      target = target.split(/[?#]/, 1)[0].replace(/\/$/, '');
      if (
        OUTPUTS.some((output) => target === '/' + output.relativePath) ||
        target === versions.current.routeBase + '.md' ||
        target === versions.current.routeBase ||
        target.startsWith(`${versions.current.routeBase}/`)
      )
        matches.push({
          link: target,
          line: content.slice(0, match.index).split('\n').length,
        });
    }
  return matches;
}
function getFilesToScan(
  specificFiles = [],
  root = ROOT,
  outputDir = path.join(root, 'static'),
  sources = true,
) {
  if (specificFiles.length)
    return specificFiles.map((file) => path.resolve(root, file));
  const files = sources
    ? Object.values(versions).flatMap((version) =>
        readDocs(root, version).map((doc) => doc.absolutePath),
      )
    : [];
  if (sources)
    files.push(
      ...walkFiles(path.join(root, 'src')).filter((file) =>
        /\.(?:[cm]?[jt]sx?|html)$/.test(file),
      ),
    );
  for (const version of Object.values(versions))
    for (const name of LLMS_FILES)
      files.push(
        path.join(outputDir, version.llmsDir.replace(/^static\/?/, ''), name),
      );
  return files;
}
function run({
  root = ROOT,
  files = [],
  outputDir = path.join(root, 'static'),
  sources = true,
} = {}) {
  const markdownRoutes = new Set();
  const paths = buildValidPaths(root, markdownRoutes, outputDir);
  const targets = getFilesToScan(files, root, outputDir, sources);
  const errors = [];
  for (const file of targets) {
    if (!fs.existsSync(file)) {
      errors.push(`${path.relative(root, file)}: missing input`);
      continue;
    }
    for (const { link, line } of extractLinks(
      fs.readFileSync(file, 'utf8'),
      file,
    ))
      if (
        !(
          paths.has(link) ||
          (link.endsWith('.md') && markdownRoutes.has(link.slice(0, -3)))
        )
      )
        errors.push(`${path.relative(root, file)}:${line} → ${link}`);
  }
  return { errors, count: targets.length };
}
if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    const flag = args.indexOf('--output-dir');
    let outputDir;
    if (flag >= 0) {
      if (!args[flag + 1] || args[flag + 1].startsWith('--'))
        throw new Error('--output-dir requires a directory');
      outputDir = path.resolve(args[flag + 1]);
      args.splice(flag, 2);
    }
    const result = run({ files: args, outputDir });
    if (result.errors.length) throw new Error(result.errors.join('\n'));
    console.log(
      `All internal links valid: ${result.count} files across both versions and six llms outputs.`,
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = {
  LLMS_FILES,
  buildValidPaths,
  extractLinks,
  getFilesToScan,
  run,
};
