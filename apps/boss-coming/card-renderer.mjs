import { TASK_IDS, TASK_LABELS } from './game-core.mjs';

function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of text) {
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
 * Render a 720x960 shareable comic result poster card onto a Canvas element.
 */
export function renderResultCard(canvas, summary) {
  if (!canvas) return;
  const W = 720;
  const H = 960;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { ending } = summary;
  const isCaught = ending.id === 'caught';

  // Background warm sunset paper
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (isCaught) {
    bg.addColorStop(0, '#fff0e6');
    bg.addColorStop(1, '#f7d5c4');
  } else {
    bg.addColorStop(0, '#fff8eb');
    bg.addColorStop(1, '#f7e2be');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle halftone dots top-right
  ctx.fillStyle = 'rgba(42, 26, 18, 0.055)';
  for (let y = 32; y < 220; y += 20) {
    for (let x = 440; x < 690; x += 20) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer comic card frame
  ctx.fillStyle = '#fffdf7';
  ctx.strokeStyle = '#1f1714';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(36, 36, W - 72, H - 72, 26);
  ctx.fill();
  ctx.stroke();

  // Header ribbon
  ctx.fillStyle = '#2c1f19';
  ctx.beginPath();
  ctx.roundRect(64, 64, W - 128, 72, 16);
  ctx.fill();

  ctx.fillStyle = '#ffcb6b';
  ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('《老板来了》· 工位伪装战绩卡', 92, 101);

  // Stamp badge (tilted comic seal)
  ctx.save();
  ctx.translate(540, 224);
  ctx.rotate(-0.14);
  ctx.fillStyle = ending.badgeColor;
  ctx.strokeStyle = '#1f1714';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-102, -32, 204, 64, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fffdf7';
  ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ending.stamp, 0, 2);
  ctx.restore();

  // Ending title
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1f1714';
  ctx.font = '900 58px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(ending.title, 72, 232);

  // Subtitle wrapped
  ctx.fillStyle = '#4c382c';
  ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif';
  const subLines = wrapLines(ctx, ending.subtitle, 560);
  subLines.forEach((line, idx) => {
    ctx.fillText(line, 72, 296 + idx * 36);
  });

  // Stats strip (3 boxes)
  const statY = 394;
  const stats = [
    { label: '伪装评分', value: `${summary.score}`, unit: '/100' },
    { label: isCaught ? '本局用时' : '剩余时间', value: isCaught ? `${summary.usedSec}s` : `${summary.remainingSec}s`, unit: '' },
    { label: '完成项目', value: `${summary.doneCount}/${summary.totalTasks}`, unit: '' },
  ];

  stats.forEach((item, idx) => {
    const bx = 72 + idx * 196;
    ctx.fillStyle = '#f9eed9';
    ctx.strokeStyle = '#1f1714';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(bx, statY, 180, 118, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6c513e';
    ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(item.label, bx + 20, statY + 34);

    ctx.fillStyle = ending.badgeColor;
    ctx.font = '900 40px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${item.value}${item.unit}`, bx + 20, statY + 84);
  });

  // 4-item checklist panel
  const listY = 544;
  ctx.fillStyle = '#fff7e8';
  ctx.strokeStyle = '#1f1714';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(72, listY, W - 144, 212, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2c1f19';
  ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('工位清点清单', 96, listY + 36);

  TASK_IDS.forEach((id, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 96 + col * 276;
    const y = listY + 86 + row * 64;
    const done = Boolean(summary.tasks[id]);

    ctx.fillStyle = done ? '#1b8a5a' : '#c83226';
    ctx.beginPath();
    ctx.roundRect(x, y - 18, 36, 36, 10);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : '✕', x + 18, y + 1);

    ctx.textAlign = 'left';
    ctx.fillStyle = done ? '#1f1714' : '#9c2d23';
    ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(TASK_LABELS[id], x + 48, y + 1);
  });

  // Comic quote banner at bottom
  ctx.fillStyle = '#2c1f19';
  ctx.beginPath();
  ctx.roundRect(72, 786, W - 144, 80, 16);
  ctx.fill();

  ctx.fillStyle = '#ffdf9e';
  ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`「${ending.quote}」`, W / 2, 828);

  // Footer
  ctx.fillStyle = '#7c624e';
  ctx.font = '18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('化自在 · 轻量互动小游戏 · 仅限职场幽默娱乐', W / 2, 896);
}
