export function scoreVectorMatch(schema, answers) {
  const scale = schema.scale || { min: 1, max: 5 };
  const span = scale.max - scale.min;
  const byId = new Map(schema.items.map(it => [it.id, it]));
  const seen = new Set();
  const stats = new Map(schema.axes.map(ax => [ax.id, { sum: 0, weightAbs: 0, n: 0 }]));

  for (const { id, value } of answers) {
    const item = byId.get(id);
    if (!item || seen.has(id)) continue;
    seen.add(id);
    if (value === 'skip' || typeof value !== 'number' || value < scale.min || value > scale.max) continue;
    for (const [axisId, weight] of Object.entries(item.weights)) {
      const st = stats.get(axisId);
      if (!st || !weight) continue;
      const normalized = weight > 0 ? (value - scale.min) / span : (scale.max - value) / span;
      st.sum += normalized * Math.abs(weight);
      st.weightAbs += Math.abs(weight);
      st.n += 1;
    }
  }

  const axes = schema.axes.map(ax => {
    const st = stats.get(ax.id);
    const score = st.weightAbs > 0 ? Math.round((st.sum / st.weightAbs) * 100) : 50;
    const band = score >= 65 ? 'high' : score <= 35 ? 'low' : 'mid';
    return {
      id: ax.id,
      name: ax.name,
      leftLabel: ax.leftLabel || '',
      rightLabel: ax.rightLabel || '',
      score,
      band,
      validCount: st.n,
      tip: ax.tips?.[band] || ''
    };
  });

  const ranked = [...axes].sort((a, b) => b.score - a.score);
  const topCode = ranked.slice(0, schema.topK ?? 3).map(a => a.id).join('-');

  let bestOutcome = null;
  if (Array.isArray(schema.outcomes) && schema.outcomes.length) {
    let bestDist = Infinity;
    for (const candidate of schema.outcomes) {
      if (candidate.vector) {
        let distSq = 0;
        for (const ax of axes) {
          const target = candidate.vector[ax.id] ?? 50;
          distSq += (ax.score - target) ** 2;
        }
        const dist = Math.sqrt(distSq);
        if (dist < bestDist) {
          bestDist = dist;
          bestOutcome = { ...candidate, distance: Math.round(dist * 10) / 10 };
        }
      }
    }
    if (!bestOutcome) {
      bestOutcome = schema.outcomes.find(o => o.code === ranked[0].id) || schema.outcomes[0];
    }
  }

  return {
    scorer: 'vector_match',
    code: bestOutcome?.code || topCode,
    topAxes: ranked.slice(0, schema.topK ?? 3).map(a => a.id),
    identity: bestOutcome,
    axes,
    freeSummary: {
      code: bestOutcome?.code || topCode,
      title: bestOutcome?.title || ranked[0].name,
      tagline: bestOutcome?.tagline || '',
      scores: Object.fromEntries(axes.map(a => [a.id, a.score]))
    },
    deepReport: {
      story: bestOutcome?.story || '',
      tips: axes.map(a => ({ axisId: a.id, name: a.name, band: a.band, tip: a.tip }))
    }
  };
}
