export function validateSchema(schema) {
  if (!schema || typeof schema !== 'object') throw new Error('Schema must be an object');
  if (!schema.id || typeof schema.id !== 'string') throw new Error('Schema requires string id');
  if (!schema.scorer || typeof schema.scorer !== 'string') throw new Error('Schema requires scorer');
  if (!Array.isArray(schema.items) || !schema.items.length) throw new Error('Schema requires non-empty items');

  const itemIds = new Set();
  for (const item of schema.items) {
    if (!item.id || typeof item.id !== 'string') throw new Error('Each item requires string id');
    if (itemIds.has(item.id)) throw new Error(`Duplicate item id: ${item.id}`);
    itemIds.add(item.id);
    if (!item.prompt || typeof item.prompt !== 'string') throw new Error(`Item ${item.id} requires prompt`);
  }

  if (schema.scorer === 'branch_tree') {
    const startId = schema.startItemId || schema.items[0].id;
    if (!itemIds.has(startId)) throw new Error(`Invalid startItemId: ${startId}`);
    const byId = new Map(schema.items.map(it => [it.id, it]));
    const visiting = new Set();
    const visited = new Set();
    function dfs(id) {
      if (visiting.has(id)) throw new Error(`Branch cycle detected at item: ${id}`);
      if (visited.has(id)) return;
      visiting.add(id);
      const node = byId.get(id);
      if (Array.isArray(node?.options)) {
        for (const opt of node.options) {
          if (opt.nextItemId) {
            if (!itemIds.has(opt.nextItemId)) throw new Error(`Unknown nextItemId: ${opt.nextItemId}`);
            dfs(opt.nextItemId);
          }
        }
      }
      visiting.delete(id);
      visited.add(id);
    }
    dfs(startId);
  } else {
    if (!Array.isArray(schema.axes) || !schema.axes.length) {
      throw new Error(`Scorer ${schema.scorer} requires non-empty axes`);
    }
    const axisIds = new Set(schema.axes.map(a => a.id));
    for (const item of schema.items) {
      if (!item.weights || typeof item.weights !== 'object' || !Object.keys(item.weights).length) {
        throw new Error(`Item ${item.id} requires non-empty weights`);
      }
      for (const axisId of Object.keys(item.weights)) {
        if (!axisIds.has(axisId)) throw new Error(`Item ${item.id} references unknown axis: ${axisId}`);
      }
    }
  }
  return true;
}
