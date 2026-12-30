import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IGNORE_URI_RE = /^(?:data:|blob:|mailto:|tel:|#|javascript:|about:)/i;
const EXTERNAL_URL_RE = /^(?:https?:|\/\/)/i;

function maskPreservingLines(str) {
  return str.replace(/[^\n]/g, ' ');
}

function buildLineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return starts;
}

function lineNumberAt(lineStarts, index) {
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lineStarts[mid] <= index) lo = mid + 1;
    else hi = mid - 1;
  }
  return hi + 1;
}

function walkFiles(rootDir, relDir = '', out = []) {
  const absDir = relDir ? path.join(rootDir, relDir) : rootDir;
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    if (entry.name === '.git') continue;
    const relPath = relDir ? `${relDir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      walkFiles(rootDir, relPath, out);
    } else if (entry.isFile()) {
      out.push(relPath);
    }
  }
  return out;
}

function collectFiles(rootDir, useGit = true) {
  if (useGit && fs.existsSync(path.join(rootDir, '.git'))) {
    const raw = execFileSync('git', ['ls-files', '--cached', '-z'], {
      cwd: rootDir,
      maxBuffer: 64 * 1024 * 1024,
    }).toString('utf8');
    return raw.split('\0').filter(Boolean).sort();
  }
  return walkFiles(rootDir);
}

function safeDecodeSegment(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function resolveRepoRelative(fromFile, rawTarget, fileSet, dirSet, lowerToExact) {
  const clean = rawTarget.split(/[?#]/)[0];
  if (!clean) return null;

  const fromDir = path.posix.dirname(fromFile);
  const parts = fromDir === '.' ? [] : fromDir.split('/');

  for (const seg of clean.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (parts.length === 0) {
        return {
          rule: 'subpath-escape',
          message: 'relative path escapes repository root (/huazizai/ Pages subpath)',
        };
      }
      parts.pop();
    } else {
      parts.push(safeDecodeSegment(seg));
    }
  }

  const resolved = parts.join('/');
  if (resolved === '') {
    if (fileSet.has('index.html')) return null;
    const exact = lowerToExact.get('index.html');
    if (exact) {
      return {
        rule: 'case-mismatch',
        message: `case mismatch: resolved "index.html" does not match tracked "${exact}"`,
      };
    }
    return {
      rule: 'broken-link',
      message: 'missing root index.html',
    };
  }

  if (clean.endsWith('/') || dirSet.has(resolved)) {
    const indexPath = `${resolved}/index.html`;
    if (fileSet.has(indexPath)) return null;
    const exact = lowerToExact.get(indexPath.toLowerCase());
    if (exact) {
      return {
        rule: 'case-mismatch',
        message: `case mismatch: resolved "${indexPath}" does not match tracked "${exact}"`,
      };
    }
    return {
      rule: 'broken-link',
      message: `missing directory index "${indexPath}"`,
    };
  }

  if (fileSet.has(resolved)) return null;

  const exact = lowerToExact.get(resolved.toLowerCase());
  if (exact) {
    return {
      rule: 'case-mismatch',
      message: `case mismatch: resolved "${resolved}" does not match tracked "${exact}"`,
    };
  }

  return {
    rule: 'broken-link',
    message: `missing target "${resolved}"`,
  };
}

function scanCssText(file, cssText, baseLineOffset, fileSet, dirSet, lowerToExact, violations) {
  const masked = cssText.replace(/\/\*[\s\S]*?\*\//g, maskPreservingLines);
  const lineStarts = buildLineStarts(masked);

  const checkCssTarget = (rawVal, matchIndex, context) => {
    const val = rawVal.trim();
    if (!val || IGNORE_URI_RE.test(val)) return;
    const line = baseLineOffset + lineNumberAt(lineStarts, matchIndex);
    if (EXTERNAL_URL_RE.test(val)) {
      violations.push({
        file,
        line,
        rule: 'external-cdn',
        target: val,
        message: `external CDN URL not allowed in CSS ${context}`,
      });
      return;
    }
    if (val.startsWith('/')) {
      violations.push({
        file,
        line,
        rule: 'root-absolute',
        target: val,
        message: `root-absolute path not allowed in CSS ${context}`,
      });
      return;
    }
    const err = resolveRepoRelative(file, val, fileSet, dirSet, lowerToExact);
    if (err) {
      violations.push({
        file,
        line,
        rule: err.rule,
        target: val,
        message: `${err.message} (in CSS ${context})`,
      });
    }
  };

  for (const match of masked.matchAll(/@import\s+(?:"([^"]+)"|'([^']+)')/gi)) {
    checkCssTarget(match[1] ?? match[2] ?? '', match.index, '@import');
  }

  for (const match of masked.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]+))\s*\)/gi)) {
    checkCssTarget(match[1] ?? match[2] ?? match[3] ?? '', match.index, 'url()');
  }
}

function scanHtmlFile(file, htmlText, fileSet, dirSet, lowerToExact, violations) {
  const withoutComments = htmlText.replace(/<!--[\s\S]*?-->/g, maskPreservingLines);
  const lineStarts = buildLineStarts(withoutComments);

  const withoutStyles = withoutComments.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (full, openTag, cssBody, closeTag, offset) => {
      const bodyOffset = offset + openTag.length;
      const baseLineOffset = lineNumberAt(lineStarts, bodyOffset) - 1;
      scanCssText(file, cssBody, baseLineOffset, fileSet, dirSet, lowerToExact, violations);
      return openTag + maskPreservingLines(cssBody) + closeTag;
    },
  );

  const stripped = withoutStyles.replace(
    /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (_full, openTag, body, closeTag) => openTag + maskPreservingLines(body) + closeTag,
  );

  let hasIcon = false;
  for (const match of stripped.matchAll(/<link\b([^>]*)>/gi)) {
    const attrs = match[1];
    const relMatch = attrs.match(/(?:^|\s)rel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const hrefMatch = attrs.match(/(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const relTokens = (relMatch?.[1] ?? relMatch?.[2] ?? relMatch?.[3] ?? '')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    const hrefVal = (hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? '').trim();
    if (relTokens.includes('icon') && hrefVal) {
      hasIcon = true;
      break;
    }
  }
  if (!hasIcon) {
    violations.push({
      file,
      line: 1,
      rule: 'missing-icon',
      target: '<link rel="icon">',
      message: 'HTML page must declare a <link rel="icon"> tag to avoid origin-root /favicon.ico 404s',
    });
  }

  for (const tagMatch of stripped.matchAll(/<([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g)) {
    const tag = tagMatch[1].toLowerCase();
    const attrs = tagMatch[2];
    const attrsStart = tagMatch.index + 1 + tagMatch[1].length;

    for (const attrMatch of attrs.matchAll(/(?:^|\s)(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      const attr = attrMatch[1].toLowerCase();
      const val = (attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? '').trim();
      if (!val || IGNORE_URI_RE.test(val)) continue;
      const line = lineNumberAt(lineStarts, attrsStart + attrMatch.index);

      if (EXTERNAL_URL_RE.test(val)) {
        if (tag !== 'a') {
          violations.push({
            file,
            line,
            rule: 'external-cdn',
            target: val,
            message: `external CDN URL not allowed on <${tag} ${attr}>`,
          });
        }
        continue;
      }

      if (val.startsWith('/')) {
        violations.push({
          file,
          line,
          rule: 'root-absolute',
          target: val,
          message: `root-absolute path not allowed on <${tag} ${attr}> under /huazizai/ Pages subpath`,
        });
        continue;
      }

      const err = resolveRepoRelative(file, val, fileSet, dirSet, lowerToExact);
      if (err) {
        violations.push({
          file,
          line,
          rule: err.rule,
          target: val,
          message: `${err.message} (on <${tag} ${attr}>)`,
        });
      }
    }
  }
}

function isIdentStart(ch) {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === '$';
}

function isIdentPart(ch) {
  return isIdentStart(ch) || (ch >= '0' && ch <= '9');
}

function extractStaticEsmSpecifiers(source) {
  const specifiers = [];
  const len = source.length;
  let i = 0;
  let line = 1;
  let braceDepth = 0;
  let parenDepth = 0;
  let prevNonWs = '';

  const skipWsAndComments = () => {
    while (i < len) {
      const ch = source[i];
      if (ch === ' ' || ch === '\t' || ch === '\r') {
        i += 1;
      } else if (ch === '\n') {
        line += 1;
        i += 1;
      } else if (ch === '/' && source[i + 1] === '/') {
        i += 2;
        while (i < len && source[i] !== '\n') i += 1;
      } else if (ch === '/' && source[i + 1] === '*') {
        i += 2;
        while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
          if (source[i] === '\n') line += 1;
          i += 1;
        }
        i = Math.min(len, i + 2);
      } else {
        break;
      }
    }
  };

  const readStringLiteral = () => {
    const quote = source[i];
    const startLine = line;
    i += 1;
    let value = '';
    while (i < len) {
      const ch = source[i];
      if (ch === '\\') {
        if (i + 1 < len) {
          if (source[i + 1] === '\n') line += 1;
          value += source[i + 1];
          i += 2;
        } else {
          i += 1;
        }
      } else if (ch === quote) {
        i += 1;
        return { value, line: startLine };
      } else {
        if (ch === '\n') line += 1;
        value += ch;
        i += 1;
      }
    }
    return { value, line: startLine };
  };

  const skipTemplateLiteral = () => {
    i += 1; // opening backtick
    while (i < len) {
      const ch = source[i];
      if (ch === '\\') {
        if (i + 1 < len && source[i + 1] === '\n') line += 1;
        i += 2;
      } else if (ch === '`') {
        i += 1;
        return;
      } else if (ch === '$' && source[i + 1] === '{') {
        i += 2;
        let depth = 1;
        while (i < len && depth > 0) {
          const c = source[i];
          if (c === '\n') { line += 1; i += 1; }
          else if (c === "'" || c === '"') { readStringLiteral(); }
          else if (c === '`') { skipTemplateLiteral(); }
          else if (c === '/' && source[i + 1] === '/') {
            i += 2;
            while (i < len && source[i] !== '\n') i += 1;
          } else if (c === '/' && source[i + 1] === '*') {
            i += 2;
            while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
              if (source[i] === '\n') line += 1;
              i += 1;
            }
            i = Math.min(len, i + 2);
          } else if (c === '{') { depth += 1; i += 1; }
          else if (c === '}') { depth -= 1; i += 1; }
          else { i += 1; }
        }
      } else {
        if (ch === '\n') line += 1;
        i += 1;
      }
    }
  };

  const readIdent = () => {
    const start = i;
    while (i < len && isIdentPart(source[i])) i += 1;
    return source.slice(start, i);
  };

  const skipBracedClause = () => {
    if (source[i] !== '{') return;
    i += 1;
    let depth = 1;
    while (i < len && depth > 0) {
      skipWsAndComments();
      if (i >= len) break;
      const ch = source[i];
      if (ch === '{') { depth += 1; i += 1; }
      else if (ch === '}') { depth -= 1; i += 1; }
      else if (ch === "'" || ch === '"') { readStringLiteral(); }
      else { i += 1; }
    }
  };

  while (i < len) {
    skipWsAndComments();
    if (i >= len) break;
    const ch = source[i];

    if (ch === "'" || ch === '"') {
      readStringLiteral();
      prevNonWs = ch;
      continue;
    }
    if (ch === '`') {
      skipTemplateLiteral();
      prevNonWs = '`';
      continue;
    }
    if (ch === '{') { braceDepth += 1; prevNonWs = '{'; i += 1; continue; }
    if (ch === '}') { braceDepth = Math.max(0, braceDepth - 1); prevNonWs = '}'; i += 1; continue; }
    if (ch === '(') { parenDepth += 1; prevNonWs = '('; i += 1; continue; }
    if (ch === ')') { parenDepth = Math.max(0, parenDepth - 1); prevNonWs = ')'; i += 1; continue; }

    if (isIdentStart(ch)) {
      const word = readIdent();
      const canStartDecl = braceDepth === 0 && parenDepth === 0 && prevNonWs !== '.';
      if (canStartDecl && word === 'import') {
        skipWsAndComments();
        if (i < len && (source[i] === '(' || source[i] === '.')) {
          prevNonWs = word;
          continue;
        }
        if (i < len && (source[i] === "'" || source[i] === '"')) {
          const lit = readStringLiteral();
          specifiers.push({ specifier: lit.value, line: lit.line, kind: 'import' });
          prevNonWs = '"';
          continue;
        }
        // Parse import clause until `from`
        while (i < len) {
          skipWsAndComments();
          if (i >= len || source[i] === ';') break;
          if (source[i] === '{') {
            skipBracedClause();
          } else if (isIdentStart(source[i])) {
            const kw = readIdent();
            if (kw === 'from') {
              skipWsAndComments();
              if (i < len && (source[i] === "'" || source[i] === '"')) {
                const lit = readStringLiteral();
                specifiers.push({ specifier: lit.value, line: lit.line, kind: 'import' });
              }
              break;
            }
          } else if (source[i] === '*' || source[i] === ',') {
            i += 1;
          } else {
            break;
          }
        }
        prevNonWs = ';';
        continue;
      }

      if (canStartDecl && word === 'export') {
        skipWsAndComments();
        if (i < len && source[i] === '*') {
          i += 1;
          skipWsAndComments();
          if (i < len && isIdentStart(source[i])) {
            const nextKw = readIdent();
            if (nextKw === 'as') {
              skipWsAndComments();
              if (i < len && isIdentStart(source[i])) readIdent();
              skipWsAndComments();
              if (i < len && isIdentStart(source[i]) && readIdent() === 'from') {
                skipWsAndComments();
                if (i < len && (source[i] === "'" || source[i] === '"')) {
                  const lit = readStringLiteral();
                  specifiers.push({ specifier: lit.value, line: lit.line, kind: 'export' });
                }
              }
            } else if (nextKw === 'from') {
              skipWsAndComments();
              if (i < len && (source[i] === "'" || source[i] === '"')) {
                const lit = readStringLiteral();
                specifiers.push({ specifier: lit.value, line: lit.line, kind: 'export' });
              }
            }
          }
          prevNonWs = ';';
          continue;
        }
        if (i < len && source[i] === '{') {
          skipBracedClause();
          skipWsAndComments();
          if (i < len && isIdentStart(source[i])) {
            const savedIdx = i;
            const savedLine = line;
            const kw = readIdent();
            if (kw === 'from') {
              skipWsAndComments();
              if (i < len && (source[i] === "'" || source[i] === '"')) {
                const lit = readStringLiteral();
                specifiers.push({ specifier: lit.value, line: lit.line, kind: 'export' });
              }
            } else {
              i = savedIdx;
              line = savedLine;
            }
          }
          prevNonWs = ';';
          continue;
        }
      }

      prevNonWs = word;
      continue;
    }

    prevNonWs = ch;
    i += 1;
  }

  return specifiers;
}

