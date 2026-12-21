/**
 * @pet-kit/artifact-exporter
 * 纯原生零依赖排版导出引擎：中文逐字折行与省略号截断、自适应多列防溢出网格、
 * Canvas roundRect polyfill、防 XSS 离线纪念册 HTML（A4/A5 分页）与海报渲染器。
 */

const HTML_ESCAPE_MAP = Object.freeze({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})

const SAFE_IMAGE_URL_RE = /^(?:data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);|https?:\/\/|blob:|\/(?!\/))/i

/**
 * HTML 特殊字符全量转义（防 XSS）。
 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch])
}

/**
 * 校验图片 URL 是否属于安全协议，防止 javascript: 等注入。
 */
export function sanitizeImageUrl(url) {
  if (typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (!trimmed) return ''
  return SAFE_IMAGE_URL_RE.test(trimmed) ? trimmed : ''
}

/**
 * 中文逐字按宽折行 + 省略号截断（通过注入 measureFn 实现无 DOM 纯 Node 测试）。
 * 支持显式换行符 \n 与 Unicode 码点安全切分（不撕裂 emoji/代理对）。
 */
export function wrapLines(measureFn, text, maxWidth, maxLines = Infinity, options = {}) {
  if (typeof measureFn !== 'function') {
    throw new TypeError('wrapLines requires a measureFn(text) => width function')
  }
  const ellipsis = options.ellipsis ?? '…'
  const raw = String(text ?? '')
  if (!raw || maxLines <= 0) return []
  if (!(maxWidth > 0)) return []

  const paragraphs = raw.replace(/\r\n?/g, '\n').split('\n')
  const allLines = []

  for (const para of paragraphs) {
    const chars = Array.from(para)
    if (!chars.length) {
      allLines.push('')
      continue
    }
    let current = ''
    for (const ch of chars) {
      const candidate = current + ch
      if (current && measureFn(candidate) > maxWidth) {
        allLines.push(current)
        current = ch
      } else {
        current = candidate
      }
    }
    if (current) allLines.push(current)
  }

  if (allLines.length <= maxLines) {
    return allLines
  }

  const kept = allLines.slice(0, maxLines)
  const lastChars = Array.from(kept[maxLines - 1])
  while (lastChars.length > 0 && measureFn(lastChars.join('') + ellipsis) > maxWidth) {
    lastChars.pop()
  }
  kept[maxLines - 1] = lastChars.join('') + ellipsis
  return kept
}

/**
 * 自适应多列行高防溢出网格排版算法。
 * 自定义项独占整行（1 列），预设条目超过阈值自动切为 3 列，确保所有单元格严格落入 bounds.maxY 内。
 */
export function computeGridLayout(itemsCount, customCount = 0, bounds = {}) {
  const safeItems = Math.max(0, Math.floor(Number(itemsCount) || 0))
  const safeCustom = Math.max(0, Math.floor(Number(customCount) || 0))

  const x = bounds.x ?? 92
  const y = bounds.y ?? 594
  const width = bounds.width ?? 896
  const maxY = bounds.maxY ?? 1320
  const gapX = bounds.gapX ?? 12
  const gapY = bounds.gapY ?? 4
  const maxPitch = bounds.maxPitch ?? 80
  const minFontSize = bounds.minFontSize ?? 12
  const maxFontSize = bounds.maxFontSize ?? 30
  const threeColThreshold = bounds.threeColThreshold ?? 12

  const totalCount = safeItems + safeCustom
  if (totalCount === 0) {
    return {
      cols: 1,
      rows: 0,
      pitch: 0,
      fontSize: maxFontSize,
      cells: [],
      bottomY: y,
      overflow: false
    }
  }

  const cols = safeItems === 0 ? 1 : safeItems > threeColThreshold ? 3 : 2
  const itemRows = Math.ceil(safeItems / cols)
  const rows = safeCustom + itemRows
  const availableHeight = Math.max(0, maxY - y)
  const pitch = rows > 0 ? Math.min(maxPitch, availableHeight / rows) : 0
  const cellHeight = Math.max(1, pitch - gapY)
  const fontSize = Math.max(
    minFontSize,
    Math.min(maxFontSize, Math.floor(pitch * 0.78), Math.max(minFontSize, Math.floor(cellHeight * 0.82)))
  )

  const cells = []

  for (let i = 0; i < safeCustom; i++) {
    const cy = y + i * pitch
    cells.push({
      kind: 'custom',
      index: i,
      row: i,
      col: 0,
      columns: 1,
      x,
      y: cy,
      width,
      height: Math.min(cellHeight, Math.max(0, maxY - cy))
    })
  }

  const colSpan = (width + gapX) / cols
  const colWidth = colSpan - gapX

  for (let i = 0; i < safeItems; i++) {
    const row = safeCustom + Math.floor(i / cols)
    const col = i % cols
    const cx = x + col * colSpan
    const cy = y + row * pitch
    cells.push({
      kind: 'item',
      index: i,
      row,
      col,
      columns: cols,
      x: cx,
      y: cy,
      width: colWidth,
      height: Math.min(cellHeight, Math.max(0, maxY - cy))
    })
  }

  const bottomY = cells.reduce((max, c) => Math.max(max, c.y + c.height), y)
  return {
    cols,
    rows,
    pitch,
    fontSize,
    cells,
    bottomY,
    overflow: bottomY > maxY + 1e-6
  }
}

/**
 * 为老版本浏览器 CanvasRenderingContext2D.prototype 安装符合规范的 roundRect polyfill。
 * 若已存在原生实现则保持不变（幂等）。
 */
export function installRoundRectPolyfill(proto = globalThis.CanvasRenderingContext2D?.prototype) {
  if (!proto || typeof proto !== 'object') {
    return { installed: false }
  }
  if (typeof proto.roundRect === 'function') {
    return { installed: false }
  }

  Object.defineProperty(proto, 'roundRect', {
    configurable: true,
    writable: true,
    value: function roundRect(x, y, w, h, radii = 0) {
      const raw = Array.isArray(radii) ? radii : [radii]
      const r = raw.map((v) =>
        typeof v === 'number' ? v : Math.min(Number(v?.x) || 0, Number(v?.y) || 0)
      )
      if (!r.length || r.length > 4 || r.some((v) => !Number.isFinite(v) || v < 0)) {
        throw new RangeError('Invalid radius')
      }
      let [a, b = a, c = a, d = b] = r
      if (w < 0) {
        x += w
        w = -w
        ;[a, b, c, d] = [b, a, d, c]
      }
      if (h < 0) {
        y += h
        h = -h
        ;[a, b, c, d] = [d, c, b, a]
      }
      const m = Math.min(
        1,
        w / (a + b || 1),
        w / (c + d || 1),
        h / (a + d || 1),
        h / (b + c || 1)
      )
      a *= m
      b *= m
      c *= m
      d *= m

      this.moveTo(x + a, y)
      this.arcTo(x + w, y, x + w, y + h, b)
      this.arcTo(x + w, y + h, x, y + h, c)
      this.arcTo(x, y + h, x, y, d)
      this.arcTo(x, y, x + w, y, a)
      this.closePath()
      this.moveTo(x, y)
    }
  })

  return { installed: true }
}

/**
 * 构建自包含、零外部依赖、防 XSS、内置 A4/A5 打印分页规则的离线纪念册 HTML。
 */
export function buildStandaloneHtml(spec = {}) {
  const lang = escapeHtml(spec.lang || 'zh-CN')
  const docTitle = escapeHtml(spec.title || '成长纪念册')
  const brand = escapeHtml(spec.brand || '爪印俱乐部　／　成长纪念册')
  const heading = escapeHtml(spec.heading || spec.title || '我们一起长大')
  const meta = spec.meta ? escapeHtml(spec.meta) : ''
  const coverUrl = sanitizeImageUrl(spec.coverImage || '')
  const coverAlt = escapeHtml(spec.coverAlt || '成长纪念册封面')
  const versionAttr = spec.version !== undefined && spec.version !== null
    ? ` data-version="${escapeHtml(spec.version)}"`
    : ''

  const normalizedPageSize = String(spec.pageSize || 'A4').toUpperCase() === 'A5' ? 'A5' : 'A4'
  const pageMargin = escapeHtml(spec.pageMargin || (normalizedPageSize === 'A5' ? '12mm' : '18mm'))
  const printImgMaxHeight = normalizedPageSize === 'A5' ? '105mm' : '173mm'

  const theme = {
    bg: spec.theme?.bg || '#f5ecdb',
    paper: spec.theme?.paper || '#fffaf0',
    ink: spec.theme?.ink || '#38291d',
    accent: spec.theme?.accent || '#914220',
    border: spec.theme?.border || '#c89569'
  }

  const sections = []
  if (Array.isArray(spec.sections)) {
    sections.push(...spec.sections)
  } else {
    if (Array.isArray(spec.milestones) && spec.milestones.length) {
      sections.push({
        title: spec.milestonesTitle || '那些值得记住的日子',
        kind: 'timeline',
        items: spec.milestones
      })
    }
    if (Array.isArray(spec.badges) && spec.badges.length) {
      sections.push({
        title: spec.badgesTitle || `快乐爪印 · ${spec.badges.length}`,
        kind: 'badges',
        items: spec.badges
      })
    }
  }

  const sectionHtml = sections
    .map((sec) => {
      const secTitle = sec.title ? `<h2>${escapeHtml(sec.title)}</h2>` : ''
      const items = Array.isArray(sec.items) ? sec.items : []
      if (sec.kind === 'timeline') {
        const body = items
          .map(
            (item) =>
              `<article><time>${escapeHtml(item?.date ?? '')}</time><p>${escapeHtml(item?.text ?? '')}</p></article>`
          )
          .join('')
        return `<section>${secTitle}${body}</section>`
      }
      if (sec.kind === 'badges') {
        const body = items
          .map((badge) => `<span class="badge">${escapeHtml(badge)}</span>`)
          .join('')
        return `<section>${secTitle}<div class="badges">${body}</div></section>`
      }
      const body = items
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('')
      return `<section>${secTitle}${body}</section>`
    })
    .join('')

  const coverHtml = coverUrl
    ? `<img src="${escapeHtml(coverUrl)}" alt="${coverAlt}">`
    : ''

  const css = [
    '*{box-sizing:border-box}',
    `body{margin:0;background:${theme.bg};color:${theme.ink};font:17px/1.65 "PingFang SC","Hiragino Sans GB",sans-serif}`,
    `main{max-width:720px;margin:auto;background:${theme.paper};padding:7%;overflow-wrap:anywhere}`,
    `small,time{letter-spacing:2px;color:${theme.accent};font-size:14px}`,
    'h1,h2{font-family:"Songti SC",SimSun,serif;line-height:1.25}',
    'h1{font-size:clamp(30px,8vw,56px);margin:20px 0}',
    'img{width:100%;max-height:490px;object-fit:contain;background:#efe3d0;border-radius:120px 120px 6px 6px}',
    `h2{margin-top:36px;border-top:1px solid ${theme.border};padding-top:24px;break-after:avoid}`,
    `article{padding:0 0 18px 18px;border-left:2px solid ${theme.border};break-inside:avoid}`,
    'article p{margin:4px 0 0}',
    'time{display:block}',
    `span.badge{display:inline-block;max-width:100%;border:1px solid ${theme.border};border-radius:22px;padding:4px 14px;margin:4px;break-inside:avoid}`,
    `@page{size:${normalizedPageSize};margin:${pageMargin}}`,
    `@media print{main,body{padding:0;background:#ffffff}header{break-inside:avoid}header:not(:last-child){break-after:page}img{max-height:${printImgMaxHeight}}article{padding-bottom:9mm}time{font-size:13pt}span.badge{margin:6px;padding:7px 14px}}`
  ].join('\n')

  return [
    '<!doctype html>',
    `<html${versionAttr} lang="${lang}">`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    `<title>${docTitle}</title>`,
    `<style>\n${css}\n</style>`,
    '</head>',
    '<body>',
    '<main>',
    '<header>',
    `<small>${brand}</small>`,
    `<h1>${heading}</h1>`,
    meta ? `<p>${meta}</p>` : '',
    coverHtml,
    '</header>',
    sectionHtml,
    '</main>',
    '</body>',
    '</html>'
  ]
    .filter(Boolean)
    .join('\n')
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const srcW = img.naturalWidth || img.width
  const srcH = img.naturalHeight || img.height
  if (!(srcW > 0 && srcH > 0)) return
  const ratio = Math.max(w / srcW, h / srcH)
  const sw = w / ratio
  const sh = h / ratio
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.drawImage(img, (srcW - sw) / 2, (srcH - sh) / 2, sw, sh, x, y, w, h)
  ctx.restore()
}

/**
 * 在 Canvas 上渲染装帧海报（自动兼容 mock canvas，便于纯 Node 单测）。
 */
export function renderPoster(canvas, spec = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    throw new TypeError('renderPoster requires a canvas with getContext("2d")')
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context')
  }

  const proto = Object.getPrototypeOf(ctx)
  if (proto && proto !== Object.prototype) {
    installRoundRectPolyfill(proto)
  }

  const W = spec.width ?? (canvas.width || 1080)
  const H = spec.height ?? (canvas.height || 1440)
  canvas.width = W
  canvas.height = H

  const bg = spec.theme?.bg || '#efe6d5'
  const paper = spec.theme?.paper || '#fffdf8'
  const ink = spec.theme?.ink || '#2b211b'
  const sub = spec.theme?.sub || 'rgba(43,33,27,.74)'
  const accent = spec.theme?.accent || '#b55834'

  // 背景与双线装帧框
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = paper
  ctx.fillRect(42, 42, W - 84, H - 84)
  ctx.strokeStyle = 'rgba(40,34,26,.16)'
  ctx.lineWidth = 2
  ctx.strokeRect(58, 58, W - 116, H - 116)
  ctx.strokeStyle = 'rgba(40,34,26,.08)'
  ctx.lineWidth = 1
  ctx.strokeRect(68, 68, W - 136, H - 136)

  // 封面图或占位块
  if (spec.coverImage) {
    drawCoverImage(ctx, spec.coverImage, 92, 98, 320, 410)
    ctx.strokeStyle = 'rgba(40,34,26,.18)'
    ctx.lineWidth = 2
    ctx.strokeRect(92, 98, 320, 410)
  } else {
    ctx.fillStyle = '#eee7d8'
    ctx.fillRect(92, 98, 320, 410)
  }

  const measure = (text) =>
    typeof ctx.measureText === 'function' ? ctx.measureText(text).width : Array.from(text).length * 24

  const tx = 456
  ctx.fillStyle = accent
  ctx.font = '600 26px "PingFang SC","Hiragino Sans GB",sans-serif'
  ctx.fillText(spec.brand || '爪印俱乐部', tx, 146, 520)

  ctx.fillStyle = ink
  ctx.font = '700 62px "Songti SC",SimSun,serif'
  const titleLines = wrapLines(measure, spec.title || '宠物纪念册', 520, 2)
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, tx, 224 + idx * 72, 520)
  })

  const lineY = 256 + (titleLines.length - 1) * 72
  ctx.fillStyle = accent
  ctx.fillRect(tx, lineY, 68, 4)

  ctx.fillStyle = ink
  ctx.font = '600 32px "PingFang SC","Hiragino Sans GB",sans-serif'
  if (spec.rankText) {
    ctx.fillText(spec.rankText, tx, lineY + 62, 520)
  }

  ctx.fillStyle = sub
  ctx.font = '500 28px "PingFang SC","Hiragino Sans GB",sans-serif'
  if (spec.subtitle) {
    ctx.fillText(spec.subtitle, tx, lineY + 116, 520)
  }
  if (spec.summaryText) {
    ctx.fillText(spec.summaryText, tx, lineY + 162, 520)
  }

  // 右下角印章
  if (spec.seal !== false) {
    ctx.save()
    ctx.strokeStyle = accent
    ctx.lineWidth = 3
    ctx.strokeRect(W - 190, 420, 84, 84)
    ctx.fillStyle = accent
    ctx.font = '700 28px "Songti SC",SimSun,serif'
    ctx.textAlign = 'center'
    ctx.fillText(spec.sealText || '爪', W - 148, 472)
    ctx.restore()
  }

  // 分隔线
  ctx.strokeStyle = 'rgba(40,34,26,.14)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(92, 548)
  ctx.lineTo(W - 92, 548)
  ctx.stroke()

  // 照片条
  let gridStartY = 594
  const photos = Array.isArray(spec.photos) ? spec.photos : []
  if (photos.length) {
    const gap = 16
    const pw = (W - 184 - gap * (photos.length - 1)) / photos.length
    const ph = 260
    photos.forEach((im, i) => {
      const px = 92 + i * (pw + gap)
      drawCoverImage(ctx, im, px, gridStartY - 18, pw, ph)
      ctx.strokeStyle = 'rgba(40,34,26,.15)'
      ctx.lineWidth = 2
      ctx.strokeRect(px, gridStartY - 18, pw, ph)
    })
    gridStartY += ph + 24
  }

  // 自适应防溢出网格
  const items = Array.isArray(spec.items) ? spec.items : []
  const custom = Array.isArray(spec.custom) ? spec.custom : []
  const layout = computeGridLayout(items.length, custom.length, {
    x: 92,
    y: gridStartY - 12,
    width: W - 184,
    maxY: H - 120
  })

  if (!layout.cells.length) {
    ctx.fillStyle = sub
    ctx.font = '400 30px "Songti SC",SimSun,serif'
    ctx.fillText(spec.emptyHint || '点选条目后，这里会实时为你排版落印。', 96, gridStartY + 40)
  } else {
    for (const cell of layout.cells) {
      const label = cell.kind === 'custom' ? custom[cell.index] : items[cell.index]
      ctx.fillStyle = cell.columns === 1 ? 'rgba(181,88,52,.14)' : 'rgba(181,88,52,.06)'
      ctx.fillRect(cell.x, cell.y, cell.width, cell.height)
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(cell.x + 16, cell.y + cell.height / 2, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = ink
      ctx.font = `600 ${layout.fontSize}px "PingFang SC","Hiragino Sans GB",sans-serif`
      ctx.fillText(String(label ?? ''), cell.x + 30, cell.y + cell.height / 2 + layout.fontSize * 0.34, cell.width - 40)
    }
  }

  // 页脚
  ctx.fillStyle = sub
  ctx.font = '500 26px "PingFang SC","Hiragino Sans GB",sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(spec.footerLeft || '化自在 · 生活纪念册', 92, H - 94)
  ctx.textAlign = 'right'
  ctx.fillText(spec.footerRight || new Date().toISOString().slice(0, 10), W - 92, H - 94)
  ctx.textAlign = 'left'

  return { width: W, height: H, layout }
}

