export function scoreQuadrant2D(schema, answers) {
  if (schema.axes.length < 2) throw new Error('quadrant_2d requires at least 2 axes');
  const scale = schema.scale || { min: 1, max: 7 };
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
    const threshold = ax.threshold ?? 50;
    return {
      id: ax.id,
      name: ax.name,
      leftLabel: ax.leftLabel || `低${ax.name}`,
      rightLabel: ax.rightLabel || `高${ax.name}`,
      score,
      high: score >= threshold,
      validCount: st.n
    };
  });

  const [xAxis, yAxis] = axes;
  const code = `${xAxis.high ? 'H' : 'L'}${yAxis.high ? 'H' : 'L'}`;
  const outcome = schema.outcomes?.find(o => o.code === code) || schema.outcomes?.[0] || null;

  return {
    scorer: 'quadrant_2d',
    code,
    coordinates: { x: xAxis.score, y: yAxis.score, xAxisId: xAxis.id, yAxisId: yAxis.id },
    identity: outcome,
    axes,
    freeSummary: {
      code,
      title: outcome?.title || code,
      tagline: outcome?.tagline || '',
      coordinates: { x: xAxis.score, y: yAxis.score }
    },
    deepReport: {
      story: outcome?.story || '',
      tips: outcome?.tips || []
    }
  };
}
