import test from 'node:test';
import assert from 'node:assert/strict';
import { renderChatEndingCard } from '../index.mjs';

test('renderChatEndingCard renders title, stats, route, and returns 1080x1440 dimensions', () => {
  const drawn = [];
  const mockCtx = {
    fillStyle: '',
    font: '',
    save() {},
    restore() {},
    scale() {},
    fillRect() {},
    measureText: (t) => ({ width: Array.from(t).length * 24 }),
    fillText: (text) => drawn.push(String(text)),
  };
  const mockCanvas = {
    width: 0,
    height: 0,
    getContext: () => mockCtx,
    toDataURL: () => 'data:image/png;base64,MOCK',
  };

  const out = renderChatEndingCard(mockCanvas, {
    badge: 'SSR',
    brand: '大厂牛马整顿职场 / 我的故事结局',
    title: '终于准点下班了',
    summary: '书面排期明确分工，周五不再独自兜底。',
    stats: [
      { label: '整顿爽感', value: '85/100' },
      { label: '赔偿金', value: '0万' },
    ],
    route: ['先私聊核实旧排期', '群里同步书面分工'],
  });

  assert.equal(out.width, 1080);
  assert.equal(out.height, 1440);
  assert.equal(out.toDataURL(), 'data:image/png;base64,MOCK');
  assert.ok(drawn.some((t) => t.includes('整顿爽感: 85/100')));
  assert.ok(drawn.some((t) => t.includes('SSR 结局')));
});
