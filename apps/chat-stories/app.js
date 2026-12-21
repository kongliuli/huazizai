import { MiniAvgEngine } from './lib/story-runner.js';
import { XhsBridge } from './lib/host-bridge.js';
import { AudioSynth } from './lib/sound-fx.js';
import { PosterExporter } from './poster-exporter.js';
import { STORY_CATALOG, getStoryMeta } from './catalog.js';

const $ = (id) => document.getElementById(id);
const bridge = new XhsBridge('chat-stories-v1');
const audio = new AudioSynth();
audio.muted = true;
let engine = null;
let currentMeta = null;
let busy = false;
let poster = '';
let playback = 0;
let loadSeq = 0;
let fastForward = false;
let following = true;

const say = (text) => { $('status').textContent = text; };
const storyUrl = (meta) => `../../games/chat-stories/${meta.source === 'office-rectify' ? 'office-rectify/stories' : 'stories'}/${meta.file}`;
const storageKey = () => `unlocked_endings:${currentMeta.id}`;
const resultFile = () => `${currentMeta.id}-result.png`;

function stats() {
  $('stats').replaceChildren();
  for (const d of engine.story.meta.stats) {
    const box = document.createElement('div');
    box.className = 'stat-item';
    const label = document.createElement('p');
    label.textContent = `${d.name} ${engine.stats[d.id]}${d.unit || ''}`;
    const bar = document.createElement('progress');
    bar.max = d.max;
    bar.value = engine.stats[d.id];
    bar.setAttribute('aria-label', d.name);
    box.append(label, bar);
    $('stats').append(box);
  }
}

function message(speaker, text, mine = false) {
  const row = document.createElement('div');
  row.className = `message${mine ? ' mine' : ''}`;
  const avatar = document.createElement('span');
  avatar.className = 'avatar';
  avatar.textContent = mine ? '我' : speaker.slice(-2);
  const content = document.createElement('div');
  const name = document.createElement('p');
  name.className = 'sender';
  name.textContent = speaker;
  const bubble = document.createElement('p');
  bubble.className = 'bubble';
  bubble.textContent = text;
  content.append(name, bubble);
  row.append(avatar, content);
  $('dialogue').append(row);
  scrollChat();
  return row;
}

function scrollChat() {
  if (following) $('dialogue').scrollTop = $('dialogue').scrollHeight;
  else $('new-message').hidden = false;
}

$('dialogue').addEventListener('scroll', () => {
  const log = $('dialogue');
  following = log.scrollHeight - log.clientHeight - log.scrollTop < 35;
  if (following) $('new-message').hidden = true;
});
$('new-message').addEventListener('click', () => { following = true; $('new-message').hidden = true; scrollChat(); });
$('skip').addEventListener('click', () => { fastForward = true; });
$('replay-log').addEventListener('click', () => {
  $('play').hidden = false;
  $('ending').hidden = true;
  $('choices').replaceChildren();
  const backBtn = document.createElement('button');
  backBtn.id = 'return-ending';
  backBtn.type = 'button';
  backBtn.className = 'choice-btn';
  backBtn.textContent = '返回结局';
  backBtn.addEventListener('click', () => {
    $('play').hidden = true;
    $('ending').hidden = false;
    $('choices').replaceChildren();
  });
  $('choices').append(backBtn);
  document.querySelector('.reply-label').hidden = true;
  $('skip').hidden = true;
  scrollChat();
});

async function node(n) {
  const run = ++playback;
  busy = true;
  fastForward = false;
  $('skip').hidden = false;
  $('choices').replaceChildren();
  document.querySelector('.reply-label').hidden = true;
  $('play').hidden = false;
  $('ending').hidden = true;
  const chat = n.chat;
  $('speaker').textContent = chat?.room || n.speaker;
  const time = document.createElement('p');
  time.className = 'chat-time';
  time.textContent = chat?.time || '新的会话';
  $('dialogue').append(time);
  stats();
  scrollChat();
  for (const m of chat?.messages || [{ speaker: n.speaker, text: n.text }]) {
    const typing = message(m.speaker, '正在输入…');
    typing.classList.add('typing');
    if (!fastForward) await new Promise((resolve) => setTimeout(resolve, Math.min(1500, 500 + m.text.length * 22)));
    typing.remove();
    if (run !== playback) return;
    message(m.speaker, m.text);
    audio.playClick();
    if (!fastForward) await new Promise((resolve) => setTimeout(resolve, 320));
    if (run !== playback) return;
  }
  n.choices.forEach((choice, index) => {
    const button = document.createElement('button');
    button.className = 'choice-btn';
    button.textContent = choice.label;
    button.addEventListener('click', () => choose(index, button));
    $('choices').append(button);
  });
  $('skip').hidden = true;
  document.querySelector('.reply-label').hidden = false;
  busy = false;
  scrollChat();
}

