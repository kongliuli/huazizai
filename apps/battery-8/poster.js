/**
 * Canvas 分享结果卡生成器
 * 生成暗夜 OLED 风格高清 PNG（720x1040），支持直接预览与下载。
 */

import { ENDINGS, STAGES } from './engine.js';

function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of String(text || '')) {
    const next = line + ch;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedBox(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

export function renderResultPoster(state) {
  const ending = ENDINGS[state.endingId] || ENDINGS.blackout;
  const canvas = document.createElement('canvas');
  const W = 720;
  const H = 1040;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. 深邃 OLED 背景 + 顶部光晕
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, 190, 20, W * 0.5, 220, 420);
  glow.addColorStop(0, `${ending.accent}33`);
  glow.addColorStop(0.55, `${ending.accent}0f`);
  glow.addColorStop(1, 'rgba(5, 6, 8, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 细微扫描线纹理
  ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 1);
  }

  // 外框描边
  drawRoundedBox(ctx, 24, 24, W - 48, H - 48, 28);
  ctx.strokeStyle = `${ending.accent}55`;
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. 顶部状态栏
  ctx.fillStyle = '#9ca3af';
  ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  const finalTime = state.history.length > 0 ? state.history[state.history.length - 1].time : '23:18';
  ctx.fillText(`${finalTime} · 深夜通勤电量报告`, 56, 76);

  ctx.textAlign = 'right';
  ctx.fillStyle = ending.accent;
  ctx.fillText(ending.badge, W - 56, 76);
  ctx.textAlign = 'left';

  // 3. 巨型电量仪表区
  drawRoundedBox(ctx, 52, 108, W - 104, 210, 22);
  ctx.fillStyle = '#0d1118';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 左侧大号电量百分比
  ctx.fillStyle = ending.accent;
  ctx.font = '800 104px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`${state.battery}%`, 84, 228);

  ctx.fillStyle = '#9ca3af';
  ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText(`剩余 ${state.mah} mAh / 4500 mAh`, 86, 276);

  // 右侧图形化电池槽
  const bx = 430;
  const by = 166;
  const bw = 200;
  const bh = 88;
  drawRoundedBox(ctx, bx, by, bw, bh, 16);
  ctx.strokeStyle = `${ending.accent}cc`;
  ctx.lineWidth = 4;
  ctx.stroke();
  // 电池正极头
  drawRoundedBox(ctx, bx + bw + 4, by + 26, 12, 36, 4);
  ctx.fillStyle = `${ending.accent}cc`;
  ctx.fill();
  // 8 格电量条
  const cellW = 19;
  const gap = 4;
  for (let i = 0; i < 8; i += 1) {
    const cx = bx + 10 + i * (cellW + gap);
    const cy = by + 12;
    drawRoundedBox(ctx, cx, cy, cellW, bh - 24, 4);
    ctx.fillStyle = i < state.battery ? ending.accent : 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
  }

  // 4. 结局主标题与金句
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(ending.title, 56, 384);

  ctx.fillStyle = ending.accent;
  ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif';
  const tagLines = wrapLines(ctx, ending.tagline, W - 112);
  let cursorY = 428;
  for (const line of tagLines) {
    ctx.fillText(line, 56, cursorY);
    cursorY += 34;
  }

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '400 22px -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif';
  cursorY += 12;
  const verdictLines = wrapLines(ctx, ending.verdict, W - 112);
  for (const line of verdictLines) {
    ctx.fillText(line, 56, cursorY);
    cursorY += 34;
  }

  // 5. 四宫格战绩指标
  const statsY = Math.max(574, cursorY + 18);
  const stats = [
    { label: '出发电量', value: '8%' },
    { label: '坚持路段', value: state.battery <= 0 ? `${state.history.length}/${STAGES.length} 站` : `${STAGES.length}/${STAGES.length} 站` },
    { label: '省电模式', value: state.lowPowerMode ? '已开启' : '硬扛到底' },
    { label: '离谱耗电', value: `${state.weirdScore} 点` },
  ];
  const cardW = (W - 104 - 24) / 4;
  stats.forEach((item, idx) => {
    const sx = 52 + idx * (cardW + 8);
    drawRoundedBox(ctx, sx, statsY, cardW, 92, 14);
    ctx.fillStyle = '#111621';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 17px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(item.label, sx + 14, statsY + 32);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(item.value, sx + 14, statsY + 68);
  });

  // 6. 夜归耗电日志
  const logTop = statsY + 116;
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('COMMUTE DRAIN LOG · 本局关键耗电轨迹', 56, logTop);

  let rowY = logTop + 34;
  const rows = state.history.slice(0, 6);
  rows.forEach((entry) => {
    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(entry.time, 56, rowY);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 19px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    const label = `${entry.location} · ${entry.actionTag}`;
    ctx.fillText(label, 128, rowY);

    ctx.textAlign = 'right';
    ctx.fillStyle = entry.drain >= 2 ? '#fb7185' : entry.drain === 0 ? '#4ade80' : '#fbbf24';
    ctx.font = '700 19px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`-${entry.drain}% → ${entry.batteryAfter}%`, W - 56, rowY);
    ctx.textAlign = 'left';

    rowY += 34;
  });

  // 7. 底部落款
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(56, H - 88, W - 112, 1);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 17px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText('《你的手机电量还能撑多久》 · 化自在', 56, H - 52);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('OFFLINE HTML5', W - 56, H - 52);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}
