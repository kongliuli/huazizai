// 薄消费方适配层：复用 02_Foundry/shared-web-packages/packages/artifact-exporter
import {
  renderChatEndingCard,
  wrapLines,
} from '../../../shared-web-packages/packages/artifact-exporter/index.mjs';

export class PosterExporter {
  static wrapText(ctx, text, width, maxLines = Infinity) {
    const measure = (t) => ctx.measureText(t).width;
    return wrapLines(measure, text, width, maxLines);
  }

  static renderCard(spec = {}) {
    const canvas = document.createElement('canvas');
    const result = renderChatEndingCard(canvas, {
      brand: '大厂牛马整顿职场 / 我的故事结局',
      footerTitle: '虚构互动故事 · 结局由游戏选择决定',
      footerNote: '不构成职场、法律或赔偿建议',
      ...spec,
    });
    return result.toDataURL();
  }
}
