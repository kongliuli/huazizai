function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderSplitBarsHtml(axes, options = {}) {
  const showTips = options.showTips !== false;
  return axes
    .map(ax => {
      const isBipolar = ax.rightPct !== undefined;
      const rightPct = isBipolar ? ax.rightPct : ax.score;
      const leftPct = rightPct === null ? null : 100 - rightPct;
      const enough = rightPct !== null;
      const badge = !enough
        ? '待观察'
        : isBipolar
          ? rightPct === 50
            ? '两边均衡'
            : Math.abs(rightPct - 50) <= 10
              ? '两边接近'
              : `偏向${rightPct > 50 ? ax.rightLabel : ax.leftLabel}`
          : `${rightPct}%`;

      const bar = enough
        ? `<div class="ae-pair"><span>${escapeHtml(ax.leftLabel || '低')} <b>${leftPct}%</b></span><span><b>${rightPct}%</b> ${escapeHtml(ax.rightLabel || '高')}</span></div>
<div class="ae-split-bar" aria-hidden="true" style="--ae-left:${leftPct}%"></div>`
        : '';

      const tip = showTips && ax.tip ? `<p class="ae-tip">${escapeHtml(ax.tip)}</p>` : '';
      return `<div class="ae-trait"><div class="ae-trait-head"><b>${escapeHtml(ax.name)}</b><small>${escapeHtml(badge)}</small></div>${bar}${tip}</div>`;
    })
    .join('\n');
}
