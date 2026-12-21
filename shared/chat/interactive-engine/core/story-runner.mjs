/**
 * @shared-web/interactive-engine - 通用分支剧情状态机（从 09-mini-avg/avg-engine.js 抽象）
 * 纯原生零第三方依赖 ES Module，支持 stats 数值效果、AUTO_ENDING 规则判定、
 * 有向图防环校验（可选 allowCycles）、快照序列化/回退与可选持久化收藏钩子。
 */

const VALID_OPS = ['>=', '<=', '>', '<', '=='];

export function validateStory(story, options = {}) {
  const fail = (reason = '剧本格式或引用错误') => {
    throw new Error(reason);
  };
  if (
    !story?.meta?.title ||
    !Array.isArray(story.meta.stats) ||
    !story.nodes?.start ||
    !Array.isArray(story.endings) ||
    !story.endings.length
  ) {
    fail('剧本缺少必要顶层字段（meta.title / meta.stats / nodes.start / endings）');
  }

  const stats = new Map();
  for (const s of story.meta.stats) {
    const min = s.min ?? 0;
    if (
      !s.id ||
      stats.has(s.id) ||
      !Number.isFinite(s.init) ||
      !Number.isFinite(s.max) ||
      s.init < min ||
      s.init > s.max
    ) {
      fail(`无效数值定义: ${s?.id ?? 'unknown'}`);
    }
    stats.set(s.id, s);
  }

  const endingIds = new Set();
  for (const e of story.endings) {
    if (!e.id || endingIds.has(e.id) || !e.title || !e.rank || !e.comment || !Array.isArray(e.rules)) {
      fail(`无效结局定义: ${e?.id ?? 'unknown'}`);
    }
    endingIds.add(e.id);
    for (const r of e.rules) {
      if (!stats.has(r.stat) || !VALID_OPS.includes(r.op) || !Number.isFinite(r.val)) {
        fail(`无效结局判定规则: ${e.id}`);
      }
    }
  }

  for (const [nodeId, n] of Object.entries(story.nodes)) {
    if (
      n.chat &&
      (!n.chat.room ||
        !n.chat.time ||
        !Array.isArray(n.chat.messages) ||
        !n.chat.messages.length ||
        n.chat.messages.some(
          (m) => typeof m.speaker !== 'string' || !m.speaker || typeof m.text !== 'string' || !m.text
        ))
    ) {
      fail(`节点 ${nodeId} 的 chat 消息格式无效`);
    }
    if (!n.text || !n.speaker || !Array.isArray(n.choices) || !n.choices.length) {
      fail(`节点 ${nodeId} 缺少 text / speaker / choices`);
    }
    for (const c of n.choices) {
      if (!c.label || Boolean(c.next) === Boolean(c.endingId)) {
        fail(`节点 ${nodeId} 选项必须且只能指定 next 或 endingId`);
      }
      if (c.endingId && !endingIds.has(c.endingId)) {
        fail(`节点 ${nodeId} 引用了不存在的结局: ${c.endingId}`);
      }
      if (c.next && c.next !== 'AUTO_ENDING' && !story.nodes[c.next]) {
        fail(`节点 ${nodeId} 引用了不存在的节点: ${c.next}`);
      }
      for (const [k, v] of Object.entries(c.effect ?? {})) {
        if (!stats.has(k) || !Number.isFinite(v)) {
          fail(`节点 ${nodeId} 选项引用了无效数值: ${k}`);
        }
      }
    }
  }

  if (options.allowCycles !== true) {
    const visiting = new Set();
    const visited = new Set();
    const dfs = (id) => {
      if (visiting.has(id)) fail(`检测到剧情循环引用: ${id}`);
      if (visited.has(id)) return;
      visiting.add(id);
      const node = story.nodes[id];
      if (node) {
        for (const c of node.choices) {
          if (c.next && c.next !== 'AUTO_ENDING') dfs(c.next);
        }
      }
      visiting.delete(id);
      visited.add(id);
    };
    dfs(options.startNodeId || 'start');
  }

  return true;
}

function evaluateRules(endings, stats) {
  for (const end of endings) {
    if (!end.rules) continue;
    const matched = end.rules.every((r) => {
      const val = stats[r.stat] ?? 0;
      if (r.op === '>=') return val >= r.val;
      if (r.op === '<=') return val <= r.val;
      if (r.op === '>') return val > r.val;
      if (r.op === '<') return val < r.val;
      return val === r.val;
    });
    if (matched) return end;
  }
  return endings[endings.length - 1];
}

