export function scoreBipolarCode(schema, answers, context = {}) {
  const scale = schema.scale || { min: -3, max: 3 };
  const halfSpan = (scale.max - scale.min) / 2;
  const center = (scale.max + scale.min) / 2;
  const minValid = schema.minValidPerAxis ?? 2;
  const byId = new Map(schema.items.map(it => [it.id, it]));
  const seen = new Set();

  const stats = new Map(
    schema.axes.map(ax => [ax.id, { axis: ax, weightedSum: 0, weightAbs: 0, n: 0, firstPole: undefined }])
  );
  const evidencePool = [];

  for (const { id, value } of answers) {
    const item = byId.get(id);
    if (!item || seen.has(id)) continue;
    seen.add(id);
    if (value === 'skip' || value === null || value === undefined) continue;
    if (typeof value !== 'number' || Number.isNaN(value) || value < scale.min || value > scale.max) continue;

    const centered = value - center; // symmetric around 0
    for (const [axisId, weight] of Object.entries(item.weights)) {
      const st = stats.get(axisId);
      if (!st || !weight) continue;
      st.n += 1;
      st.weightedSum += centered * weight;
      st.weightAbs += Math.abs(weight);
      if (centered !== 0 && st.firstPole === undefined) {
        st.firstPole = centered * weight > 0 ? 'right' : 'left';
      }
      if (Math.abs(centered) > 0) {
        evidencePool.push({
          axisId,
          itemId: item.id,
          prompt: item.prompt,
          strength: Math.abs(centered * weight),
          pole: centered * weight > 0 ? 'right' : 'left'
        });
      }
    }
  }

  let recommended = false;
  const fallbackMap = (context.fallback && schema.fallbacks?.[context.fallback]) || schema.fallback || {};

  const axes = schema.axes.map(ax => {
    const st = stats.get(ax.id);
    const enough = st.n >= minValid && st.weightAbs > 0;
    const rightPct = enough
      ? Math.max(0, Math.min(100, Math.round(50 + (50 * st.weightedSum) / (halfSpan * st.weightAbs))))
      : null;
    const leftPct = rightPct === null ? null : 100 - rightPct;

    let pole;
    if (enough && st.weightedSum !== 0) {
      pole = st.weightedSum > 0 ? 'right' : 'left';
    } else {
      if ((ax.role || 'primary') === 'primary') recommended = true;
      pole = st.firstPole ?? fallbackMap[ax.id] ?? ax.defaultPole ?? 'left';
    }

    const codeChar = pole === 'right' ? (ax.rightCode ?? '1') : (ax.leftCode ?? '0');
    const band = !enough
      ? 'insufficient'
      : rightPct === 50
        ? 'balanced'
        : rightPct > 60
          ? 'right'
          : rightPct < 40
            ? 'left'
            : 'near';

    return {
      id: ax.id,
      name: ax.name,
      role: ax.role || 'primary',
      leftLabel: ax.leftLabel,
      rightLabel: ax.rightLabel,
      leftPct,
      rightPct,
      dominant: rightPct === null ? null : rightPct === 50 ? 'balanced' : rightPct > 50 ? 'right' : 'left',
      pole,
      codeChar,
      band,
      validCount: st.n,
      tip: ax.tips?.[band] ?? ax.tips?.[pole] ?? ''
    };
  });

  const primaryCode = axes.filter(a => a.role === 'primary').map(a => a.codeChar).join('');
  const modifierCode = axes.filter(a => a.role === 'modifier').map(a => a.codeChar).join('');
  const fullCode = modifierCode ? `${primaryCode}-${modifierCode}` : primaryCode;

  const outcome =
    schema.outcomes?.find(o => o.code === fullCode) ||
    schema.outcomes?.find(o => o.code === primaryCode) ||
    schema.outcomes?.[0] ||
    null;

  const evidence = [];
  const usedAxes = new Set();
  for (const ev of evidencePool.sort((a, b) => b.strength - a.strength)) {
    if (usedAxes.has(ev.axisId)) continue;
    usedAxes.add(ev.axisId);
    evidence.push(ev.prompt);
    if (evidence.length >= (schema.evidenceLimit ?? 2)) break;
  }

  return {
    scorer: 'bipolar_code',
    code: fullCode,
    primaryCode,
    modifierCode,
    recommended,
    identity: outcome,
    axes,
    evidence,
    freeSummary: {
      code: fullCode,
      title: outcome?.title || fullCode,
      tagline: outcome?.tagline || '',
      axes: axes.map(a => ({ id: a.id, name: a.name, rightPct: a.rightPct, leftPct: a.leftPct }))
    },
    deepReport: {
      story: outcome?.story || '',
      quote: outcome?.quote || '',
      tips: axes.map(a => ({ axisId: a.id, name: a.name, band: a.band, tip: a.tip }))
    }
  };
}
