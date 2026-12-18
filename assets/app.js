/* らんらんのイラスト帳 — ちゃねぽお絵描きが GitHub Pages に置くページ（ライブラリなし）。
 *
 * データ（アプリが作る）:
 *   config.json               … 題名・チャンネル・時差
 *   data/index.json           … 日ごとの枚数と、新しい12枚
 *   data/days/YYYY-MM-DD.json … その日の絵
 *   data/people.json          … 依頼してくれた人と枚数（ランキング）
 * 視聴者さんの名前・文は、必ず textContent で入れる（HTML として読まない）。
 */
'use strict';
(() => {
  const ICONS = {
    gallery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="14" rx="2"/><path d="M7 21h12a2 2 0 0 0 2-2V8"/><path d="m3 15 4-4 4 4 2-2 4 4"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z"/></svg>',
    tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="13" rx="2"/><path d="m10 9 5 2.5-5 2.5z" fill="currentColor"/><path d="M8 21h8"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    reload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>',
    crayon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M15 3l6 6-10 10H5v-6z"/><path d="M12 6l6 6"/></svg>',
  };
  const FAV_KEY = 'ranran-illust-favs';
  const NEW_MINUTES = 60;
  const WAIT_TRIES = 40; // できたての絵（サイトがまだ用意中）を待つ回数（6秒ごと＝4分）
  const state = {
    config: {}, index: { days: [], latest: [], total: 0 }, days: {}, people: null,
    query: '', sort: 'new', viewing: null, list: [], waitTimer: 0,
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  function el(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key === 'icon') node.append(icon(value));
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const kid of kids.flat()) {
      if (kid === undefined || kid === null || kid === false) continue;
      node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return node;
  }
  function icon(name) {
    const holder = document.createElement('i');
    holder.dataset.icon = name;
    holder.innerHTML = ICONS[name] || ''; // 決まった絵だけ（視聴者さんの文は入らない）
    return holder;
  }
  function fillIcons(root) {
    root.querySelectorAll('i[data-icon]').forEach((holder) => { if (!holder.firstChild) holder.innerHTML = ICONS[holder.dataset.icon] || ''; });
  }
  function toast(text) {
    const old = $('.toast');
    if (old) old.remove();
    const box = el('div', { class: 'toast', role: 'status', text });
    document.body.append(box);
    setTimeout(() => box.remove(), 2200);
  }

  // データ

  async function getJSON(path) {
    const res = await fetch(path + (path.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }
  async function loadIndex() {
    state.index = (await getJSON('data/index.json')) || { days: [], latest: [], total: 0 };
    state.index.days = (state.index.days || []).slice().sort((a, b) => (a.d < b.d ? 1 : -1));
    renderHero();
  }
  async function loadDay(day, fresh) {
    if (!fresh && state.days[day]) return state.days[day];
    const data = await getJSON('data/days/' + day + '.json');
    const items = (data && data.items) || [];
    state.days[day] = items;
    return items;
  }

  // 日付（アプリのパソコンの時刻＝日本時間で区切る）

  function offsetMinutes() { return Number.isFinite(state.config.utc_offset) ? state.config.utc_offset : 540; }
  function todayStr() { return new Date(Date.now() + offsetMinutes() * 60000).toISOString().slice(0, 10); }
  function shiftDay(day, n) { return new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
  function monthDay(day) { const [, m, d] = day.split('-'); return `${+m}月${+d}日`; }
  function slashDay(day) { return day.replaceAll('-', ' / '); }
  function dayOfId(id) { const m = /^(\d{4})(\d{2})(\d{2})-/.exec(id || ''); return m && realDay(`${m[1]}-${m[2]}-${m[3]}`) ? `${m[1]}-${m[2]}-${m[3]}` : ''; }
  // 本当にある日付か（#/day/2026-13-45 のようなリンクで、ページが止まらないように）
  function realDay(day) { const t = Date.parse(day + 'T00:00:00Z'); return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === day; }
  function countOf(day) { const found = state.index.days.find((x) => x.d === day); return found ? found.n : 0; }
  function isNew(item) { return item.at && Date.now() - Date.parse(item.at) < NEW_MINUTES * 60000; }

  // お気に入り（見ている人のブラウザーにだけ残す）

  function favs() { try { return JSON.parse(localStorage.getItem(FAV_KEY)) || {}; } catch (e) { return {}; } }
  function isFav(id) { return !!favs()[id]; }
  function toggleFav(item) {
    const all = favs();
    if (all[item.id]) delete all[item.id];
    else all[item.id] = { id: item.id, d: item.d, t: item.t, at: item.at, n: item.n, x: item.x, i: item.i, s: item.s, w: item.w, h: item.h, saved: Date.now() };
    try { localStorage.setItem(FAV_KEY, JSON.stringify(all)); } catch (e) { toast('このブラウザーでは、お気に入りを残せませんでした'); }
    document.querySelectorAll(`[data-fav="${CSS.escape(item.id)}"]`).forEach((b) => b.classList.toggle('on', !!all[item.id]));
    if (state.viewing && state.viewing.id === item.id) $('.v-fav').classList.toggle('on', !!all[item.id]);
    return !!all[item.id];
  }

  // 見出し

  function renderHero() {
    const cfg = state.config;
    if (cfg.title) { $('#hero-title').textContent = cfg.title; document.title = cfg.title; }
    if (cfg.subtitle) $('#hero-sub').textContent = cfg.subtitle;
    if (cfg.label) $('#hero-label').textContent = cfg.label;
    if (cfg.channel_url) $('#live').href = cfg.channel_url;
    const pics = $('#hero-pics');
    pics.replaceChildren();
    const latest = (state.index.latest || []).slice(0, 3);
    for (let i = 0; i < 3; i++) {
      const item = latest[i];
      pics.append(item
        ? el('a', { class: `polaroid p${i}`, href: '#/p/' + item.id, title: item.x }, el('img', { src: item.s, alt: '', loading: 'lazy' }))
        : el('div', { class: `polaroid p${i} empty`, icon: 'crayon' }));
    }
    pics.append(el('span', { class: 'deco star', icon: 'star' }), el('span', { class: 'deco heart', icon: 'heart' }), el('span', { class: 'deco spark', icon: 'sparkle' }));
    const count = $('#hero-count');
    count.replaceChildren();
    if (state.index.total) count.append(el('span', { text: `ぜんぶで ${state.index.total} 枚` }), el('span', { text: `${state.index.days.length} 日ぶん` }));
    if (state.index.updated) {
      const local = new Date(Date.parse(state.index.updated) + offsetMinutes() * 60000).toISOString(); // らんらんの PC の時刻で
      $('#updated').textContent = `最後に更新: ${slashDay(local.slice(0, 10))}  ${local.slice(11, 16)}`;
    }
  }

  // 日ごとの一覧

  function pickDay(day) {
    if (day) return day;
    const today = todayStr();
    if (countOf(today) || !state.index.days.length) return today;
    return state.index.days[0].d; // 今日まだ無ければ、いちばん新しい日
  }

  async function showDay(day, openId) {
    day = pickDay(day);
    const view = $('#view');
    view.replaceChildren(dayBar(day), listHead(day, null), el('div', { class: 'grid' }, Array.from({ length: 4 }, () => el('div', { class: 'skeleton' }))));
    let items;
    try { items = await loadDay(day, !!openId); } catch (e) { view.append(el('p', { class: 'note', text: '読み込めませんでした。少し待ってから、右の ⟳ を押してね。' })); return; }
    state.list = items;
    drawList(day);
    if (openId) openViewer(openId, day);
  }

  function dayBar(day) {
    const today = todayStr();
    const older = state.index.days.filter((x) => x.d < day);
    const newer = state.index.days.filter((x) => x.d > day).reverse();
    const prev = older[0];
    let next = newer[0];
    if (!next && day < today) next = { d: today, n: countOf(today) };
    const side = (info, cls, label) => info
      ? el('a', { class: 'side ' + cls, href: '#/day/' + info.d }, cls === 'prev' ? icon('left') : null, label, el('small', { text: `${monthDay(info.d)}・${info.n ? info.n + '枚' : 'まだ'}` }), cls === 'next' ? icon('right') : null)
      : el('span', { class: 'side off ' + cls }, label, el('small', { text: cls === 'next' ? `${monthDay(shiftDay(day, 1))}・まだ` : 'これより前はありません' }));
    const pop = el('div', { class: 'pop', hidden: true });
    const dateBtn = el('button', { class: 'datebtn', type: 'button', 'aria-haspopup': 'true', onclick: (e) => { e.stopPropagation(); fillPop(pop, day); pop.hidden = !pop.hidden; } },
      icon('calendar'), el('span', { text: slashDay(day) }), icon('down'));
    const todayBtn = el('button', { class: 'today', type: 'button', disabled: day === today, onclick: () => { location.hash = '#/day/' + today; } }, '今日');
    return el('nav', { class: 'daybar', 'aria-label': '日付' }, side(prev, 'prev', '前の日'), el('div', { class: 'center' }, dateBtn, todayBtn, pop), side(next, 'next', '次の日'));
  }

  function fillPop(pop, day) {
    pop.replaceChildren();
    let month = '';
    for (const info of state.index.days) {
      const m = info.d.slice(0, 7);
      if (m !== month) { month = m; pop.append(el('p', { class: 'month', text: `${m.slice(0, 4)}年${+m.slice(5)}月` })); }
      pop.append(el('a', { href: '#/day/' + info.d, class: info.d === day ? 'on' : '' }, monthDay(info.d), el('small', { text: info.n + '枚' })));
    }
    if (!state.index.days.length) pop.append(el('p', { class: 'month', text: 'まだ絵がありません' }));
  }

  function listHead(day, count) {
    const title = day === todayStr() ? '今日のイラスト' : `${monthDay(day)}のイラスト`;
    const input = el('input', { type: 'search', placeholder: '依頼文・名前でさがす', value: state.query, 'aria-label': '依頼文・名前でさがす',
      oninput: (e) => { state.query = e.target.value; drawGrid(day); } });
    const sort = el('select', { class: 'sort', 'aria-label': '並べ方', onchange: (e) => { state.sort = e.target.value; drawGrid(day); } },
      el('option', { value: 'new', text: '新しい順', selected: state.sort === 'new' }), el('option', { value: 'old', text: '古い順', selected: state.sort === 'old' }));
    const reload = el('button', { class: 'iconbtn', type: 'button', 'aria-label': '読み直す', title: '読み直す', onclick: async (e) => {
      const btn = e.currentTarget; btn.classList.add('spin');
      try { await loadIndex(); await loadDay(day, true); state.list = state.days[day]; drawList(day); toast('新しくしました'); }
      catch (err) { toast('読み込めませんでした'); }
      finally { btn.classList.remove('spin'); }
    } }, icon('reload'));
    const head = el('div', { class: 'listhead' },
      el('h2', {}, title, el('span', { class: 'count', text: (count === null ? '…' : count) + '枚' })),
      el('div', { class: 'tools' }, el('label', { class: 'search' }, icon('search'), input), sort, reload));
    const chips = el('div', { class: 'chips' }, '過去ログ');
    for (const info of state.index.days.filter((x) => x.d !== day).slice(0, 4)) chips.append(el('a', { href: '#/day/' + info.d, text: monthDay(info.d) }));
    const pop = el('div', { class: 'pop', hidden: true });
    chips.append(el('span', { class: 'more' }, el('a', { href: '#', onclick: (e) => { e.preventDefault(); e.stopPropagation(); fillPop(pop, day); pop.hidden = !pop.hidden; } }, '日付一覧 ', icon('down')), pop));
    return el('div', {}, head, chips);
  }

  function drawList(day) {
    const view = $('#view');
    view.replaceChildren(dayBar(day), listHead(day, state.list.length), el('div', { class: 'grid', id: 'grid' }));
    drawGrid(day);
  }

  function visibleItems() {
    const q = state.query.trim().toLowerCase();
    let items = state.list.filter((x) => !q || [x.x, x.n, x.l].some((v) => (v || '').toLowerCase().includes(q)));
    items = items.slice().sort((a, b) => (a.at < b.at ? -1 : 1));
    if (state.sort === 'new') items.reverse();
    return items;
  }

  function drawGrid(day) {
    const grid = $('#grid');
    if (!grid) return;
    const items = visibleItems();
    grid.replaceChildren(...items.map(card));
    const old = $('#view .empty-state');
    if (old) old.remove();
    if (!items.length) {
      const text = state.list.length ? 'さがした言葉の絵は、この日にはありません。' : 'ちゃねぽの「AIイラストをおねがい」で、描いてもらえるよ。';
      grid.after(el('div', { class: 'empty-state' }, el('b', { text: state.list.length ? '見つかりませんでした' : 'この日の絵は、まだありません' }), text));
    }
  }

  function card(item) {
    return el('article', { class: 'card' + (isNew(item) ? ' new' : '') },
      el('button', { class: 'shot', type: 'button', 'aria-label': `${item.n}さんのおねがいを大きく見る`, onclick: () => { location.hash = '#/p/' + item.id; } },
        el('img', { src: item.s || item.i, alt: item.x, loading: 'lazy', width: 480, height: 480 })),
      el('button', { class: 'fav' + (isFav(item.id) ? ' on' : ''), type: 'button', 'data-fav': item.id, 'aria-label': 'お気に入り', onclick: (e) => { e.stopPropagation(); toggleFav(item); } }, icon('heart')),
      el('div', { class: 'card-body' },
        el('div', { class: 'meta' }, el('span', { class: 'who' }, icon('user'), el('span', { text: item.n })), el('time', { datetime: item.at, text: item.t })),
        el('p', { class: 'req', text: item.x })));
  }

  // 大きく見る

  function openViewer(id, day) {
    clearTimeout(state.waitTimer);
    const viewer = $('#viewer');
    let list = visibleItems();
    let at = list.findIndex((x) => x.id === id);
    if (at < 0 && state.query && state.list.some((x) => x.id === id)) {
      state.query = ''; // さがしている言葉に合わない絵（上の3枚の写真など）を開いた → さがすのをやめて、ふつうに出す
      drawList(day);
      list = visibleItems();
      at = list.findIndex((x) => x.id === id);
    }
    viewer.hidden = false;
    document.body.style.overflow = 'hidden';
    const img = $('.v-img');
    const wait = $('.v-wait');
    if (at < 0) {
      state.viewing = null;
      img.hidden = true;
      img.removeAttribute('src');
      wait.hidden = false;
      wait.textContent = 'できたての絵を、サイトに用意しています…（少し待つと出ます）';
      $('.v-who span').textContent = '';
      $('.v-when').textContent = '';
      $('.v-text').textContent = '';
      $('.v-actions').hidden = true;
      $('.v-prev').disabled = $('.v-next').disabled = true;
      waitFor(id, day || dayOfId(id), 0);
      return;
    }
    const item = list[at];
    state.viewing = item;
    wait.hidden = true;
    img.hidden = false;
    img.src = item.i;
    img.alt = item.x;
    $('.v-who span').textContent = item.n + ' さんのおねがい';
    $('.v-when').textContent = `${slashDay(item.d)}  ${item.t}`;
    $('.v-text').textContent = item.x;
    $('.v-actions').hidden = false;
    $('.v-fav').classList.toggle('on', isFav(item.id));
    $('.v-save').href = item.i;
    $('.v-save').setAttribute('download', item.id + (item.i.match(/\.\w+$/) || ['.jpg'])[0]);
    $('.v-prev').disabled = at <= 0;
    $('.v-next').disabled = at >= list.length - 1;
    $('.v-prev').onclick = () => { location.hash = '#/p/' + list[at - 1].id; };
    $('.v-next').onclick = () => { location.hash = '#/p/' + list[at + 1].id; };
  }

  async function waitFor(id, day, tries) {
    if (tries >= WAIT_TRIES) { $('.v-wait').textContent = 'まだ出てきませんでした。少しあとで、もう一度ひらいてね。'; return; }
    state.waitTimer = setTimeout(async () => {
      if ($('#viewer').hidden || location.hash !== '#/p/' + id) return;
      try {
        await loadDay(day, true);
        if (state.days[day].some((x) => x.id === id)) { await loadIndex(); return route(); }
      } catch (e) { /* もう少し待つ */ }
      waitFor(id, day, tries + 1);
    }, tries === 0 ? 1500 : 6000);
  }

  function closeViewer() {
    clearTimeout(state.waitTimer);
    $('#viewer').hidden = true;
    document.body.style.overflow = '';
    state.viewing = null;
    if (location.hash.startsWith('#/p/')) {
      const day = dayOfId(location.hash.slice(4));
      history.replaceState(null, '', '#/day/' + day);
    }
  }

  // ランキング

  async function showRanking(which) {
    const view = $('#view');
    view.replaceChildren(el('div', { class: 'skeleton', style: 'aspect-ratio:auto;height:240px' }));
    try { state.people = (await getJSON('data/people.json')) || { people: [] }; }
    catch (e) { view.replaceChildren(el('p', { class: 'note', text: '読み込めませんでした。少し待ってから、もう一度ひらいてね。' })); return; }
    const month = todayStr().slice(0, 7);
    const rows = (state.people.people || [])
      .map((p) => ({ ...p, score: which === 'all' ? p.c : ((p.m || {})[month] || 0) }))
      .filter((p) => p.score > 0)
      .sort((a, b) => b.score - a.score || (a.n < b.n ? -1 : 1))
      .slice(0, 50);
    const tabs = el('div', { class: 'tabs' },
      el('a', { href: '#/ranking', class: which === 'all' ? '' : 'on', text: `${+month.slice(5)}月` }),
      el('a', { href: '#/ranking/all', class: which === 'all' ? 'on' : '', text: 'ぜんぶ' }));
    const head = el('div', { class: 'listhead' }, el('h2', {}, icon('trophy'), 'たくさん依頼してくれた人'), tabs);
    const list = el('ol', { class: 'rank' }, rows.map((p, i) => el('li', {},
      el('span', { class: 'medal', text: i + 1 }),
      el('span', { class: 'rname', text: p.n }),
      el('span', { class: 'rcount' }, String(p.score), el('small', { text: '枚' })),
      p.id ? el('a', { class: 'rthumb', href: '#/p/' + p.id, 'aria-label': `${p.n}さんの新しい絵` }, el('img', { src: p.s, alt: '', loading: 'lazy' })) : el('span', {}))));
    view.replaceChildren(head, rows.length ? list : el('div', { class: 'empty-state' }, el('b', { text: 'まだだれもいません' }), 'ちゃねぽで絵をおねがいすると、ここにのります。'));
  }

  // お気に入り

  function showFavorites() {
    const items = Object.values(favs()).sort((a, b) => b.saved - a.saved);
    state.list = items;
    const head = el('div', { class: 'listhead' }, el('h2', {}, icon('heart'), 'お気に入り', el('span', { class: 'count', text: items.length + '枚' })));
    const view = $('#view');
    if (!items.length) {
      view.replaceChildren(head, el('div', { class: 'empty-state' }, el('b', { text: 'まだありません' }), '絵の ♡ を押すと、ここに集まります（このブラウザーだけに残ります）。'));
      return;
    }
    view.replaceChildren(head, el('div', { class: 'grid' }, items.map(card)));
  }

  // 道すじ（#/day/2026-12-14 ・ #/p/<番号> ・ #/ranking ・ #/favorites）

  async function route() {
    const hash = location.hash || '#/';
    document.querySelectorAll('.pop').forEach((p) => { p.hidden = true; });
    let nav = 'day';
    let id = '';
    if (hash.startsWith('#/p/')) {
      try { id = decodeURIComponent(hash.slice(4)); } catch (e) { id = ''; } // こわれたリンク（%E0 など）
    }
    if (id && dayOfId(id)) {
      const day = dayOfId(id);
      if (!$('#grid') || !state.list.some((x) => x.id === id)) await showDay(day, id);
      else openViewer(id, day);
    } else if (hash.startsWith('#/p/')) {
      if (!$('#viewer').hidden) closeViewer();
      await showDay(''); // 絵の番号の形ではない → 今日の一覧（4分も「用意しています」と待たない）
    } else {
      if (!$('#viewer').hidden) closeViewer();
      if (hash.startsWith('#/ranking')) { nav = 'ranking'; await showRanking(hash === '#/ranking/all' ? 'all' : 'month'); }
      else if (hash.startsWith('#/favorites')) { nav = 'favorites'; showFavorites(); }
      else {
        const m = /^#\/day\/(\d{4}-\d{2}-\d{2})$/.exec(hash);
        await showDay(m && realDay(m[1]) ? m[1] : '');
      }
    }
    document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === nav));
  }

  // はじめ

  function wire() {
    fillIcons(document);
    document.querySelectorAll('#viewer [data-close]').forEach((x) => x.addEventListener('click', closeViewer));
    $('.v-fav').addEventListener('click', () => { if (state.viewing) toggleFav(state.viewing); });
    $('.v-copy').addEventListener('click', async () => {
      if (!state.viewing) return;
      const url = new URL('p/' + state.viewing.id + '.html', location.href.split('#')[0]).href;
      try { await navigator.clipboard.writeText(url); toast('リンクをコピーしました'); }
      catch (e) { prompt('このリンクをコピーしてね', url); }
    });
    document.addEventListener('keydown', (e) => {
      if ($('#viewer').hidden) return;
      if (e.key === 'Escape') closeViewer();
      else if (e.key === 'ArrowLeft' && !$('.v-prev').disabled) $('.v-prev').click();
      else if (e.key === 'ArrowRight' && !$('.v-next').disabled) $('.v-next').click();
    });
    document.addEventListener('click', (e) => {
      document.querySelectorAll('.pop').forEach((p) => { if (!p.hidden && !p.contains(e.target)) p.hidden = true; });
    });
    window.addEventListener('hashchange', route);
  }

  async function start() {
    wire();
    try { state.config = (await getJSON('config.json')) || {}; } catch (e) { state.config = {}; }
    try { await loadIndex(); } catch (e) { renderHero(); }
    await route();
    document.documentElement.dataset.ready = '1'; // テストの目印
  }

  start();
})();