export function createStoryRunner(storyData, options = {}) {
  validateStory(storyData, options);
  const storage = options.storage || options.bridge || null;
  const startNodeId = options.startNodeId || 'start';
  const storageKey = options.storageKey || 'unlocked_endings';

  let stats = {};
  let currentNodeId = startNodeId;
  let finished = false;
  let history = [];
  let snapshots = [];
  let persisted = undefined;

  function initStats() {
    const next = {};
    for (const def of storyData.meta.stats) {
      next[def.id] = def.init;
    }
    return next;
  }

  function snapshotState() {
    return {
      currentNodeId,
      finished,
      stats: { ...stats },
      history: history.map((h) => ({ ...h })),
    };
  }

  function reset() {
    stats = initStats();
    currentNodeId = startNodeId;
    finished = false;
    history = [];
    snapshots = [];
    persisted = undefined;
    return getCurrentNode();
  }

  function getCurrentNode() {
    return storyData.nodes[currentNodeId] || null;
  }

  function resolveEndingById(id) {
    return storyData.endings.find((e) => e.id === id) || evaluateEnding();
  }

  function evaluateEnding() {
    return evaluateRules(storyData.endings, stats);
  }

  function choose(choiceIndex) {
    const node = getCurrentNode();
    if (finished || !Number.isInteger(choiceIndex) || !node || !node.choices[choiceIndex]) {
      return null;
    }

    snapshots.push(snapshotState());
    const choice = node.choices[choiceIndex];

    if (choice.effect) {
      for (const [k, delta] of Object.entries(choice.effect)) {
        const def = storyData.meta.stats.find((s) => s.id === k);
        const min = def?.min ?? 0;
        const max = def?.max ?? 999;
        const nextVal = (stats[k] ?? 0) + delta;
        stats[k] = Math.max(min, Math.min(max, nextVal));
      }
    }

    history.push({
      nodeId: currentNodeId,
      choiceIndex,
      choiceLabel: choice.label,
      barrage: choice.barrage || '',
    });

    if (choice.endingId) {
      finished = true;
      const ending = resolveEndingById(choice.endingId);
      return { type: 'ending', ending, barrage: choice.barrage || '' };
    }

    if (choice.next === 'AUTO_ENDING') {
      finished = true;
      const ending = evaluateEnding();
      return { type: 'ending', ending, barrage: choice.barrage || '' };
    }

    currentNodeId = choice.next;
    return {
      type: 'node',
      node: getCurrentNode(),
      barrage: choice.barrage || '',
    };
  }

  function back() {
    if (!snapshots.length) return null;
    const prev = snapshots.pop();
    currentNodeId = prev.currentNodeId;
    finished = prev.finished;
    stats = prev.stats;
    history = prev.history;
    return getCurrentNode();
  }

  function serialize() {
    return JSON.stringify(snapshotState());
  }

  function restore(raw) {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!data || !storyData.nodes[data.currentNodeId]) {
      throw new Error('无效的剧情快照');
    }
    currentNodeId = data.currentNodeId;
    finished = Boolean(data.finished);
    stats = { ...initStats(), ...(data.stats || {}) };
    history = Array.isArray(data.history) ? data.history.map((h) => ({ ...h })) : [];
    snapshots = [];
    return getCurrentNode();
  }

  async function unlockEnding(ending) {
    if (!storage || typeof storage.getStorage !== 'function' || typeof storage.setStorage !== 'function') {
      persisted = false;
      return [ending.id];
    }
    const raw = await storage.getStorage(storageKey, []);
    const unlocked = Array.isArray(raw)
      ? raw.filter((id) => storyData.endings.some((e) => e.id === id))
      : [];
    if (!unlocked.includes(ending.id)) {
      unlocked.push(ending.id);
      persisted = await storage.setStorage(storageKey, unlocked);
    }
    return unlocked;
  }

  return {
    story: storyData,
    get stats() {
      return stats;
    },
    get currentNodeId() {
      return currentNodeId;
    },
    get finished() {
      return finished;
    },
    get history() {
      return history;
    },
    get persisted() {
      return persisted;
    },
    reset,
    getCurrentNode,
    choose,
    back,
    resolveEndingById,
    evaluateEnding,
    unlockEnding,
    serialize,
    restore,
  };
}

/**
 * 兼容旧版 09-mini-avg 的 MiniAvgEngine 类封装。
 */
export class MiniAvgEngine {
  constructor(storyData, bridge) {
    this._runner = createStoryRunner(storyData, { bridge });
    this.story = storyData;
    this.bridge = bridge;
  }
  get stats() {
    return this._runner.stats;
  }
  get currentNodeId() {
    return this._runner.currentNodeId;
  }
  get finished() {
    return this._runner.finished;
  }
  get history() {
    return this._runner.history;
  }
  get persisted() {
    return this._runner.persisted;
  }
  reset() {
    return this._runner.reset();
  }
  getCurrentNode() {
    return this._runner.getCurrentNode();
  }
  choose(choiceIndex) {
    return this._runner.choose(choiceIndex);
  }
  back() {
    return this._runner.back();
  }
  resolveEndingById(id) {
    return this._runner.resolveEndingById(id);
  }
  evaluateEnding() {
    return this._runner.evaluateEnding();
  }
  unlockEnding(ending) {
    return this._runner.unlockEnding(ending);
  }
  serialize() {
    return this._runner.serialize();
  }
  restore(raw) {
    return this._runner.restore(raw);
  }
}
