function escapeXml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderRadarSvg(axes, options = {}) {
  const list = axes.slice(0, options.maxAxes ?? axes.length);
  const count = list.length;
  if (count < 3) throw new Error('Radar SVG requires at least 3 axes');

  const cx = 180;
  const cy = 160;
  const maxR = 102;
  const labelR = 132;
  const gradId = options.gradientId || 'ae-radar-glow';

  const point = (i, r) => {
    const angle = (i * 2 * Math.PI) / count;
    return [cx + r * Math.sin(angle), cy - r * Math.cos(angle)].map(v => Number(v.toFixed(2)));
  };

  const nodes = list.map((ax, i) => {
    const raw = ax.rightPct !== undefined ? ax.rightPct : ax.score;
    if (raw === null || raw === undefined) {
      return { label: ax.name, display: '待观察', xy: null };
    }
    const isBipolar = ax.rightPct !== undefined;
    const strength = isBipolar ? Math.max(raw, 100 - raw) : raw;
    const label = !isBipolar
      ? ax.name
      : raw === 50
        ? ax.name
        : raw > 50
          ? ax.rightLabel
          : ax.leftLabel;
    const display = isBipolar && raw === 50 ? '均衡 50%' : `${strength}%`;
    return { label, display, xy: point(i, (strength / 100) * maxR) };
  });

  const rings = [25, 50, 75, 100]
    .map(r => {
      const pts = list.map((_, i) => point(i, (r / 100) * maxR).join(',')).join(' ');
      return `<polygon points="${pts}" stroke-opacity="${r === 100 ? 0.55 : 0.25}"/>`;
    })
    .join('');

  const spokes = list
    .map((_, i) => `<path d="M${cx} ${cy} L${point(i, maxR).join(' ')}"/>`)
    .join('');

  const area = nodes.every(n => n.xy)
    ? `<polygon points="${nodes.map(n => n.xy.join(',')).join(' ')}" fill="url(#${escapeXml(gradId)})"/>`
    : nodes
        .map((n, i) => {
          const next = nodes[(i + 1) % count];
          return n.xy && next.xy ? `<path d="M${n.xy.join(' ')} L${next.xy.join(' ')}"/>` : '';
        })
        .join('');

  const dots = nodes
    .map(n =>
      n.xy
        ? `<circle cx="${n.xy[0]}" cy="${n.xy[1]}" r="4.5" fill="var(--accent, #ffda97)" stroke="var(--surface-card, #182b49)" stroke-width="1.8"/>`
        : ''
    )
    .join('');

  const texts = nodes
    .map((n, i) => {
      const [x, y] = point(i, labelR);
      return `<text x="${x}" y="${y}">${escapeXml(n.label)}<tspan x="${x}" dy="19" fill="var(--accent, #ffda97)" font-weight="700">${escapeXml(n.display)}</tspan></text>`;
    })
    .join('');

  const aria = escapeXml(nodes.map(n => `${n.label} ${n.display}`).join('，'));
  return `<svg class="ae-radar" viewBox="0 0 360 330" role="img" aria-label="${aria}">
  <defs><linearGradient id="${escapeXml(gradId)}" x2="0.4" y2="1"><stop stop-color="var(--accent-soft, #65e8cf)" stop-opacity=".55"/><stop offset="1" stop-color="var(--accent, #afa0fa)" stop-opacity=".38"/></linearGradient></defs>
  <g stroke="var(--ink-muted, #9bb9e2)" fill="none">${rings}<g opacity=".3">${spokes}</g></g>
  <g stroke="var(--accent-soft, #89eddb)" stroke-width="2.4" fill="none" stroke-linejoin="round">${area}</g>
  ${dots}
  <g fill="var(--ink-main, #edf4ff)" font-size="14" text-anchor="middle">${texts}</g>
</svg>`;
}
