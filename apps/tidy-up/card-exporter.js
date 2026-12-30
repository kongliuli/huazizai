/**
 * 《随手归位》高清结果卡 / 「强迫症之神」通关证书 Canvas 导出器
 * 支持桌面端直接下载 PNG + 移动端长按 <img> 预览降级。
 */

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function wrapText(ctx, text, maxWidth) {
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

/**
 * 渲染结果卡或第 10 关「强迫症之神」荣誉证书
 * @param {object} payload { level, steps, elapsedSec, completedCount, totalLevels, isCertificate }
 * @returns {HTMLCanvasElement}
 */
export function renderResultCardCanvas(payload) {
  const {
    level,
    steps,
    elapsedSec,
    completedCount,
    totalLevels,
    isCertificate = false,
  } = payload;

  const W = 720;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. 背景色与纸感边框
  if (isCertificate) {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#fdf6e3');
    grad.addColorStop(0.5, '#f9edd0');
    grad.addColorStop(1, '#f3dfb6');
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#faf5eb');
    grad.addColorStop(1, '#f1e7d6');
    ctx.fillStyle = grad;
  }
  ctx.fillRect(0, 0, W, H);

  // 细点格背景纹理
  ctx.fillStyle = isCertificate ? 'rgba(166, 120, 42, 0.08)' : 'rgba(110, 92, 72, 0.06)';
  for (let x = 28; x < W; x += 28) {
    for (let y = 28; y < H; y += 28) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // 外双线装饰框
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 26);
  ctx.strokeStyle = isCertificate ? '#b9832c' : '#8c775f';
  ctx.lineWidth = isCertificate ? 4 : 2.5;
  ctx.stroke();

  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 20);
  ctx.strokeStyle = isCertificate ? 'rgba(185, 131, 44, 0.45)' : 'rgba(140, 119, 95, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 2. 顶栏标识
  ctx.fillStyle = isCertificate ? '#8a5d14' : '#6c5c4b';
  ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText('化自在 · 随手归位', 72, 96);

  ctx.textAlign = 'right';
  ctx.fillStyle = isCertificate ? '#b9832c' : '#b2593b';
  ctx.fillText(isCertificate ? 'ULTIMATE CERTIFICATE' : `LEVEL ${String(level.id).padStart(2, '0')} / ${totalLevels}`, W - 72, 96);
  ctx.textAlign = 'left';

  // 3. 主视觉徽章区
  const cx = W / 2;
  const cy = 265;
  ctx.beginPath();
  ctx.arc(cx, cy, 102, 0, Math.PI * 2);
  ctx.fillStyle = isCertificate ? '#fffaf0' : '#ffffff';
  ctx.fill();
  ctx.lineWidth = isCertificate ? 6 : 4;
  ctx.strokeStyle = isCertificate ? '#c99335' : '#6b9080';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = isCertificate ? '#d9a441' : '#9bb3a7';
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = 'center';
  ctx.fillStyle = isCertificate ? '#b27512' : '#416958';
  ctx.font = '800 56px -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(isCertificate ? '神' : '妥', cx, cy + 12);

  ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillStyle = isCertificate ? '#8a5d14' : '#5e5042';
  ctx.fillText(isCertificate ? '物归原位 · 极致秩序' : '整齐归位 ✓', cx, cy + 52);

  // 4. 标题与副文案
  ctx.fillStyle = '#2d241e';
  ctx.font = '800 48px -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(isCertificate ? '强迫症之神 · 荣誉证书' : `${level.title} · 已归位`, cx, 434);

  ctx.fillStyle = '#625447';
  ctx.font = '500 24px -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif';
  const desc = isCertificate
    ? '兹证明你在 75 秒无提示的搬家终极百宝箱挑战中，将 30 件五层叠压物件全部精准归位，获颁本站点最高收纳勋章。'
    : `你已完成第 ${level.id} 关「${level.title}」的全部 ${level.items.length} 件物件归位整理。`;
  const lines = wrapText(ctx, desc, W - 160);
  lines.forEach((line, i) => {
    ctx.fillText(line, cx, 488 + i * 36);
  });

  // 5. 战绩三格指标卡
  const statsY = 602;
  const cardW = 180;
  const cardH = 122;
  const gap = 22;
  const startX = (W - (cardW * 3 + gap * 2)) / 2;
  const stats = [
    { label: '整理步数', value: `${steps} 步` },
    { label: '本次用时', value: `${elapsedSec.toFixed(1)}s` },
    { label: '总通关数', value: `${completedCount} / ${totalLevels}` },
  ];

  stats.forEach((st, idx) => {
    const sx = startX + idx * (cardW + gap);
    drawRoundedRect(ctx, sx, statsY, cardW, cardH, 16);
    ctx.fillStyle = '#fffdf9';
    ctx.fill();
    ctx.strokeStyle = isCertificate ? 'rgba(185, 131, 44, 0.35)' : 'rgba(107, 144, 128, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#756657';
    ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(st.label, sx + cardW / 2, statsY + 42);

    ctx.fillStyle = isCertificate ? '#9b6511' : '#2d241e';
    ctx.font = '800 32px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(st.value, sx + cardW / 2, statsY + 90);
  });

  // 6. 机制标签条
  const tagY = 776;
  ctx.textAlign = 'center';
  ctx.fillStyle = isCertificate ? '#8a5d14' : '#5e5042';
  ctx.font = '600 21px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  const mechText = (level.mechanics || []).map((m) => `#${m}`).join('  ·  ');
  ctx.fillText(mechText, cx, tagY);

  // 7. 底部签章与日期
  ctx.strokeStyle = 'rgba(110, 92, 72, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(80, 830);
  ctx.lineTo(W - 80, 830);
  ctx.stroke();

  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#756657';
  ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText(`颁证日期：${dateStr}`, 80, 874);

  ctx.textAlign = 'right';
  ctx.fillStyle = isCertificate ? '#b27512' : '#416958';
  ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText('离线纯前端作品 · huazizai', W - 80, 874);

  return canvas;
}

/**
 * 导出 PNG：同时提供 dataURL 供移动端长按预览 <img>，并尝试触发桌面端下载
 */
export function exportResultCardPng(payload, filename = 'tidy-up-result.png') {
  const canvas = renderResultCardCanvas(payload);
  const dataUrl = canvas.toDataURL('image/png');
  let downloaded = false;
  try {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    downloaded = true;
  } catch {
    downloaded = false;
  }
  return { dataUrl, downloaded, width: canvas.width, height: canvas.height };
}