/**
 * 渲染互动群聊/文字剧 1080x1440 结果卡（复用 wrapLines，支持 stats 指标渲染与主题注入）。
 */
export function renderChatEndingCard(canvas, spec = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    throw new TypeError('renderChatEndingCard requires a canvas with getContext("2d")');
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to acquire 2D rendering context');

  const W = spec.width ?? 1080;
  const H = spec.height ?? 1440;
  canvas.width = W;
  canvas.height = H;
  if (typeof ctx.save === 'function') ctx.save();
  if (typeof ctx.scale === 'function') ctx.scale(W / 900, H / 1200);

  const badge = spec.badge || 'R';
  const color = spec.color || (badge === 'SSR' ? '#436844' : badge === 'SR' ? '#4261a4' : '#8657a3');
  const brand = spec.brand || '互动故事 / 本局结局';
  const title = spec.title || '故事结局';
  const bodyLines = Array.isArray(spec.bodyLines) ? spec.bodyLines : [];
  const stats = Array.isArray(spec.stats) ? spec.stats : [];
  const route = Array.isArray(spec.route) ? spec.route : [];
  const summary = spec.summary || bodyLines[0] || '';
  const cta = spec.cta || '你会做同样的选择吗？';
  const footerTitle = spec.footerTitle || '虚构互动故事 · 结局由选择决定';
  const footerNote = spec.footerNote || '仅供娱乐，不构成现实决策建议';

  const measure = (text) =>
    typeof ctx.measureText === 'function' ? ctx.measureText(text).width : Array.from(text).length * 24;

  ctx.fillStyle = spec.bg || '#f3f1f7';
  ctx.fillRect(0, 0, 900, 1200);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 900, 18);

  ctx.fillStyle = '#62616b';
  ctx.font = '24px "PingFang SC","Hiragino Sans GB",sans-serif';
  ctx.fillText(brand, 56, 76);

  ctx.fillStyle = color;
  ctx.fillRect(56, 112, 150, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px "PingFang SC","Hiragino Sans GB",sans-serif';
  ctx.fillText(`${badge} 结局`, 78, 149);

  ctx.fillStyle = '#242531';
  ctx.font = 'bold 62px "PingFang SC","Hiragino Sans GB",sans-serif';
  let y = 244;
  for (const line of wrapLines(measure, title, 780, 2)) {
    ctx.fillText(line, 56, y);
    y += 80;
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(56, 400, 788, 270);
  ctx.fillStyle = color;
  ctx.font = 'bold 29px "PingFang SC","Hiragino Sans GB",sans-serif';
  ctx.fillText(spec.resultHeading || '本局结果', 84, 447);

  ctx.fillStyle = '#343442';
  ctx.font = '29px "PingFang SC","Hiragino Sans GB",sans-serif';
  let by = 497;
  for (const text of [summary, bodyLines[1]].filter(Boolean)) {
    const maxL = text === summary ? 3 : 2;
    for (const line of wrapLines(measure, text, 728, maxL)) {
      ctx.fillText(line, 84, by);
      by += 39;
    }
    by += 14;
  }

  // 修复原版 stats 参数未渲染问题：紧凑展示最多 3 项指标
  if (stats.length) {
    ctx.font = '22px "PingFang SC","Hiragino Sans GB",sans-serif';
    ctx.fillStyle = '#5a5968';
    const statText = stats.slice(0, 3).map((s) => `${s.label}: ${s.value}`).join('   ·   ');
    ctx.fillText(statText, 84, 650, 728);
  }

  ctx.fillStyle = '#727180';
  ctx.font = '23px "PingFang SC","Hiragino Sans GB",sans-serif';
  ctx.fillText(spec.routeHeading || '这局，我这样选', 56, 729);
  ctx.fillStyle = '#393846';
  ctx.font = '26px "PingFang SC","Hiragino Sans GB",sans-serif';
  let ry = 777;
  for (const item of route.slice(-2)) {
    for (const line of wrapLines(measure, `· ${item}`, 768, 2)) {
      ctx.fillText(line, 56, ry);
      ry += 34;
    }
    ry += 10;
  }

  ctx.fillStyle = color;
  ctx.fillRect(56, 1000, 788, 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 27px "PingFang SC","Hiragino Sans GB",sans-serif';
  ctx.fillText(cta, 84, 1050);

  ctx.fillStyle = '#787582';
  ctx.font = '21px "PingFang SC","Hiragino Sans GB",sans-serif';
  ctx.fillText(footerTitle, 56, 1130);
  ctx.font = '18px "PingFang SC","Hiragino Sans GB",sans-serif';
  ctx.fillText(footerNote, 56, 1165);

  if (typeof ctx.restore === 'function') ctx.restore();
  return {
    width: W,
    height: H,
    toDataURL: () => (typeof canvas.toDataURL === 'function' ? canvas.toDataURL('image/png') : ''),
  };
}