function scanJsFile(file, jsText, fileSet, dirSet, lowerToExact, violations) {
  const specifiers = extractStaticEsmSpecifiers(jsText);
  for (const { specifier, line, kind } of specifiers) {
    const val = specifier.trim();
    if (!val || val.startsWith('node:')) continue;

    if (EXTERNAL_URL_RE.test(val)) {
      violations.push({
        file,
        line,
        rule: 'external-cdn',
        target: val,
        message: `external CDN URL not allowed in static ${kind}`,
      });
      continue;
    }

    if (val.startsWith('/')) {
      violations.push({
        file,
        line,
        rule: 'root-absolute',
        target: val,
        message: `root-absolute specifier not allowed in static ${kind}`,
      });
      continue;
    }

    if (!val.startsWith('.')) continue;

    const err = resolveRepoRelative(file, val, fileSet, dirSet, lowerToExact);
    if (err) {
      violations.push({
        file,
        line,
        rule: err.rule,
        target: val,
        message: `${err.message} (in static ${kind})`,
      });
    }
  }
}

export function verifyStaticContracts(rootDir, options = {}) {
  const resolvedRoot = path.resolve(rootDir);
  const files = collectFiles(resolvedRoot, options.useGit !== false);
  const fileSet = new Set(files);
  const dirSet = new Set();
  const lowerToExact = new Map();

  for (const f of files) {
    lowerToExact.set(f.toLowerCase(), f);
    let d = path.posix.dirname(f);
    while (d && d !== '.') {
      dirSet.add(d);
      d = path.posix.dirname(d);
    }
  }

  const violations = [];

  if (!fileSet.has('.nojekyll') || !fs.existsSync(path.join(resolvedRoot, '.nojekyll'))) {
    violations.push({
      file: '.nojekyll',
      line: null,
      rule: 'missing-nojekyll',
      target: '.nojekyll',
      message: 'repository root must contain .nojekyll for GitHub Pages static publishing',
    });
  }

  const hasWorkflowsDir = fs.existsSync(path.join(resolvedRoot, '.github', 'workflows'));
  const trackedWorkflows = files.filter(f => f.startsWith('.github/workflows/'));
  if (hasWorkflowsDir || trackedWorkflows.length > 0) {
    violations.push({
      file: trackedWorkflows[0] || '.github/workflows',
      line: null,
      rule: 'forbidden-workflows',
      target: '.github/workflows',
      message: '.github/workflows must not exist (local verification only, no cloud CI jobs)',
    });
  }

  let htmlCount = 0;
  let cssCount = 0;
  let jsCount = 0;

  for (const file of files) {
    const absPath = path.join(resolvedRoot, file);
    if (!fs.existsSync(absPath)) continue;
    const lower = file.toLowerCase();

    if (lower.endsWith('.html')) {
      htmlCount += 1;
      const text = fs.readFileSync(absPath, 'utf8');
      scanHtmlFile(file, text, fileSet, dirSet, lowerToExact, violations);
    } else if (lower.endsWith('.css')) {
      cssCount += 1;
      const text = fs.readFileSync(absPath, 'utf8');
      scanCssText(file, text, 0, fileSet, dirSet, lowerToExact, violations);
    } else if (lower.endsWith('.js') || lower.endsWith('.mjs')) {
      jsCount += 1;
      const text = fs.readFileSync(absPath, 'utf8');
      scanJsFile(file, text, fileSet, dirSet, lowerToExact, violations);
    }
  }

  return { files, htmlCount, cssCount, jsCount, violations };
}

export function formatViolation(v) {
  const loc = v.line ? `${v.file}:${v.line}` : v.file;
  const suffix = v.target ? ` -> ${v.target}` : '';
  return `${loc} [${v.rule}] ${v.message}${suffix}`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const rootArg = process.argv[2] ? path.resolve(process.argv[2]) : defaultRoot;
  const result = verifyStaticContracts(rootArg);

  if (result.violations.length > 0) {
    console.error(`Static contract check FAILED with ${result.violations.length} violation(s):`);
    for (const v of result.violations) {
      console.error(`  - ${formatViolation(v)}`);
    }
    process.exit(1);
  }

  console.log(
    `Static asset contracts OK (${result.htmlCount} HTML, ${result.cssCount} CSS, ${result.jsCount} JS/MJS, ${result.files.length} tracked files)`,
  );
}
