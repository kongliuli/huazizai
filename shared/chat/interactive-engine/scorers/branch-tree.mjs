export function resolveBranchFlow(schema, answers) {
  const byId = new Map(schema.items.map(it => [it.id, it]));
  let currentId = schema.startItemId || schema.items[0].id;
  const path = [];
  let outcomeCode = null;

  for (const ans of answers) {
    if (!currentId) break;
    const item = byId.get(currentId);
    if (!item || ans.id !== currentId) continue;
    const opt = item.options?.find(o => o.value === ans.value);
    if (!opt) continue;
    path.push({ itemId: item.id, prompt: item.prompt, value: opt.value, label: opt.label });
    if (opt.outcomeCode) outcomeCode = opt.outcomeCode;
    currentId = opt.nextItemId || null;
  }

  const nextItem = currentId ? byId.get(currentId) || null : null;
  return { nextItem, path, outcomeCode };
}

export function scoreBranchTree(schema, answers) {
  const { nextItem, path, outcomeCode } = resolveBranchFlow(schema, answers);
  const code = outcomeCode || path.map(p => p.value).join('-');
  const outcome = schema.outcomes?.find(o => o.code === code) || schema.outcomes?.[0] || null;

  return {
    scorer: 'branch_tree',
    code,
    complete: !nextItem,
    path,
    identity: outcome,
    freeSummary: {
      code,
      title: outcome?.title || code,
      tagline: outcome?.tagline || ''
    },
    deepReport: {
      story: outcome?.story || '',
      path
    }
  };
}
