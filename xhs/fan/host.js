/* 水拓漆扇 2.0.0 · 仅由用户主动触发保存或打开评论编辑器。 */
window.FanHost = (() => {
  'use strict';
  const hosted = !!window.xhs;
  const sdk = hosted && window.xhs.miniTool;
  if (hosted) document.documentElement.classList.add('hosted');
  let busy = false;

  async function output(canvas, text) {
    if (busy) throw Error('上一次操作还未结束，请稍候。');
    if (!canvas || !canvas.width || !canvas.height) throw Error('作品还未生成。');
    if (!sdk) throw Error('请在小红书手机端打开，预览环境无法使用相册或评论。');
    busy = true;
    try {
      const png = canvas.toDataURL('image/png');
      if (!png.startsWith('data:image/png;base64,')) throw Error('生成图片失败，请重试。');
      let filePath;
      if (typeof sdk.writeTempFile === 'function') {
        try {
          const result = await sdk.writeTempFile({ data: png });
          if (result && typeof result.filePath === 'string' && result.filePath.trim() &&
              !/^(data:|file:|https?:|[a-z]:[\\/]|\/)/i.test(result.filePath.trim())) filePath = result.filePath.trim();
        } catch (error) { /* 1.1.0 相册支持直接传入 PNG。 */ }
      }
      if (text !== undefined) {
        if (!filePath || typeof sdk.interactionOpenApi !== 'function')
          throw Error('暂时无法带图评论。请返回保存作品，再到评论区选图。');
        let result;
        try {
          result = await sdk.interactionOpenApi({
            payload: { action: 'post_comment', content: text,
              media_bean: [{ media_type: 'image', cover_image_url: filePath }] },
            saveToAlbum: false
          });
        } catch (error) {
          throw Error('评论未打开或已取消，作品仍在。可以重试或手动选图。');
        }
        if (result && (result.routed === false || result.success === false))
          throw Error('未打开评论区，请返回保存作品后手动选图。');
        return '已请求打开带图评论，请在编辑器中确认。';
      }
      if (typeof sdk.saveImageToPhotosAlbum !== 'function') throw Error('当前客户端不支持保存到相册，请升级小红书。');
      try {
        const result = await sdk.saveImageToPhotosAlbum({filePath: filePath || png});
        if (result === false || (result && (result.success === false || /fail|cancel|denied/i.test(result.errMsg || ''))))
          throw Error();
      } catch (error) {
        throw Error('未能保存，请检查相册权限后重试。作品仍在。');
      }
      return '已保存至相册';
    } finally { busy = false; }
  }
  return { hosted, sdk, save: canvas => output(canvas), share: (canvas, text) => output(canvas, text) };
})();