async function choose(index, button) {
  if (busy || !button.isConnected) return;
  busy = true;
  const run = playback;
  try {
    audio.playClick();
    const reply = engine.getCurrentNode().choices[index].label;
    const result = engine.choose(index);
    if (!result) return;
    message('我', reply, true);
    $('barrage').textContent = result.barrage;
    if (result.type === 'node') {
      await node(result.node);
      return;
    }
    const ending = result.ending;
    $('play').hidden = true;
    $('ending').hidden = false;
    $('ending-title').textContent = `${ending.rank} · ${ending.title}`;
    $('comment').textContent = ending.comment;
    stats();
    poster = PosterExporter.renderCard({
      ...(currentMeta && currentMeta.title ? { brand: `${currentMeta.title} / 我的故事结局` } : {}),
      badge: ending.rank.split(' · ')[0],
      color: ending.shareColor,
      summary: ending.shareSummary,
      route: engine.history.slice(-2).map((h) => engine.story.nodes[h.nodeId].choices.find((c) => c.label === h.choiceLabel)?.shareLabel || h.choiceLabel),
      title: ending.shareTitle,
      subtitle: `${currentMeta.title} · 本局结果`,
      stats: engine.story.meta.stats.map((d) => ({ label: d.name, value: engine.stats[d.id] + (d.unit || '') })),
      bodyLines: [ending.comment, ending.tag],
      footerTag: '游戏剧情与数字仅供娱乐，不构成法律建议',
    });
    $('poster').src = poster;
    $('copy-text').value = `${ending.shareTitle}。\n${ending.shareSummary}\n这局选过：${engine.history.slice(-2).map((h) => engine.story.nodes[h.nodeId].choices.find((c) => c.label === h.choiceLabel)?.shareLabel || h.choiceLabel).join('；')}。\n#群聊互动剧\n虚构故事，仅供娱乐。`;
    await engine.unlockEnding(ending);
    if (engine.persisted === false) say('收藏未能持久保存，本次会话仍可查看。');
  } catch (error) {
    say(error.message);
  } finally {
    if (run === playback) busy = false;
  }
}

function fillStorySelect() {
  $('story-select').replaceChildren();
  for (const story of STORY_CATALOG) {
    const option = document.createElement('option');
    option.value = story.id;
    option.textContent = story.title;
    $('story-select').append(option);
  }
}

function showCatalog() {
  loadSeq += 1;
  playback += 1;
  busy = false;
  currentMeta = null;
  engine = null;
  poster = '';
  $('site-title').textContent = '群聊互动剧';
  $('game').hidden = true;
  $('catalog').hidden = false;
  $('game-menu').hidden = true;
  $('game-menu').open = false;
  $('ending').hidden = true;
  $('dialogue').replaceChildren();
  say('');
  history.replaceState(null, '', './');
}

