import test from 'node:test'
import assert from 'node:assert/strict'
import {
  escapeHtml,
  wrapLines,
  computeGridLayout,
  installRoundRectPolyfill,
  buildStandaloneHtml,
  renderPoster
} from '../index.mjs'

test('wrapLines wraps CJK text by measured width and truncates with ellipsis', () => {
  // 每个字符按 10px 宽度计算
  const measure = (s) => Array.from(s).length * 10

  const wrapped = wrapLines(measure, '今天带大橘去晒太阳啦', 40)
  assert.deepEqual(wrapped, ['今天带大', '橘去晒太', '阳啦'])

  // 限制最多 2 行时，第 2 行末尾自动补省略号且总宽不超 40px
  const truncated = wrapLines(measure, '今天带大橘去晒太阳啦', 40, 2)
  assert.equal(truncated.length, 2)
  assert.equal(truncated[0], '今天带大')
  assert.equal(truncated[1], '橘去晒…')
  assert.ok(measure(truncated[1]) <= 40)

  // 保留显式换行符
  const multiline = wrapLines(measure, '第一行\n第二行很长很长', 40, 2)
  assert.deepEqual(multiline, ['第一行', '第二行…'])
})

test('computeGridLayout never overflows maxY even with 32 items plus 8 custom entries', () => {
  const bounds = { x: 92, y: 594, width: 896, maxY: 1320 }
  const layout32 = computeGridLayout(32, 0, bounds)
  assert.equal(layout32.cols, 3)
  assert.equal(layout32.cells.length, 32)
  assert.equal(layout32.overflow, false)
  assert.ok(layout32.bottomY <= bounds.maxY)

  // 满选 32 项 + 8 条自定义 + 照片区占位压缩可用高度，依然严格不溢出
  const tightBounds = { x: 92, y: 860, width: 896, maxY: 1320 }
  const layoutMax = computeGridLayout(32, 8, tightBounds)
  assert.equal(layoutMax.cols, 3)
  assert.equal(layoutMax.cells.length, 40)
  assert.equal(layoutMax.overflow, false)
  assert.ok(layoutMax.bottomY <= tightBounds.maxY)
  for (const cell of layoutMax.cells) {
    assert.ok(cell.y >= tightBounds.y)
    assert.ok(cell.y + cell.height <= tightBounds.maxY + 1e-6)
    assert.ok(cell.x >= tightBounds.x)
    assert.ok(cell.x + cell.width <= tightBounds.x + tightBounds.width + 1e-6)
  }
})

test('installRoundRectPolyfill installs spec-compliant roundRect and stays idempotent', () => {
  const proto = {}
  const first = installRoundRectPolyfill(proto)
  assert.equal(first.installed, true)
  assert.equal(typeof proto.roundRect, 'function')

  // 第二次调用幂等不覆盖
  const second = installRoundRectPolyfill(proto)
  assert.equal(second.installed, false)

  // 验证路径调用序列与非法半径校验
  const ops = []
  const ctx = Object.create(proto)
  ctx.moveTo = (...a) => ops.push(['moveTo', ...a])
  ctx.arcTo = (...a) => ops.push(['arcTo', ...a])
  ctx.closePath = () => ops.push(['closePath'])

  ctx.roundRect(10, 20, 100, 50, [10, 10, 10, 10])
  assert.equal(ops.filter(([op]) => op === 'arcTo').length, 4)
  assert.equal(ops.some(([op]) => op === 'closePath'), true)

  assert.throws(() => ctx.roundRect(0, 0, 100, 50, -5), RangeError)
})

test('buildStandaloneHtml escapes XSS payloads and generates A4/A5 @page rules', () => {
  const xss = '<script>alert("xss")</script>&"quotes"\''
  const htmlA4 = buildStandaloneHtml({
    title: xss,
    heading: `大橘 ${xss}`,
    coverImage: 'javascript:alert(1)',
    pageSize: 'A4',
    milestones: [{ date: '2025-01-01', text: '<img src=x onerror=alert(1)>' }],
    badges: ['<b>乖宝宝</b>']
  })

  assert.ok(htmlA4.startsWith('<!doctype html>'))
  assert.ok(!htmlA4.includes('<script>'))
  assert.ok(!htmlA4.includes('onerror=alert(1)>'))
  assert.ok(!htmlA4.includes('javascript:alert(1)'))
  assert.ok(htmlA4.includes(escapeHtml(xss)))
  assert.ok(htmlA4.includes('@page{size:A4;margin:18mm}'))
  assert.ok(htmlA4.includes('@media print{'))

  const htmlA5 = buildStandaloneHtml({
    title: '口袋纪念册',
    coverImage: 'data:image/png;base64,AAAA',
    pageSize: 'A5',
    version: 3
  })
  assert.ok(htmlA5.includes('@page{size:A5;margin:12mm}'))
  assert.ok(htmlA5.includes('data-version="3"'))
  assert.ok(htmlA5.includes('data:image/png;base64,AAAA'))
})

test('renderPoster draws frame, wrapped title, and 32 items onto a mock canvas without overflow', () => {
  const calls = []
  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    clip() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
    stroke() {},
    fillRect(...a) { calls.push(['fillRect', ...a]) },
    strokeRect(...a) { calls.push(['strokeRect', ...a]) },
    fillText(...a) { calls.push(['fillText', ...a]) },
    drawImage(...a) { calls.push(['drawImage', ...a]) },
    measureText(s) { return { width: Array.from(s).length * 24 } }
  }
  const mockCanvas = {
    width: 1080,
    height: 1440,
    getContext(type) {
      return type === '2d' ? mockCtx : null
    }
  }

  const items = Array.from({ length: 32 }, (_, i) => `爪印条目 ${i + 1}`)
  const result = renderPoster(mockCanvas, {
    title: '大橘的年度纪念册',
    rankText: '大橘 · 32 枚爪印',
    subtitle: '相伴第 365 天',
    items
  })

  assert.equal(result.width, 1080)
  assert.equal(result.height, 1440)
  assert.equal(result.layout.overflow, false)
  assert.equal(result.layout.cells.length, 32)
  assert.ok(calls.some(([op, text]) => op === 'fillText' && text === '大橘的年度纪念册'))
})
