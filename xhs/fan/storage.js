/* 1.1.0 fan-box format retained. One key per water sample so a full album
   does not have to fit into a single container storage item. */
window.FanStore = (() => {
  const box = 'lacquer_fan_box_v2';
  const preview = new Map();
  const sessionOnly = !window.FanHost.hosted;
  const invalid = '记录异常，未覆盖已有内容。';
  const unavailable = '当前客户端无法存储，请先保存成品图。';
  const uncertain = '未确认写入结果，请重开核对并检查剩余空间。';
  let queue = Promise.resolve();
  function serial(operation) {
    const result = queue.then(operation);
    queue = result.catch(() => {});
    return result;
  }

  async function storage() {
    const sdk = window.FanHost.sdk;
    if (!sdk || typeof sdk.getStorage !== 'function' || typeof sdk.setStorage !== 'function')
      throw Error(unavailable);
    const version = options => Number(options?.miniToolEnv?.buildVersion) || 0;
    let build = version(window.xhs?.launchOptions);
    if (!build && typeof sdk.getLaunchOptions === 'function') {
      try { build = version(await sdk.getLaunchOptions()); } catch {}
    }
    if (!Number.isSafeInteger(build) || Math.floor(build / 1000) < 9460) throw Error(unavailable);
    return sdk;
  }

  async function raw(key) {
    if (sessionOnly) return preview.get(key) ?? null;
    const sdk = await storage();
    try {
      const {data} = await sdk.getStorage({key});
      if (data === null || data === '') return null;
      if (typeof data === 'string') return data;
    } catch {}
    throw Error('读取失败，未覆盖原记录。请重开后再试。');
  }
  async function get(key) {
    const value = await raw(key);
    if (value === null) return null;
    try {
      const record = JSON.parse(value);
      if (record !== null) return record;
    } catch {}
    throw Error(invalid);
  }
  async function put(key, value) {
    const data = JSON.stringify(value);
    if (sessionOnly) { preview.set(key, data); return; }
    if (data.length > 1024 * 1024) throw Error('这份记录过大，请简化水纹再试。');
    const sdk = await storage();
    // A rejected write can still have taken effect. Verify before reporting success.
    try { await sdk.setStorage({key,data}); } catch {}
    try { if (await raw(key) === data) return; } catch {}
    throw Error(uncertain);
  }

  async function readBox() {
    const items = (await get(box)) ?? [];
    if (!Array.isArray(items) || items.length > 8 || items.some(item =>
      !item || typeof item.title !== 'string' || !['folding','round'].includes(item.shape) ||
      typeof item.thumb !== 'string' || !/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(item.thumb)))
      throw Error(invalid);
    return items;
  }
  async function fans(state, toast) {
    try { state.fanBox = await serial(readBox); state.boxError = null; }
    catch (error) { state.boxError = error.message; toast(error.message); }
  }
  function addFan(state, entry) {
    return serial(async () => {
      const prior = await readBox();
      const next = [entry, ...prior.filter(x => x.thumb !== entry.thumb)].slice(0,8);
      await put(box,next);
      state.fanBox = next;
      return true;
    });
  }
  function removeFan(state, item) {
    return serial(async () => {
      const next = await readBox();
      const index = next.findIndex(x => JSON.stringify(x) === JSON.stringify(item));
      if (index < 0) throw Error('扇匣已更新，请重开核对。');
      next.splice(index,1);
      await put(box,next);
      state.fanBox = next;
    });
  }

  function recipes(key,capacity,valid) {
    const keys = Array.from({length:capacity}, (_,i) => key + '_' + i);
    async function slots() {
      // A deleted slot stores [] so removal uses the same verified write as saving.
      const rows = await Promise.all(keys.map(async key => {
        const row = await get(key);
        if (row === null || (Array.isArray(row) && !row.length)) return null;
        if (typeof row.id !== 'string' || !Number.isFinite(row.time) || !valid(row) ||
            (row.layers && !/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(row.layers))) throw Error(invalid);
        return row;
      }));
      return rows;
    }
    return {
      read: () => serial(async () => (await slots()).filter(Boolean).sort((a,b) => b.time-a.time)),
      save: data => serial(async () => {
        if (!valid(data)) throw Error('水纹无效，请重新取样。');
        const rows = await slots(), index = rows.indexOf(null);
        if (index < 0) throw Error('已存满 '+capacity+' 份，可在记录中腾出位置。');
        const time = Date.now(), row = {...data, time, id: time+'-'+index};
        await put(keys[index],row);
        return row;
      }),
      remove: old => serial(async () => {
        const index = (await slots()).findIndex(row => JSON.stringify(row) === JSON.stringify(old));
        if (index < 0) throw Error('留样已更新，请重开后再试。');
        await put(keys[index],[]);
      })
    };
  }
  return {sessionOnly, fans, addFan, removeFan, recipes};
})();