async function loadStory(id, { replace = true } = {}) {
  const meta = getStoryMeta(id);
  if (!meta) return showCatalog();
  const seq = ++loadSeq;
  try {
    say('正在加载剧本…');
    const response = await fetch(storyUrl(meta));
    if (seq !== loadSeq) return;
    if (!response.ok) throw new Error('剧本加载失败，请刷新重试。');
    const storyData = await response.json();
    if (seq !== loadSeq) return;
    const storyStorageKey = `unlocked_endings:${meta.id}`;
    const nextEngine = new MiniAvgEngine(storyData, {
      getStorage: (key, fallback) => bridge.getStorage(`${storyStorageKey}:${key}`, fallback),
      setStorage: (key, value) => bridge.setStorage(`${storyStorageKey}:${key}`, value),
    });
    playback += 1;
    busy = true;
    currentMeta = meta;
    engine = nextEngine;
    poster = '';
    $('story-select').value = meta.id;
    $('site-title').textContent = meta.title;
    $('catalog').hidden = true;
    $('game').hidden = false;
    $('game-menu').hidden = false;
    $('ending').hidden = true;
    $('dialogue').replaceChildren();
    $('barrage').textContent = '这一次，试试不同的选择。';
    say('');
    if (replace) history.replaceState(null, '', `?story=${encodeURIComponent(meta.id)}`);
    following = true;
    $('new-message').hidden = true;
    node(engine.reset());
  } catch (error) {
    if (seq !== loadSeq) return;
    const detail = error?.message || '剧本加载失败，请刷新重试。';
    if (currentMeta && engine) {
      $('story-select').value = currentMeta.id;
      say(`无法切换到「${meta.title}」：${detail}（已保留当前剧本）`);
      return;
    }
    currentMeta = null;
    engine = null;
    poster = '';
    $('site-title').textContent = '群聊互动剧';
    $('game').hidden = true;
    $('catalog').hidden = false;
    $('game-menu').hidden = true;
    $('game-menu').open = false;
    $('ending').hidden = true;
    $('dialogue').replaceChildren();
    say(`无法加载「${meta.title}」：${detail} 请检查网络后重试或重新选择剧本。`);
  }
}

$('reset').addEventListener('click', () => { if (engine) { following = true; $('new-message').hidden = true; $('dialogue').replaceChildren(); node(engine.reset()); $('barrage').textContent = '新的一局，从第一条消息开始。'; say(''); } });
$('sound').addEventListener('click', () => { audio.muted = !audio.muted; $('sound').textContent = `音效：${audio.muted ? '关' : '开'}`; $('sound').setAttribute('aria-pressed', String(!audio.muted)); });
$('save').addEventListener('click', async () => { if (!poster) return; $('save').disabled = true; try { say(await bridge.saveDataUrlToAlbum(poster, resultFile())); } catch { say('保存未完成，请重试，预览仍保留。'); } finally { $('save').disabled = false; } });
$('copy').addEventListener('click', async () => { try { say(await bridge.shareToNote({ text: $('copy-text').value })); } catch { say('复制未完成，可手动选择上方文案。'); } });
$('gallery').addEventListener('click', async () => { if (!engine || !currentMeta) return; const seq = loadSeq; const meta = currentMeta; const activeEngine = engine; const raw = await bridge.getStorage(`unlocked_endings:${meta.id}:unlocked_endings`, []); if (seq !== loadSeq || currentMeta !== meta || engine !== activeEngine) return; const ids = Array.isArray(raw) ? raw : []; $('collection-title').textContent = `${meta.title} · 结局图鉴`; $('list').replaceChildren(); for (const ending of activeEngine.story.endings) { const row = document.createElement('p'); row.className = 'gallery-item'; row.textContent = ids.includes(ending.id) ? `${ending.rank} · ${ending.title}` : '??? · 未解锁'; $('list').append(row); } $('collection').showModal(); });
$('close').addEventListener('click', () => $('collection').close());
$('collection').addEventListener('click', (event) => { if (event.target === $('collection')) $('collection').close(); });
$('collection').addEventListener('close', () => { $('gallery')?.focus(); });
$('back-catalog').addEventListener('click', showCatalog);
$('story-select').addEventListener('change', (event) => loadStory(event.target.value));

for (const story of STORY_CATALOG) {
  const card = document.createElement('article');
  card.className = 'story-card';
  card.innerHTML = `<h3></h3><p></p><button>开始这一局</button>`;
  card.querySelector('h3').textContent = story.title;
  card.querySelector('p').textContent = story.description;
  card.querySelector('button').addEventListener('click', () => loadStory(story.id));
  $('story-list').append(card);
}
fillStorySelect();
const initial = new URLSearchParams(location.search).get('story');
if (initial && getStoryMeta(initial)) loadStory(initial, { replace: false });


