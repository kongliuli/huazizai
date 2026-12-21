import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VALID_OPS = ['>=', '<=', '>', '<', '=='];

// 轻量兼容校验器（与 shared-web-packages/interactive-engine/core/story-runner.mjs 规则保持一致）
function validateAndAnalyze(story) {
  if (!story?.meta?.title || !Array.isArray(story.meta.stats) || !story.nodes?.start || !Array.isArray(story.endings) || !story.endings.length) {
    throw new Error('缺少必要顶层字段（meta.title / meta.stats / nodes.start / endings）');
  }
  const statsDef = new Map(story.meta.stats.map((s) => [s.id, s]));
  const endingIds = new Set(story.endings.map((e) => e.id));
  for (const e of story.endings) {
    if (!e.id || !e.title || !e.rank || !e.comment || !Array.isArray(e.rules)) {
      throw new Error(`无效结局定义: ${e?.id}`);
    }
    for (const r of e.rules) {
      if (!statsDef.has(r.stat) || !VALID_OPS.includes(r.op) || !Number.isFinite(r.val)) {
        throw new Error(`无效结局规则: ${e.id}`);
      }
    }
  }
  const visiting = new Set();
  const visited = new Set();
  const routes = [];
  const endingHits = Object.fromEntries(story.endings.map((e) => [e.id, 0]));
  const fakeChoices = [];

  const evalEnding = (stats) => {
    for (const end of story.endings) {
      const ok = end.rules.every((r) => {
        const v = stats[r.stat] ?? 0;
        if (r.op === '>=') return v >= r.val;
        if (r.op === '<=') return v <= r.val;
        if (r.op === '>') return v > r.val;
        if (r.op === '<') return v < r.val;
        return v === r.val;
      });
      if (ok) return end;
    }
    return story.endings[story.endings.length - 1];
  };

  function dfs(id, stats, depth, pathIds, firstChoice) {
    if (visiting.has(id)) throw new Error(`检测到环路: ${id}`);
    const node = story.nodes[id];
    if (!node || !Array.isArray(node.choices) || !node.choices.length) {
      throw new Error(`死节点或不存在节点: ${id}`);
    }
    if (!visited.has(id)) {
      const sigs = new Set();
      for (const c of node.choices) {
        const sig = JSON.stringify({ t: c.endingId || c.next, e: c.effect || {}, b: c.barrage || '' });
        if (sigs.has(sig)) fakeChoices.push(`${id}:${c.label}`);
        sigs.add(sig);
      }
    }
    visiting.add(id);
    visited.add(id);
    for (let i = 0; i < node.choices.length; i++) {
      const c = node.choices[i];
      if (!c.label || Boolean(c.next) === Boolean(c.endingId)) {
        throw new Error(`节点 ${id} 选项必须且只能指定 next 或 endingId`);
      }
      const nextStats = { ...stats };
      for (const [k, delta] of Object.entries(c.effect || {})) {
        const def = statsDef.get(k);
        if (!def) throw new Error(`无效数值引用: ${k}`);
        nextStats[k] = Math.max(def.min ?? 0, Math.min(def.max ?? 999, (nextStats[k] ?? 0) + delta));
      }
      const fc = firstChoice === null ? i : firstChoice;
      if (c.endingId) {
        if (!endingIds.has(c.endingId)) throw new Error(`不存在的结局: ${c.endingId}`);
        endingHits[c.endingId]++;
        routes.push({ steps: depth + 1, endingId: c.endingId, firstChoice: fc });
      } else if (c.next === 'AUTO_ENDING') {
        const e = evalEnding(nextStats);
        endingHits[e.id]++;
        routes.push({ steps: depth + 1, endingId: e.id, firstChoice: fc });
      } else {
        if (!story.nodes[c.next]) throw new Error(`断链节点: ${c.next}`);
        dfs(c.next, nextStats, depth + 1, [...pathIds, id], fc);
      }
    }
    visiting.delete(id);
  }

  const initStats = Object.fromEntries(story.meta.stats.map((s) => [s.id, s.init]));
  dfs('start', initStats, 0, [], null);

  const orphans = Object.keys(story.nodes).filter((k) => !visited.has(k));
  const unreachable = story.endings.filter((e) => !endingHits[e.id]).map((e) => e.id);
  const msgCount = Object.values(story.nodes).reduce((a, n) => a + (n.chat?.messages?.length || 0), 0);
  const choiceCount = Object.values(story.nodes).reduce((a, n) => a + (n.choices?.length || 0), 0);
  const steps = routes.map((r) => r.steps);
  const pass = orphans.length === 0 && unreachable.length === 0 && fakeChoices.length === 0;
  return {
    pass,
    nodes: Object.keys(story.nodes).length,
    messages: msgCount,
    choices: choiceCount,
    routes: routes.length,
    minSteps: Math.min(...steps),
    maxSteps: Math.max(...steps),
    endings: story.endings.length,
    endingHits,
    orphans,
    unreachable,
    fakeChoices,
  };
}

const storiesDir = path.join(__dirname, '..', 'stories');
const files = fs.readdirSync(storiesDir).filter((f) => f.endsWith('.json')).sort();
let ok = true;
for (const f of files) {
  const story = JSON.parse(fs.readFileSync(path.join(storiesDir, f), 'utf-8'));
  const r = validateAndAnalyze(story);
  if (!r.pass) ok = false;
  console.log(`[${r.pass ? 'PASS' : 'FAIL'}] ${f} | 场景:${r.nodes} 消息:${r.messages} 选项:${r.choices} 路线:${r.routes} 步数:${r.minSteps}-${r.maxSteps} 结局:${r.endings}`);
}
if (!ok) process.exit(1);
console.log('ALL SCRIPTS PASSED.');
