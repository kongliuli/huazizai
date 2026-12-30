/**
 * 《随手归位》手工 SVG 贴纸与收纳剪影渲染器
 * 纯前端离线内联 SVG，支持彩色贴纸态（silhouette=false）与高辨识剪影槽位态（silhouette=true）。
 */

function wrapSvg(body, viewBox = '0 0 80 80', extraClass = '') {
  return `<svg class="sticker-svg ${extraClass}" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}

/**
 * 渲染物品贴纸或收纳槽剪影
 * @param {string} art 艺术键名
 * @param {object} opts { silhouette?: boolean, color?: string }
 */
export function renderStickerSvg(art, opts = {}) {
  const sil = Boolean(opts.silhouette);
  const c = opts.color || '';
  const ink = sil ? '#8f8375' : '#2e2520';
  const fillMain = (normal, fallback = '#d9cbb8') => (sil ? 'rgba(130, 118, 102, 0.22)' : (normal || fallback));
  const fillSub = (normal) => (sil ? 'rgba(130, 118, 102, 0.14)' : normal);
  const strokeW = sil ? '2.4' : '2.6';
  const dash = sil ? ' stroke-dasharray="4 3"' : '';
  const cls = sil ? 'is-silhouette' : 'is-sticker';

  switch (art) {
    // ---- Level 1: 清晨书桌 ----
    case 'notebook':
      return wrapSvg(`
        <rect x="16" y="10" width="48" height="60" rx="6" fill="${fillMain('#e9b872')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="16" y="10" width="11" height="60" rx="3" fill="${fillSub('#c7833d')}" stroke="${ink}" stroke-width="2"/>
        <rect x="33" y="22" width="23" height="12" rx="2.5" fill="${fillSub('#fffaf0')}" stroke="${ink}" stroke-width="1.8"/>
        <path d="M36 44h18M36 52h13" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'pen':
      return wrapSvg(`
        <rect x="8" y="33" width="52" height="14" rx="7" fill="${fillMain('#3b5978')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M60 33l13 7-13 7z" fill="${fillSub('#f0d8a8')}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="72" cy="40" r="2" fill="${ink}"/>
        <rect x="18" y="30" width="16" height="4" rx="2" fill="${fillSub('#e0b354')}" stroke="${ink}" stroke-width="1.6"/>
      `, '0 0 80 80', cls);

    case 'mug':
      return wrapSvg(`
        <path d="M56 28h7c5 0 9 4 9 10s-4 10-9 10h-7" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="14" y="20" width="44" height="46" rx="10" fill="${fillMain('#f4ede1')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <ellipse cx="36" cy="24" rx="18" ry="5" fill="${fillSub('#7a4b2a')}" stroke="${ink}" stroke-width="1.8"/>
        <circle cx="36" cy="45" r="7" fill="${fillSub('#d97d54')}"/>
      `, '0 0 80 80', cls);

    case 'glasses':
      return wrapSvg(`
        <rect x="8" y="26" width="26" height="24" rx="9" fill="${fillMain('#d8eef5')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="46" y="26" width="26" height="24" rx="9" fill="${fillMain('#d8eef5')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M34 36c3-3 9-3 12 0M4 34h4M72 34h4" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'sticky':
      return wrapSvg(`
        <path d="M14 14h52v40l-14 14H14z" fill="${fillMain('#fbe27a')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M52 54h14l-14 14z" fill="${fillSub('#e0bc42')}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M24 28h32M24 38h24" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'clip':
      return wrapSvg(`
        <path d="M26 30c0-10 6-18 14-18s14 8 14 18" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <polygon points="18,32 62,32 56,66 24,66" fill="${fillMain('#4c5c68')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M26 56h28" stroke="${fillSub('#ffffff')}" stroke-width="2.2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'eraser':
      return wrapSvg(`
        <rect x="12" y="22" width="56" height="36" rx="6" fill="${fillMain('#fffdf8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="12" y="22" width="32" height="36" rx="5" fill="${fillSub('#5b84b1')}" stroke="${ink}" stroke-width="2"/>
        <path d="M20 36h16M20 44h12" stroke="${sil ? ink : '#fff'}" stroke-width="2.2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'ruler':
      return wrapSvg(`
        <rect x="6" y="26" width="68" height="28" rx="4" fill="${fillMain('#f0cf85')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M16 26v10M24 26v6M32 26v10M40 26v6M48 26v10M56 26v6M64 26v10" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    // ---- Level 2: 凌乱化妆包 ----
    case 'mirror-case':
      return wrapSvg(`
        <rect x="10" y="10" width="60" height="60" rx="14" fill="${fillMain('#f2d0d9')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="18" y="18" width="44" height="44" rx="9" fill="${fillSub('#fff7f9')}" stroke="${ink}" stroke-width="2"/>
        <path d="M24 28l10-6M24 38l18-12" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" opacity="0.5"/>
      `, '0 0 80 80', cls);

    case 'powder':
      return wrapSvg(`
        <circle cx="40" cy="40" r="28" fill="${fillMain('#f4d6bd')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="40" r="20" fill="${fillSub('#ffe9d6')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'blush':
      return wrapSvg(`
        <rect x="14" y="14" width="52" height="52" rx="10" fill="${fillMain('#e899a8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="40" r="16" fill="${fillSub('#d96880')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'puff':
      return wrapSvg(`
        <circle cx="40" cy="40" r="26" fill="${fillMain('#fff5f0')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M16 40h48" stroke="${fillSub('#e8a2b2')}" stroke-width="8"/>
        <path d="M16 40h48" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'lipstick':
      return wrapSvg(`
        <rect x="27" y="40" width="26" height="32" rx="3" fill="${fillMain('#2f2a2a')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="30" y="28" width="20" height="12" fill="${fillSub('#e5c16c')}" stroke="${ink}" stroke-width="2"/>
        <path d="M32 28V14l16-6v20z" fill="${fillMain(c || '#d45d79')}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
      `, '0 0 80 80', cls);

    case 'lipgloss':
      return wrapSvg(`
        <rect x="29" y="10" width="22" height="24" rx="5" fill="${fillMain('#2b2d34')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="27" y="34" width="26" height="36" rx="8" fill="${fillMain(c || '#8f2d56')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="33" y="42" width="5" height="20" rx="2.5" fill="${fillSub('rgba(255,255,255,0.45)')}"/>
      `, '0 0 80 80', cls);

    case 'lipbalm':
      return wrapSvg(`
        <rect x="28" y="22" width="24" height="48" rx="12" fill="${fillMain(c || '#e87a5d')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M28 42h24" stroke="${ink}" stroke-width="2.2"/>
        <circle cx="40" cy="31" r="4" fill="${fillSub('#fff')}"/>
      `, '0 0 80 80', cls);

    case 'brow-thin':
      return wrapSvg(`
        <rect x="8" y="36" width="56" height="8" rx="4" fill="${fillMain('#5c4638')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <polygon points="64,36 74,40 64,44" fill="${fillSub('#d8b490')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'brow-brush':
      return wrapSvg(`
        <rect x="18" y="35" width="46" height="10" rx="5" fill="${fillMain('#3a3532')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M8 34l10 6-10 6M12 33v14M16 34v12" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
        <rect x="64" y="36" width="10" height="8" rx="2" fill="${fillSub('#c79a56')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'eyeliner':
      return wrapSvg(`
        <rect x="10" y="34" width="48" height="12" rx="6" fill="${fillMain('#1f242c')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M58 36l16 4-16 4z" fill="${fillSub('#1f242c')}" stroke="${ink}" stroke-width="2"/>
        <rect x="26" y="34" width="6" height="12" fill="${fillSub('#e8c067')}"/>
      `, '0 0 80 80', cls);

    case 'curler':
      return wrapSvg(`
        <path d="M22 18c10-6 26-6 36 0v12H22z" fill="${fillMain('#c9d1d9')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M32 30v16l-8 14M48 30v16l8 14" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="22" cy="62" r="8" fill="${fillSub('#f2b5c4')}" stroke="${ink}" stroke-width="2.4"/>
        <circle cx="58" cy="62" r="8" fill="${fillSub('#f2b5c4')}" stroke="${ink}" stroke-width="2.4"/>
      `, '0 0 80 80', cls);

    case 'perfume':
      return wrapSvg(`
        <rect x="33" y="10" width="14" height="12" rx="3" fill="${fillSub('#e5c16c')}" stroke="${ink}" stroke-width="2.2"/>
        <rect x="20" y="24" width="40" height="46" rx="10" fill="${fillMain('#f9e2b4')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="28" y="36" width="24" height="20" rx="3" fill="${fillSub('#fffaf0')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'hairclip':
      return wrapSvg(`
        <path d="M10 40c0-10 14-16 32-16h26v12H42c-10 0-14 4-14 8h40v10H18c-5 0-8-6-8-14z" fill="${fillMain('#f2a6b3')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
      `, '0 0 80 80', cls);

    case 'comb':
      return wrapSvg(`
        <ellipse cx="40" cy="28" rx="20" ry="20" fill="${fillMain('#e3b289')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="34" y="46" width="12" height="26" rx="6" fill="${fillSub('#c78f60')}" stroke="${ink}" stroke-width="2.2"/>
        <circle cx="33" cy="24" r="2" fill="${ink}"/><circle cx="47" cy="24" r="2" fill="${ink}"/><circle cx="40" cy="32" r="2" fill="${ink}"/>
      `, '0 0 80 80', cls);

    // ---- Level 3: 便利店补货台 ----
    case 'can-cola':
    case 'can-zero':
    case 'can-lemon':
    case 'can-peach': {
      const canColor = c || (art === 'can-cola' ? '#c83e37' : art === 'can-zero' ? '#2b2d34' : art === 'can-lemon' ? '#5fa34d' : '#e88da3');
      const badge = art === 'can-cola' ? 'C' : art === 'can-zero' ? '0' : art === 'can-lemon' ? 'L' : 'P';
      return wrapSvg(`
        <rect x="22" y="14" width="36" height="54" rx="7" fill="${fillMain(canColor)}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <ellipse cx="40" cy="16" rx="16" ry="4" fill="${fillSub('#d8dde3')}" stroke="${ink}" stroke-width="2"/>
        <circle cx="40" cy="42" r="10" fill="${fillSub('rgba(255,255,255,0.85)')}" stroke="${ink}" stroke-width="1.6"/>
        <text x="40" y="46.5" text-anchor="middle" font-size="13" font-weight="800" fill="${ink}">${badge}</text>
      `, '0 0 80 80', cls);
    }

    case 'onigiri':
      return wrapSvg(`
        <path d="M40 12c8 0 26 32 26 46 0 8-8 12-26 12S14 66 14 58c0-14 18-46 26-46z" fill="${fillMain('#fffdf8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="26" y="48" width="28" height="22" rx="4" fill="${fillSub('#2e332e')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'sandwich':
      return wrapSvg(`
        <polygon points="12,62 68,62 40,14" fill="${fillMain('#f7e3b5')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M22 48h36" stroke="${fillSub('#6ab04c')}" stroke-width="5" stroke-linecap="round"/>
        <path d="M26 42h28" stroke="${fillSub('#eb4d4b')}" stroke-width="4" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'milk-carton':
      return wrapSvg(`
        <polygon points="22,26 40,10 58,26" fill="${fillSub('#ffffff')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <rect x="22" y="26" width="36" height="44" rx="3" fill="${fillMain('#eff6fc')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="22" y="38" width="36" height="14" fill="${fillSub('#4d88c4')}"/>
      `, '0 0 80 80', cls);

    case 'cup-noodle':
      return wrapSvg(`
        <polygon points="16,22 64,22 56,68 24,68" fill="${fillMain('#fff6ea')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <rect x="14" y="16" width="52" height="8" rx="4" fill="${fillSub('#d94b3d')}" stroke="${ink}" stroke-width="2"/>
        <path d="M26 42h28M28 50h24" stroke="${fillSub('#d94b3d')}" stroke-width="3" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'chips':
      return wrapSvg(`
        <rect x="16" y="12" width="48" height="56" rx="8" fill="${fillMain('#f2a93b')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="40" r="14" fill="${fillSub('#ffe082')}" stroke="${ink}" stroke-width="2"/>
        <path d="M16 20h48M16 60h48" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'biscuit':
      return wrapSvg(`
        <rect x="20" y="10" width="40" height="60" rx="5" fill="${fillMain('#d94e4e')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M28 54l16-30M36 56l16-30" stroke="${fillSub('#f5d08a')}" stroke-width="4" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'tea-bottle':
      return wrapSvg(`
        <rect x="33" y="8" width="14" height="10" rx="3" fill="${fillSub('#4d7c47')}" stroke="${ink}" stroke-width="2"/>
        <path d="M30 18h20l6 12v36a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6V30z" fill="${fillMain('#c79244')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="24" y="36" width="32" height="18" fill="${fillSub('#f7f0dc')}" stroke="${ink}" stroke-width="1.6"/>
      `, '0 0 80 80', cls);

    case 'mint-box':
      return wrapSvg(`
        <rect x="14" y="22" width="52" height="36" rx="8" fill="${fillMain('#84d2c5')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="32" cy="40" r="6" fill="${fillSub('#ffffff')}"/><circle cx="48" cy="40" r="6" fill="${fillSub('#ffffff')}"/>
      `, '0 0 80 80', cls);

    // ---- Trash items ----
    case 'trash-receipt':
      return wrapSvg(`
        <path d="M20 16l10 6 12-8 14 8 6 14-8 12 6 14-16 6-14-8-12 6-4-16 8-12z" fill="${fillMain('#e8e4dc')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M28 32l22 6M30 44l18-4" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'trash-wrapper':
      return wrapSvg(`
        <path d="M12 28l14 8 28-2 14-8-6 14 6 14-14-8-28 2-14 8 6-14z" fill="${fillMain('#d4c5b9')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M28 38l24 4" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'trash-peel':
      return wrapSvg(`
        <path d="M16 48c4-22 20-32 42-24-8 10-6 24 6 32-18 10-38 8-48-8z" fill="${fillMain('#e08a42')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M26 44c8-8 18-10 26-8" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'trash-backing':
      return wrapSvg(`
        <path d="M14 18h46l6 44H20z" fill="${fillMain('#dde4e8')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <circle cx="34" cy="36" r="6" stroke="${ink}" stroke-width="1.6" stroke-dasharray="3 2"/>
        <rect x="44" y="42" width="12" height="10" rx="2" stroke="${ink}" stroke-width="1.6" stroke-dasharray="3 2"/>
      `, '0 0 80 80', cls);

    // ---- Level 4: 工位数据线地狱 ----
    case 'keyboard':
      return wrapSvg(`
        <rect x="6" y="20" width="68" height="40" rx="6" fill="${fillMain('#dfe4ea')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M14 30h8m4 0h8m4 0h8m4 0h8m4 0h4M14 40h10m4 0h8m4 0h8m4 0h10M20 50h40" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'mousepad':
      return wrapSvg(`
        <rect x="8" y="14" width="64" height="52" rx="10" fill="${fillMain('#4c6070')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="14" y="20" width="52" height="40" rx="6" stroke="${sil ? ink : '#8aa2b5'}" stroke-width="1.8" stroke-dasharray="4 3"/>
      `, '0 0 80 80', cls);

    case 'mouse':
      return wrapSvg(`
        <rect x="22" y="12" width="36" height="56" rx="18" fill="${fillMain('#f4f5f7')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M40 12v22M22 34h36" stroke="${ink}" stroke-width="2"/>
        <rect x="37" y="19" width="6" height="10" rx="3" fill="${fillSub('#52606d')}"/>
      `, '0 0 80 80', cls);

    case 'headset':
      return wrapSvg(`
        <path d="M18 44v-6a22 22 0 0 1 44 0v6" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
        <rect x="10" y="38" width="14" height="26" rx="6" fill="${fillMain('#3d4852')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="56" y="38" width="14" height="26" rx="6" fill="${fillMain('#3d4852')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'usb-hub':
      return wrapSvg(`
        <rect x="10" y="28" width="60" height="24" rx="5" fill="${fillMain('#9aa5b1')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="18" y="36" width="10" height="8" rx="1" fill="${fillSub('#2e2520')}"/>
        <rect x="34" y="36" width="10" height="8" rx="1" fill="${fillSub('#2e2520')}"/>
        <rect x="50" y="36" width="10" height="8" rx="1" fill="${fillSub('#2e2520')}"/>
      `, '0 0 80 80', cls);

    case 'ssd':
      return wrapSvg(`
        <rect x="14" y="20" width="52" height="40" rx="7" fill="${fillMain('#323f4b')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="24" cy="30" r="3" fill="${fillSub('#52d1a0')}"/>
        <path d="M24 48h32" stroke="${sil ? ink : '#9aa5b1'}" stroke-width="2.5" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'cable-c':
    case 'cable-l':
    case 'cable-hdmi': {
      const col = art === 'cable-c' ? '#4a7c9b' : art === 'cable-l' ? '#e59866' : '#3d3d3d';
      const tag = art === 'cable-c' ? 'C' : art === 'cable-l' ? 'L' : 'H';
      return wrapSvg(`
        <circle cx="40" cy="40" r="24" stroke="${sil ? ink : col}" stroke-width="7" ${dash}/>
        <circle cx="40" cy="40" r="24" stroke="${ink}" stroke-width="2" ${dash}/>
        <rect x="31" y="31" width="18" height="18" rx="4" fill="${fillMain('#fff')}" stroke="${ink}" stroke-width="2"/>
        <text x="40" y="44.5" text-anchor="middle" font-size="12" font-weight="800" fill="${ink}">${tag}</text>
      `, '0 0 80 80', cls);
    }

    case 'dongle-24g':
      return wrapSvg(`
        <rect x="26" y="16" width="28" height="22" rx="4" fill="${fillMain('#2e3338')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="30" y="38" width="20" height="24" rx="2" fill="${fillSub('#cfd8dc')}" stroke="${ink}" stroke-width="2.2"/>
        <circle cx="40" cy="27" r="3" fill="${fillSub('#52d1a0')}"/>
      `, '0 0 80 80', cls);

    case 'usb-drive':
      return wrapSvg(`
        <rect x="24" y="12" width="32" height="40" rx="5" fill="${fillMain('#b0bec5')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="31" y="52" width="18" height="16" rx="2" fill="${fillSub('#eceff1')}" stroke="${ink}" stroke-width="2.2"/>
        <circle cx="40" cy="22" r="4" fill="${fillSub('#fff')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'sd-card':
      return wrapSvg(`
        <path d="M22 14h28l12 12v40H22z" fill="${fillMain('#2c5282')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <rect x="28" y="36" width="24" height="20" rx="2" fill="${fillSub('#f7fafc')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'charger':
      return wrapSvg(`
        <rect x="18" y="24" width="44" height="42" rx="8" fill="${fillMain('#ffffff')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M30 12v12M50 12v12" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
        <rect x="32" y="42" width="16" height="6" rx="3" fill="${fillSub('#4a5568')}"/>
      `, '0 0 80 80', cls);

    case 'earbuds':
      return wrapSvg(`
        <rect x="16" y="18" width="48" height="44" rx="14" fill="${fillMain('#f7fafc')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M16 34h48" stroke="${ink}" stroke-width="2.2"/>
        <circle cx="40" cy="45" r="3" fill="${fillSub('#48bb78')}"/>
      `, '0 0 80 80', cls);

    case 'phone-stand':
      return wrapSvg(`
        <path d="M22 64h36l-8-46H30z" fill="${fillMain('#cbd5e0')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <rect x="16" y="58" width="48" height="10" rx="4" fill="${fillSub('#a0aec0')}" stroke="${ink}" stroke-width="2.2"/>
      `, '0 0 80 80', cls);

    case 'watch-puck':
      return wrapSvg(`
        <circle cx="40" cy="40" r="24" fill="${fillMain('#edf2f7')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="40" r="14" fill="${fillSub('#ffffff')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'keycap':
      return wrapSvg(`
        <rect x="16" y="16" width="48" height="48" rx="10" fill="${fillMain('#f6ad55')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="24" y="22" width="32" height="30" rx="6" fill="${fillSub('#fbd38d')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'velcro':
      return wrapSvg(`
        <rect x="10" y="30" width="60" height="20" rx="10" fill="${fillMain('#2d3748')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="22" cy="40" r="4" fill="${fillSub('#edf2f7')}"/>
      `, '0 0 80 80', cls);

    // ---- Level 5: 周末野餐篮 ----
    case 'picnic-mat':
      return wrapSvg(`
        <rect x="10" y="12" width="60" height="56" rx="8" fill="${fillMain('#f7e8d8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M10 30h60M10 48h60M30 12v56M50 12v56" stroke="${sil ? ink : '#d96b5b'}" stroke-width="4" opacity="0.55"/>
      `, '0 0 80 80', cls);

    case 'wood-plate':
      return wrapSvg(`
        <circle cx="40" cy="40" r="28" fill="${fillMain('#d4a373')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="40" r="19" fill="${fillSub('#e9c496')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'croissant':
      return wrapSvg(`
        <path d="M12 48c4-18 18-26 28-26s24 8 28 26c-8 6-18 6-28 2-10 4-20 4-28-2z" fill="${fillMain('#df9a49')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M28 24l4 24M52 24l-4 24" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'strawberry':
      return wrapSvg(`
        <rect x="14" y="20" width="52" height="44" rx="8" fill="${fillMain('#fce7ea')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="30" cy="42" r="9" fill="${fillSub('#e04f5f')}" stroke="${ink}" stroke-width="1.8"/>
        <circle cx="50" cy="42" r="9" fill="${fillSub('#e04f5f')}" stroke="${ink}" stroke-width="1.8"/>
        <path d="M26 33l4-4 4 4M46 33l4-4 4 4" stroke="${fillSub('#4f9d53')}" stroke-width="2.4" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'juice-bottle':
      return wrapSvg(`
        <rect x="33" y="10" width="14" height="10" rx="3" fill="${fillSub('#fff')}" stroke="${ink}" stroke-width="2"/>
        <rect x="24" y="20" width="32" height="48" rx="8" fill="${fillMain('#f4a236')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="44" r="8" fill="${fillSub('#ffe082')}"/>
      `, '0 0 80 80', cls);

    case 'thermos':
      return wrapSvg(`
        <rect x="26" y="10" width="28" height="14" rx="5" fill="${fillSub('#4a5568')}" stroke="${ink}" stroke-width="2.2"/>
        <rect x="24" y="24" width="32" height="46" rx="8" fill="${fillMain('#6c9a8b')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'enamel-cup':
      return wrapSvg(`
        <path d="M56 30h8c4 0 7 3 7 8s-3 8-7 8h-8" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
        <rect x="16" y="22" width="42" height="42" rx="8" fill="${fillMain('#faf7f0')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M16 26h42" stroke="${sil ? ink : '#3b6ea5'}" stroke-width="4"/>
      `, '0 0 80 80', cls);

    case 'fork':
      return wrapSvg(`
        <rect x="10" y="36" width="40" height="8" rx="4" fill="${fillMain('#cbd5e0')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M50 32h18M50 40h18M50 48h18M50 32v16" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'butter-knife':
      return wrapSvg(`
        <rect x="10" y="35" width="30" height="10" rx="5" fill="${fillMain('#c79a6b')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M40 34h24c5 0 8 4 8 6s-3 6-8 6H40z" fill="${fillSub('#e2e8f0')}" stroke="${ink}" stroke-width="2.2"/>
      `, '0 0 80 80', cls);

    case 'napkin':
      return wrapSvg(`
        <rect x="14" y="16" width="52" height="48" rx="6" fill="${fillMain('#f3e8d8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M22 26h36M22 54h36" stroke="${ink}" stroke-width="2" stroke-dasharray="4 3"/>
      `, '0 0 80 80', cls);

    case 'jam-jar':
      return wrapSvg(`
        <rect x="24" y="12" width="32" height="10" rx="3" fill="${fillSub('#d9534f')}" stroke="${ink}" stroke-width="2.2"/>
        <rect x="20" y="22" width="40" height="46" rx="10" fill="${fillMain('#8b3a62')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="26" y="36" width="28" height="18" rx="3" fill="${fillSub('#fff8eb')}" stroke="${ink}" stroke-width="1.6"/>
      `, '0 0 80 80', cls);

    case 'film-camera':
      return wrapSvg(`
        <rect x="12" y="22" width="56" height="40" rx="8" fill="${fillMain('#3a3a3c')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="24" y="14" width="18" height="8" rx="3" fill="${fillSub('#d1d5db')}" stroke="${ink}" stroke-width="2"/>
        <circle cx="42" cy="42" r="13" fill="${fillSub('#9ca3af')}" stroke="${ink}" stroke-width="2.4"/>
        <circle cx="42" cy="42" r="6" fill="${fillSub('#1f2937')}"/>
      `, '0 0 80 80', cls);

    case 'sun-hat':
      return wrapSvg(`
        <ellipse cx="40" cy="48" rx="32" ry="16" fill="${fillMain('#e9c88c')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M22 44c0-14 8-24 18-24s18 10 18 24z" fill="${fillSub('#f2d69f')}" stroke="${ink}" stroke-width="2.2"/>
        <path d="M22 42h36" stroke="${fillSub('#c85a4b')}" stroke-width="4"/>
      `, '0 0 80 80', cls);

    case 'sunglasses':
      return wrapSvg(`
        <path d="M8 30h26l-4 20H14zM46 30h26l-6 20H50z" fill="${fillMain('#2d2d30')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M34 34h12" stroke="${ink}" stroke-width="3"/>
      `, '0 0 80 80', cls);

    case 'speaker':
      return wrapSvg(`
        <rect x="14" y="20" width="52" height="40" rx="12" fill="${fillMain('#5b8e7d')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="30" cy="40" r="9" fill="${fillSub('#2e473f')}" stroke="${ink}" stroke-width="1.8"/>
        <circle cx="50" cy="40" r="9" fill="${fillSub('#2e473f')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'apple':
      return wrapSvg(`
        <path d="M40 24c12-4 24 6 22 22-2 14-12 22-22 18-10 4-20-4-22-18-2-16 10-26 22-22z" fill="${fillMain('#d94e4e')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M40 24c0-7 4-11 8-12" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    // ---- Level 6: 凌晨冰箱保鲜层 ----
    case 'egg-carton':
      return wrapSvg(`
        <rect x="10" y="18" width="60" height="44" rx="8" fill="${fillMain('#d9c5a7')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="24" cy="40" r="8" fill="${fillSub('#b89f7d')}" stroke="${ink}" stroke-width="1.8"/>
        <circle cx="40" cy="40" r="8" fill="${fillSub('#b89f7d')}" stroke="${ink}" stroke-width="1.8"/>
        <circle cx="56" cy="40" r="8" fill="${fillSub('#b89f7d')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'egg':
      return wrapSvg(`
        <path d="M40 12c12 0 22 22 22 36a22 20 0 0 1-44 0c0-14 10-36 22-36z" fill="${fillMain('#f7e8d0')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'bottle-tall':
      return wrapSvg(`
        <rect x="34" y="4" width="12" height="8" rx="2" fill="${fillSub('#3b82f6')}" stroke="${ink}" stroke-width="2"/>
        <path d="M32 12h16l5 12v48a4 4 0 0 1-4 4H31a4 4 0 0 1-4-4V24z" fill="${fillMain('#93c5fd')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <text x="40" y="50" text-anchor="middle" font-size="11" font-weight="800" fill="${ink}">高</text>
      `, '0 0 80 80', cls);

    case 'bottle-mid':
      return wrapSvg(`
        <rect x="33" y="18" width="14" height="8" rx="2" fill="${fillSub('#78350f')}" stroke="${ink}" stroke-width="2"/>
        <rect x="26" y="26" width="28" height="46" rx="7" fill="${fillMain('#b45309')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <text x="40" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="${sil ? ink : '#fff'}">中</text>
      `, '0 0 80 80', cls);

    case 'bottle-short':
      return wrapSvg(`
        <rect x="32" y="34" width="16" height="8" rx="2" fill="${fillSub('#f472b6')}" stroke="${ink}" stroke-width="2"/>
        <rect x="24" y="42" width="32" height="30" rx="8" fill="${fillMain('#fbcfe8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <text x="40" y="62" text-anchor="middle" font-size="11" font-weight="800" fill="${ink}">矮</text>
      `, '0 0 80 80', cls);

    case 'butter':
      return wrapSvg(`
        <rect x="14" y="24" width="52" height="32" rx="5" fill="${fillMain('#fde68a')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M24 40h32" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'cheese':
      return wrapSvg(`
        <polygon points="14,58 66,58 56,22" fill="${fillMain('#f6c343')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <circle cx="42" cy="48" r="4" fill="${fillSub('#d99b1e')}"/><circle cx="52" cy="40" r="3" fill="${fillSub('#d99b1e')}"/>
      `, '0 0 80 80', cls);

    case 'yogurt-cup':
      return wrapSvg(`
        <polygon points="18,24 62,24 54,66 26,66" fill="${fillMain('#ffffff')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <rect x="14" y="18" width="52" height="8" rx="4" fill="${fillSub('#60a5fa')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'tofu':
      return wrapSvg(`
        <rect x="16" y="22" width="48" height="38" rx="6" fill="${fillMain('#fafaf5')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M16 40h48M40 22v38" stroke="${ink}" stroke-width="1.6" opacity="0.45"/>
      `, '0 0 80 80', cls);

    case 'broccoli':
      return wrapSvg(`
        <rect x="34" y="46" width="12" height="22" rx="4" fill="${fillSub('#84cc16')}" stroke="${ink}" stroke-width="2.2"/>
        <circle cx="28" cy="36" r="14" fill="${fillMain('#4d7c0f')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="52" cy="36" r="14" fill="${fillMain('#4d7c0f')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="26" r="14" fill="${fillMain('#65a30d')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'carrot':
      return wrapSvg(`
        <polygon points="12,44 60,26 64,46" fill="${fillMain('#f97316')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M62 34l10-8M63 38l11 0M62 42l10 8" stroke="${fillSub('#4d7c0f')}" stroke-width="3" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'tomato-box':
      return wrapSvg(`
        <rect x="12" y="20" width="56" height="42" rx="8" fill="${fillMain('#eef5f9')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="28" cy="40" r="8" fill="${fillSub('#ef4444')}"/><circle cx="44" cy="36" r="8" fill="${fillSub('#ef4444')}"/><circle cx="52" cy="48" r="8" fill="${fillSub('#ef4444')}"/>
      `, '0 0 80 80', cls);

    case 'lemon':
      return wrapSvg(`
        <ellipse cx="40" cy="40" rx="28" ry="18" fill="${fillMain('#facc15')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'avocado':
      return wrapSvg(`
        <path d="M40 12c12 0 22 20 22 36a22 20 0 0 1-44 0c0-16 10-36 22-36z" fill="${fillMain('#65a30d')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="48" r="10" fill="${fillSub('#78350f')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'pudding':
      return wrapSvg(`
        <path d="M20 58l6-30h28l6 30z" fill="${fillMain('#fde047')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <path d="M26 28h28l2 9H24z" fill="${fillSub('#92400e')}"/>
        <ellipse cx="40" cy="60" rx="28" ry="6" fill="${fillSub('#ffffff')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'kimchi-jar':
      return wrapSvg(`
        <rect x="24" y="10" width="32" height="10" rx="3" fill="${fillSub('#e5e7eb')}" stroke="${ink}" stroke-width="2"/>
        <rect x="18" y="20" width="44" height="50" rx="10" fill="${fillMain('#dc2626')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M28 40h24M28 50h24" stroke="${fillSub('#fca5a5')}" stroke-width="3" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'icepack':
      return wrapSvg(`
        <rect x="14" y="20" width="52" height="40" rx="10" fill="${fillMain('#bae6fd')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M40 28v24M28 40h24M32 32l16 16M48 32L32 48" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'sauce-squeeze':
      return wrapSvg(`
        <polygon points="35,8 45,8 42,20 38,20" fill="${fillSub('#dc2626')}" stroke="${ink}" stroke-width="2"/>
        <rect x="24" y="20" width="32" height="50" rx="10" fill="${fillMain('#fef3c7')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    // ---- Level 7: 手账贴纸大乱斗 ----
    case 'tape-stripe':
    case 'tape-dot':
    case 'tape-check': {
      const col = c || '#4f7cac';
      const pattern = art === 'tape-stripe'
        ? `<path d="M20 30h40M20 40h40M20 50h40" stroke="${sil ? ink : '#fff'}" stroke-width="2.5"/>`
        : art === 'tape-dot'
          ? `<circle cx="24" cy="40" r="3" fill="${sil ? ink : '#fff'}"/><circle cx="56" cy="40" r="3" fill="${sil ? ink : '#fff'}"/><circle cx="40" cy="24" r="3" fill="${sil ? ink : '#fff'}"/>`
          : `<path d="M26 26l28 28M54 26L26 54" stroke="${sil ? ink : '#fff'}" stroke-width="2.5"/>`;
      return wrapSvg(`
        <circle cx="40" cy="40" r="28" fill="${fillMain(col)}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        ${pattern}
        <circle cx="40" cy="40" r="11" fill="${fillSub('#fffaf0')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);
    }

    case 'stamp-cat':
    case 'stamp-star':
    case 'stamp-date': {
      const sym = art === 'stamp-cat' ? '🐾' : art === 'stamp-star' ? '★' : '30';
      return wrapSvg(`
        <rect x="16" y="16" width="48" height="48" rx="8" fill="${fillMain('#d6b084')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="24" y="24" width="32" height="32" rx="5" fill="${fillSub('#fff5e6')}" stroke="${ink}" stroke-width="1.8"/>
        <text x="40" y="46" text-anchor="middle" font-size="18" font-weight="800" fill="${ink}">${sym}</text>
      `, '0 0 80 80', cls);
    }

    case 'inkpad':
      return wrapSvg(`
        <rect x="14" y="18" width="52" height="44" rx="8" fill="${fillMain('#4a3b32')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="22" y="26" width="36" height="28" rx="4" fill="${fillSub('#8b2f3c')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'scissors':
      return wrapSvg(`
        <path d="M26 48l42-22M26 32l42 22" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="20" cy="28" r="10" fill="${fillMain('#e5989b')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="20" cy="52" r="10" fill="${fillMain('#e5989b')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'tweezer':
      return wrapSvg(`
        <path d="M10 38c18-10 42-10 62-4M10 42c18 10 42 10 62 4" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'glue-tape':
      return wrapSvg(`
        <rect x="14" y="22" width="44" height="36" rx="14" fill="${fillMain('#a8dadc')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <polygon points="56,34 72,40 56,46" fill="${fillSub('#457b9d')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'marker':
      return wrapSvg(`
        <rect x="10" y="31" width="50" height="18" rx="5" fill="${fillMain(c || '#e5989b')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="60" y="34" width="12" height="12" rx="2" fill="${fillSub('#fff')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'sticker-bear':
      return wrapSvg(`
        <circle cx="24" cy="24" r="10" fill="${fillMain('#c68b59')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="56" cy="24" r="10" fill="${fillMain('#c68b59')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="44" r="24" fill="${fillMain('#c68b59')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="32" cy="40" r="3" fill="${ink}"/><circle cx="48" cy="40" r="3" fill="${ink}"/>
        <ellipse cx="40" cy="50" rx="8" ry="6" fill="${fillSub('#f7e3c8')}"/>
      `, '0 0 80 80', cls);

    case 'sticker-cloud':
      return wrapSvg(`
        <path d="M22 56h38a12 12 0 0 0 2-24 16 16 0 0 0-30-6 14 14 0 0 0-10 30z" fill="${fillMain('#e0f2fe')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'sticker-flower':
      return wrapSvg(`
        <circle cx="40" cy="22" r="11" fill="${fillMain('#fff')}" stroke="${ink}" stroke-width="2"/>
        <circle cx="40" cy="58" r="11" fill="${fillMain('#fff')}" stroke="${ink}" stroke-width="2"/>
        <circle cx="22" cy="40" r="11" fill="${fillMain('#fff')}" stroke="${ink}" stroke-width="2"/>
        <circle cx="58" cy="40" r="11" fill="${fillMain('#fff')}" stroke="${ink}" stroke-width="2"/>
        <circle cx="40" cy="40" r="12" fill="${fillSub('#f6c343')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'wax-seal':
      return wrapSvg(`
        <rect x="33" y="10" width="14" height="32" rx="7" fill="${fillMain('#a47148')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="54" r="16" fill="${fillSub('#b83b3b')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'brass-clip':
      return wrapSvg(`
        <path d="M24 22h32v36H24z" fill="${fillMain('#e5be67')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M32 32h16v16H32z" fill="${fillSub('#fffaf0')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'envelope':
      return wrapSvg(`
        <rect x="10" y="18" width="60" height="44" rx="5" fill="${fillMain('#dfbe99')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M10 20l30 22 30-22" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
      `, '0 0 80 80', cls);

    case 'postage':
      return wrapSvg(`
        <rect x="16" y="12" width="48" height="56" rx="4" fill="${fillMain('#fff7ea')}" stroke="${ink}" stroke-width="${strokeW}" stroke-dasharray="5 3"/>
        <rect x="24" y="20" width="32" height="40" fill="${fillSub('#6b9080')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    // ---- Level 8: 猫主子打翻的玄关（严格左右镜像） ----
    case 'slipper-l':
    case 'slipper-r': {
      const isLeft = art === 'slipper-l';
      const col = c || '#d98a6c';
      const flip = isLeft ? '' : 'transform="translate(80,0) scale(-1,1)"';
      return wrapSvg(`
        <g ${flip}>
          <path d="M24 14c14-4 30 4 32 22 2 18-6 34-18 34s-20-12-20-28c0-14 0-24 6-28z" fill="${fillMain(col)}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
          <path d="M18 36c10-6 26-6 38 0" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
        </g>
        <circle cx="${isLeft ? 26 : 54}" cy="58" r="10" fill="${fillSub('#fff')}" stroke="${ink}" stroke-width="2"/>
        <text x="${isLeft ? 26 : 54}" y="62.5" text-anchor="middle" font-size="12" font-weight="900" fill="${ink}">${isLeft ? 'L' : 'R'}</text>
      `, '0 0 80 80', cls);
    }

    case 'card-l':
    case 'card-r': {
      const isLeft = art === 'card-l';
      const d = isLeft
        ? 'M22 20h48v40H10V32z'
        : 'M10 20h48l12 12v28H10z';
      return wrapSvg(`
        <path d="${d}" fill="${fillMain(isLeft ? '#7aa6c2' : '#d89b72')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <rect x="${isLeft ? 48 : 20}" y="30" width="12" height="10" rx="2" fill="${fillSub('#f2d06b')}" stroke="${ink}" stroke-width="1.6"/>
        <text x="40" y="54" text-anchor="middle" font-size="13" font-weight="900" fill="${ink}">${isLeft ? '左 L' : '右 R'}</text>
      `, '0 0 80 80', cls);
    }

    case 'glove-l':
    case 'glove-r': {
      const isLeft = art === 'glove-l';
      const flip = isLeft ? '' : 'transform="translate(80,0) scale(-1,1)"';
      return wrapSvg(`
        <g ${flip}>
          <path d="M24 64V34c0-10 8-18 18-18s16 8 16 18v10l10-8c4-3 9 2 6 7L56 64z" fill="${fillMain('#c76d53')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        </g>
        <text x="40" y="52" text-anchor="middle" font-size="13" font-weight="900" fill="${sil ? ink : '#fff'}">${isLeft ? 'L' : 'R'}</text>
      `, '0 0 80 80', cls);
    }

    case 'parcel-lg':
    case 'parcel-sm':
      return wrapSvg(`
        <rect x="${art === 'parcel-lg' ? 8 : 16}" y="${art === 'parcel-lg' ? 14 : 20}" width="${art === 'parcel-lg' ? 64 : 48}" height="${art === 'parcel-lg' ? 52 : 40}" rx="5" fill="${fillMain('#cfa474')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M40 ${art === 'parcel-lg' ? 14 : 20}v${art === 'parcel-lg' ? 52 : 40}" stroke="${fillSub('#e8d3b5')}" stroke-width="8"/>
        <path d="M40 ${art === 'parcel-lg' ? 14 : 20}v${art === 'parcel-lg' ? 52 : 40}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'keys':
      return wrapSvg(`
        <circle cx="28" cy="30" r="12" fill="${fillMain('#e5be67')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="28" cy="30" r="4" fill="${fillSub('#fff')}"/>
        <path d="M38 38l24 24m-6-6l-6 6m12-12l-6 6" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'umbrella':
      return wrapSvg(`
        <rect x="12" y="30" width="48" height="20" rx="10" fill="${fillMain('#4f6d7a')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M60 40h10a5 5 0 0 1 0 10" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'shoehorn':
      return wrapSvg(`
        <path d="M32 10h16l-4 44c0 10-4 18-10 18s-10-8-10-18z" fill="${fillMain('#b5835a')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'lint-roller':
      return wrapSvg(`
        <rect x="14" y="16" width="38" height="22" rx="6" fill="${fillMain('#f7fafc')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M52 27h10v16l-20 22" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      `, '0 0 80 80', cls);

    case 'leash':
      return wrapSvg(`
        <rect x="18" y="20" width="44" height="36" rx="14" fill="${fillMain('#e07a5f')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="48" cy="38" r="8" fill="${fillSub('#fff')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'cat-toy':
      return wrapSvg(`
        <circle cx="40" cy="40" r="22" fill="${fillMain('#f6c343')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M22 44h36" stroke="${ink}" stroke-width="2.6"/>
        <circle cx="40" cy="48" r="4" fill="${ink}"/>
      `, '0 0 80 80', cls);

    case 'spray':
      return wrapSvg(`
        <path d="M32 12h20v8H32zM36 20h8v8h-8z" fill="${fillSub('#fff')}" stroke="${ink}" stroke-width="2"/>
        <rect x="24" y="28" width="32" height="42" rx="8" fill="${fillMain('#90cdf4')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'mask-box':
      return wrapSvg(`
        <rect x="12" y="22" width="56" height="36" rx="6" fill="${fillMain('#dbeafe')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <ellipse cx="40" cy="40" rx="16" ry="7" fill="${fillSub('#fff')}" stroke="${ink}" stroke-width="1.8"/>
      `, '0 0 80 80', cls);

    case 'totebag':
      return wrapSvg(`
        <path d="M28 28v-8a12 12 0 0 1 24 0v8" stroke="${ink}" stroke-width="3.5"/>
        <rect x="16" y="28" width="48" height="42" rx="6" fill="${fillMain('#f3ead8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'baseball-cap':
      return wrapSvg(`
        <path d="M16 48a24 22 0 0 1 48 0z" fill="${fillMain('#3d5a80')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M10 48h60c0 6-10 10-30 10S10 54 10 48z" fill="${fillSub('#293241')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'coin-pouch':
      return wrapSvg(`
        <circle cx="34" cy="20" r="4" fill="${fillSub('#e5be67')}" stroke="${ink}" stroke-width="2"/>
        <circle cx="46" cy="20" r="4" fill="${fillSub('#e5be67')}" stroke="${ink}" stroke-width="2"/>
        <path d="M18 32c0-6 10-10 22-10s22 4 22 10l4 28H14z" fill="${fillMain('#e07a5f')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
      `, '0 0 80 80', cls);

    case 'box-cutter':
      return wrapSvg(`
        <rect x="10" y="30" width="46" height="20" rx="5" fill="${fillMain('#f4c430')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <polygon points="56,33 72,33 66,47 56,47" fill="${fillSub('#e2e8f0')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'cat-tag':
      return wrapSvg(`
        <path d="M24 22l8 10h16l8-10 6 18a22 22 0 1 1-44 0z" fill="${fillMain('#f6ad55')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <circle cx="33" cy="44" r="2.5" fill="${ink}"/><circle cx="47" cy="44" r="2.5" fill="${ink}"/>
      `, '0 0 80 80', cls);

    // ---- Level 9 & 10: 深夜厨房水槽台（严格大->中->小叠放） ----
    case 'bowl-lg':
    case 'bowl-md':
    case 'bowl-sm': {
      const sz = art === 'bowl-lg' ? { rx: 32, y: 26, h: 36, lbl: '大' }
        : art === 'bowl-md' ? { rx: 25, y: 30, h: 30, lbl: '中' }
          : { rx: 18, y: 35, h: 24, lbl: '小' };
      const col = art === 'bowl-lg' ? '#6b9080' : art === 'bowl-md' ? '#a4c3b2' : '#f4e4c1';
      return wrapSvg(`
        <path d="M${40 - sz.rx} ${sz.y}a${sz.rx} ${sz.h} 0 0 0 ${sz.rx * 2} 0z" fill="${fillMain(col)}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <ellipse cx="40" cy="${sz.y}" rx="${sz.rx}" ry="7" fill="${fillSub('#ffffff')}" stroke="${ink}" stroke-width="2"/>
        <text x="40" y="${sz.y + sz.h * 0.62}" text-anchor="middle" font-size="13" font-weight="900" fill="${ink}">${sz.lbl}</text>
      `, '0 0 80 80', cls);
    }

    case 'plate-lg':
    case 'plate-md':
    case 'plate-sm': {
      const r = art === 'plate-lg' ? 32 : art === 'plate-md' ? 24 : 17;
      const lbl = art === 'plate-lg' ? '大' : art === 'plate-md' ? '中' : '小';
      return wrapSvg(`
        <circle cx="40" cy="40" r="${r}" fill="${fillMain('#f8f4ec')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="40" r="${Math.max(8, r - 8)}" fill="${fillSub('#e8e0d2')}" stroke="${ink}" stroke-width="1.6"/>
        <text x="40" y="45" text-anchor="middle" font-size="13" font-weight="900" fill="${ink}">${lbl}</text>
      `, '0 0 80 80', cls);
    }

    case 'pan':
      return wrapSvg(`
        <circle cx="34" cy="36" r="24" fill="${fillMain('#374151')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M52 52l18 18" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'milk-pot':
      return wrapSvg(`
        <rect x="16" y="22" width="38" height="36" rx="8" fill="${fillMain('#e07a5f')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M54 36h18" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'ladle':
      return wrapSvg(`
        <path d="M12 40h42" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="60" cy="40" r="12" fill="${fillMain('#cbd5e0')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'spatula':
      return wrapSvg(`
        <path d="M10 40h36" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
        <rect x="46" y="28" width="24" height="24" rx="5" fill="${fillMain('#e5989b')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'whisk':
      return wrapSvg(`
        <rect x="10" y="35" width="26" height="10" rx="5" fill="${fillMain('#94a3b8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <ellipse cx="54" cy="40" rx="18" ry="11" stroke="${ink}" stroke-width="2.4"/>
        <ellipse cx="54" cy="40" rx="18" ry="5" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'chopsticks':
      return wrapSvg(`
        <path d="M10 34l60-4M10 46l60 4" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'spoon':
      return wrapSvg(`
        <path d="M10 40h38" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>
        <ellipse cx="58" cy="40" rx="12" ry="8" fill="${fillMain('#fffdf8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'peeler':
      return wrapSvg(`
        <rect x="12" y="34" width="34" height="12" rx="6" fill="${fillMain('#84cc16')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <path d="M46 34l18-8v28l-18-8" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
      `, '0 0 80 80', cls);

    case 'sponge':
      return wrapSvg(`
        <rect x="14" y="22" width="52" height="36" rx="8" fill="${fillMain('#facc15')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="14" y="46" width="52" height="12" rx="4" fill="${fillSub('#4d7c0f')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'dish-soap':
      return wrapSvg(`
        <path d="M36 10h14M40 10v12" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
        <rect x="22" y="22" width="36" height="48" rx="10" fill="${fillMain('#86efac')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);

    case 'glass-cup':
      return wrapSvg(`
        <polygon points="20,16 60,16 54,66 26,66" fill="${fillMain('#e0f2fe')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
      `, '0 0 80 80', cls);

    case 'cutting-board':
      return wrapSvg(`
        <rect x="12" y="18" width="56" height="44" rx="8" fill="${fillMain('#d4a373')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <rect x="52" y="34" width="8" height="12" rx="4" fill="${fillSub('#fff')}" stroke="${ink}" stroke-width="2"/>
      `, '0 0 80 80', cls);

    case 'kitchen-timer':
      return wrapSvg(`
        <circle cx="40" cy="42" r="24" fill="${fillMain('#f87171')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <circle cx="40" cy="42" r="16" fill="${fillSub('#fff')}" stroke="${ink}" stroke-width="2"/>
        <path d="M40 42V32M40 42l8 4" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>
      `, '0 0 80 80', cls);

    case 'salt-shaker':
      return wrapSvg(`
        <rect x="28" y="14" width="24" height="10" rx="4" fill="${fillSub('#cbd5e0')}" stroke="${ink}" stroke-width="2"/>
        <rect x="24" y="24" width="32" height="44" rx="8" fill="${fillMain('#ffffff')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
        <text x="40" y="50" text-anchor="middle" font-size="14" font-weight="800" fill="${ink}">S</text>
      `, '0 0 80 80', cls);

    case 'pepper-mill':
      return wrapSvg(`
        <circle cx="40" cy="14" r="7" fill="${fillSub('#78350f')}" stroke="${ink}" stroke-width="2"/>
        <path d="M30 22h20l4 46H26z" fill="${fillMain('#92400e')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
        <text x="40" y="50" text-anchor="middle" font-size="14" font-weight="800" fill="${sil ? ink : '#fff'}">P</text>
      `, '0 0 80 80', cls);

    case 'oven-mitt':
      return wrapSvg(`
        <path d="M22 66V34a18 18 0 0 1 36 0v8l8-6c4-3 9 2 5 7L54 66z" fill="${fillMain('#e07a5f')}" stroke="${ink}" stroke-width="${strokeW}" stroke-linejoin="round"${dash}/>
      `, '0 0 80 80', cls);

    default:
      return wrapSvg(`
        <rect x="16" y="16" width="48" height="48" rx="12" fill="${fillMain('#d9cbb8')}" stroke="${ink}" stroke-width="${strokeW}"${dash}/>
      `, '0 0 80 80', cls);
  }
}
