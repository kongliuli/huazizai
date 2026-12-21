import { validateSchema } from './schema.mjs';
import { scoreBipolarCode } from '../scorers/bipolar-code.mjs';
import { scoreQuadrant2D } from '../scorers/quadrant-2d.mjs';
import { scoreVectorMatch } from '../scorers/vector-match.mjs';
import { resolveBranchFlow, scoreBranchTree } from '../scorers/branch-tree.mjs';

const BUILTIN_SCORERS = {
  bipolar_code: scoreBipolarCode,
  quadrant_2d: scoreQuadrant2D,
  vector_match: scoreVectorMatch,
  branch_tree: scoreBranchTree
};

export function createAssessment(schema, options = {}) {
  validateSchema(schema);
  const scorerFn = options.scorer || BUILTIN_SCORERS[schema.scorer];
  if (typeof scorerFn !== 'function') {
    throw new Error(`Unknown scorer: ${schema.scorer}`);
  }

  const context = options.context || {};
  let history = [];
  let edited = false;

  if (Array.isArray(options.initialAnswers)) {
    history = options.initialAnswers.map(a => ({ id: a.id, value: a.value }));
  }

  function nextItem() {
    if (schema.scorer === 'branch_tree') {
      return resolveBranchFlow(schema, history).nextItem;
    }
    const answered = new Set(history.map(h => h.id));
    return schema.items.find(it => !answered.has(it.id)) || null;
  }

  function current() {
    const item = nextItem();
    const total = schema.scorer === 'branch_tree'
      ? (schema.maxDepth ?? schema.items.length)
      : schema.items.length;
    return {
      item,
      index: history.length,
      total,
      done: !item,
      edited,
      canBack: history.length > 0,
      history: history.map(h => ({ ...h }))
    };
  }

  function answer(value) {
    const item = nextItem();
    if (!item) return current();
    history = [...history, { id: item.id, value }];
    return current();
  }

  function back() {
    if (!history.length) return { popped: null, state: current() };
    const popped = history[history.length - 1];
    history = history.slice(0, -1);
    edited = true;
    return { popped, state: current() };
  }

  function reset() {
    history = [];
    edited = false;
    return current();
  }

  function evaluate() {
    return scorerFn(schema, history, context);
  }

  function serialize() {
    return JSON.stringify({
      schemaId: schema.id,
      version: schema.version || '1.0',
      context,
      history
    });
  }

  return { current, answer, back, reset, evaluate, serialize };
}
