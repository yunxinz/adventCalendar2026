/* Advent 2026
   Reads calendar.js, keeps each door shut until its midnight, shows the day's clue and then, on the visitor's click,
   the photograph with its words, and plays the song. Nothing leaves the browser: the schedule is read from the visitor's clock, progress stays in localStorage.
   To see every door while you fill the calendar, type adventAdmin() in the console (or open the page with ?admin). */
(() => {
  'use strict';

  const D = window.ADVENT;
  const $ = (sel, root = document) => root.querySelector(sel);
  const notice = $('#notice');

  if (!D || typeof D !== 'object') {
    notice.textContent = 'calendar.js 没有加载，或者文件里有语法错误。浏览器控制台会指出出错的那一行。';
    notice.hidden = false;
    return;
  }

  // ---------- small helpers ----------
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fill = (text, vars) => String(text ?? '').replace(/\{(\w+)\}/g, (whole, key) => (vars && vars[key] != null ? vars[key] : whole));
  // a Chinese sentence may break between any two characters; each word is wrapped so that a line never splits one
  let segmenter = null;
  try { segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(D.lang || 'zh', { granularity: 'word' }) : null; } catch (err) { /* an unknown language tag */ }
  const phrase = (text) => {
    const plain = String(text ?? '');
    if (!segmenter || !/[\u3400-\u9fff]/.test(plain)) return esc(plain);
    const tokens = [];
    for (const { segment, isWordLike } of segmenter.segment(plain)) {
      const last = tokens[tokens.length - 1];
      // the possessive 的 belongs to the word before it
      if (segment === '的' && last && last[1]) last[0] += segment;
      else tokens.push([segment, isWordLike]);
    }
    return tokens.map(([text, word]) => (word ? `<span class="w">${esc(text)}</span>` : esc(text))).join('');
  };
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const round1 = (n) => Math.round(n * 10) / 10;

  const problems = [];
  const complain = (message) => {
    if (problems.includes(message)) return;
    problems.push(message);
    notice.innerHTML = `<strong>calendar.js 有几处要改：</strong>${problems.map((p) => `<br>${esc(p)}`).join('')}`;
    notice.hidden = false;
  };

  // ---------- the days ----------
  const copy = D.copy || {};
  // with slice on, a door first shows a round, enlarged piece of the photograph; off, the day's own square picture (the clue) in that window
  const SLICE = D.slice === true;
  const ratioOf = (ratio) => {
    const m = /^\s*(\d+(?:\.\d+)?)\s*[:/]\s*(\d+(?:\.\d+)?)\s*$/.exec(String(ratio || ''));
    return m ? Number(m[1]) / Number(m[2]) : 0;
  };

  const days = (Array.isArray(D.days) ? D.days : []).map((entry, i) => {
    const d = entry && typeof entry === 'object' ? entry : {};
    return {
      ...d,
      day: Number.isInteger(d.day) && d.day > 0 ? d.day : i + 1,
      hint: String(d.hint ?? ''),
      title: String(d.title ?? ''),
      description: String(d.description ?? ''),
      dateTaken: String(d.dateTaken ?? ''),
      location: String(d.location ?? ''),
      tag: String(d.tag ?? ''),
      fullPhoto: String(d.fullPhoto ?? ''),
      thumb: String(d.thumb ?? ''),
      ratio: String(d.ratio ?? ''),
      slice: { x: 50, y: 50, zoom: 2.5, ...(d.slice && typeof d.slice === 'object' ? d.slice : {}) },
    };
  }).sort((a, b) => a.day - b.day);

  if (days.length !== 25) complain(`days 里有 ${days.length} 天，advent calendar 要 25 天。`);
  // a word left out is no mistake: its place shows nothing (preview mode names the empty fields at the foot of the slip)
  for (const d of days) {
    if (SLICE) {
      if (!(d.slice.x >= 0 && d.slice.x <= 100)) complain(`第 ${d.day} 天的 slice.x 要在 0 到 100 之间。`);
      if (!(d.slice.y >= 0 && d.slice.y <= 100)) complain(`第 ${d.day} 天的 slice.y 要在 0 到 100 之间。`);
      if (!(d.slice.zoom >= 1 && d.slice.zoom <= 6)) complain(`第 ${d.day} 天的 slice.zoom 要在 1 到 6 之间。`);
    }
    if (d.ratio && !ratioOf(d.ratio)) complain(`第 ${d.day} 天的 ratio（"${d.ratio}"）看不懂，写成 "3:4" 这样的。`);
  }

  // the song: a sound file of the project (music/…) or a web address. "" leaves the page without music.
  // A path that leads nowhere is named in the notice once the browser has tried to open it
  const song = String(D.music || '').trim();

  // ---------- the schedule: a door opens at 00:00 of its day, in the given time zone ----------
  const schedule = D.schedule || {};
  const zone = String(schedule.timezone || 'Asia/Hong_Kong');
  const clockOptions = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' };
  let clock;
  try {
    clock = new Intl.DateTimeFormat('en-CA', { ...clockOptions, timeZone: zone });
  } catch (err) {
    clock = new Intl.DateTimeFormat('en-CA', { ...clockOptions, timeZone: 'UTC' });
    complain(`schedule.timezone（"${zone}"）不是有效的时区，先按 UTC 算。写成 "Asia/Hong_Kong" 这样的。`);
  }

  const firstMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(schedule.firstDay || '').trim());
  if (!firstMatch) complain('schedule.firstDay 要写成 "2026-12-01" 这样的日期，先按 2026 年 12 月 1 日算。');
  const firstUtc = firstMatch ? Date.UTC(+firstMatch[1], +firstMatch[2] - 1, +firstMatch[3]) : Date.UTC(2026, 11, 1);

  const parts = (date) => {
    const o = {};
    for (const p of clock.formatToParts(date)) o[p.type] = p.value;
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, min: +o.minute, s: +o.second };
  };
  const dayUtc = (offset) => firstUtc + offset * 864e5;
  // how many midnights have passed since the first day, where the reader is in the calendar's time zone
  const dayIndex = (date) => {
    const p = parts(date);
    return Math.round((Date.UTC(p.y, p.m - 1, p.d) - firstUtc) / 864e5);
  };
  // the instant at which the calendar day "first day + offset" begins in that time zone
  const midnight = (offset) => {
    const want = dayUtc(offset);
    let guess = want;
    for (let i = 0; i < 4; i++) {
      const p = parts(new Date(guess));
      const there = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
      const next = want + guess - there;
      if (next === guess) break;
      guess = next;
    }
    return guess;
  };
  const monthDay = (offset) => {
    const date = new Date(dayUtc(offset));
    return `${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`;
  };
  const shortDate = (offset) => {
    const date = new Date(dayUtc(offset));
    return `${date.getUTCMonth() + 1}.${date.getUTCDate()}`;
  };
  const duration = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (d) return `${d} 天 ${h} 小时`;
    if (h) return `${h} 小时 ${m} 分`;
    if (m) return `${m} 分 ${s % 60} 秒`;
    return `${s} 秒`;
  };

  const count = days.length;
  const words = {
    start: monthDay(0), end: monthDay(count - 1), startShort: shortDate(0), endShort: shortDate(count - 1),
    count,
  };
  const t = (key, extra) => fill(copy[key], extra ? { ...words, ...extra } : words);

  // ---------- what stays in the browser: opened doors, preview mode ----------
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)) ?? null; } catch (err) { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* no storage: it simply does not persist */ } },
  };
  const KEY_ADMIN = 'advent-admin';
  const KEY_PROGRESS = 'advent-progress';
  const KEY_PREVIEW = 'advent-progress-preview';

  const params = new URLSearchParams(location.search);
  let admin = params.has('admin') || store.get(KEY_ADMIN) === true;
  const previewed = new Set(); // shown as revealed for this visit only: ?reveal=1-12 (it switches preview mode on)
  const revealParam = params.get('reveal');
  if (revealParam) {
    admin = true;
    if (revealParam.trim().toLowerCase() === 'all') days.forEach((d) => previewed.add(d.day));
    for (const part of revealParam.split(/[,\s]+/)) {
      const m = /^(\d+)(?:-(\d+))?$/.exec(part);
      if (!m) continue;
      for (let n = +m[1]; n <= +(m[2] || m[1]); n++) previewed.add(n);
    }
  }
  if (params.has('admin') || revealParam) {
    // both were for one visit: left in the address, they would bring preview mode back at every reload
    params.delete('admin');
    params.delete('reveal');
    try { history.replaceState(null, '', `${location.pathname}${params}${location.hash}`); } catch (err) { /* some browsers refuse on file:// */ }
  }

  let progress = store.get(admin ? KEY_PREVIEW : KEY_PROGRESS) || {};
  const saveProgress = () => store.set(admin ? KEY_PREVIEW : KEY_PROGRESS, progress);

  // ---------- elements ----------
  const grid = $('#door-grid');
  const action = $('#action');
  const actionLabel = $('#action-label');
  const progressLine = $('#progress');
  const pane = $('#pane');
  const paneDay = $('#pane-day');
  const restView = $('#rest');
  const restFit = $('#rest-fit');
  const view = $('#view');
  const fit = $('#fit');
  const mask = $('#mask');
  const hit = $('#hit');
  const pick = $('#pick');
  const slip = $('#slip');
  const slipInner = $('#slip-inner');
  const sheetRule = $('.slip__rule');
  const closeButton = $('#close');
  const adminChip = $('#admin');
  const quiet = [$('.card'), $('main'), $('.back'), $('#admin')];

  // ---------- the words that do not change with a door ----------
  document.documentElement.lang = D.lang || document.documentElement.lang;
  document.title = D.title || 'Advent Calendar';
  $('#headline').textContent = D.title || '';
  $('#name').textContent = fill(D.ribbon, words);
  $('#name').hidden = !String(D.ribbon ?? '').trim();
  $('#intro').innerHTML = phrase(fill(D.intro, words));
  $('#calendar-label').textContent = t('calendarLabel');
  closeButton.setAttribute('aria-label', t('close'));
  closeButton.title = t('close');
  $('.admin__text').textContent = t('adminOn');
  $('#admin-exit').textContent = t('adminOff');

  const closing = D.closing || {};
  $('#signoff').textContent = closing.signOff || '';
  $('#message').innerHTML = phrase(fill(closing.message, words));
  $('#lines').replaceChildren(...(closing.lines || []).map((line) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = 'link';
    a.href = line.href || '#';
    a.textContent = fill(line.label, words);
    li.append(a);
    return li;
  }));
  if (closing.stamp) $('#stamp').style.backgroundImage = `url("${String(closing.stamp).replace(/["\\)/]/g, '')}")`;
  $('#imprint').textContent = fill(closing.imprint, words);

  const credits = days.filter((d) => d.credit && (d.credit.text || d.credit.url));
  if (credits.length) {
    const ul = document.createElement('ul');
    ul.className = 'back__credits';
    ul.replaceChildren(...credits.map((d) => {
      const li = document.createElement('li');
      li.textContent = `第 ${d.day} 天的照片：`;
      const a = document.createElement('a');
      a.className = 'link';
      a.href = d.credit.url || '';
      a.textContent = d.credit.text || d.credit.url;
      if (/^https?:/i.test(a.href)) { a.target = '_blank'; a.rel = 'noopener'; }
      li.append(a);
      return li;
    }));
    $('.back__imprint').before(ul);
  }

  // The stripes: rows of filled blocks
  document.querySelectorAll('.stripe').forEach((stripe) => {
    stripe.replaceChildren(...Array.from({ length: 80 }, () => document.createElement('i')));
  });

  // ---------- the doors ----------
  const doorEls = days.map((d) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = `day-${d.day}`;
    b.className = 'door';
    b.dataset.day = d.day;
    b.dataset.rise = '';
    b.style.setProperty('--i', (2.8 + d.day * 0.12).toFixed(2));
    b.innerHTML = '<span class="door__well"><span class="view view--cover" data-mode="hidden"><span class="view__fit"><span class="view__mask"></span></span></span>'
      + `<span class="door__chip">${d.day}</span></span><span class="door__flap"><span class="door__num">${d.day}</span></span>`;
    b.addEventListener('click', () => openDoor(d));
    return b;
  });
  grid.append(...doorEls);

  // ---------- door states ----------
  let todayIdx = -1;
  const isRevealed = (d) => previewed.has(d.day) || progress[d.day] === 'reveal';
  const stateOf = (d) => {
    if (isRevealed(d)) return 'revealed';
    if (progress[d.day] === 'peek') return 'peeked';
    if (!admin && todayIdx < d.day - 1) return 'locked';
    return todayIdx === d.day - 1 ? 'today' : 'ready';
  };
  const doorLabel = (d, state) => `第 ${d.day} 天，${monthDay(d.day - 1)}，${
    state === 'locked' ? '还没到时间' : state === 'revealed' ? '看照片' : state === 'peeked' ? '接着看' : '开门'}`;

  // ---------- the frame at rest: the photographs already revealed, changing slowly ----------
  let coverKey = '';
  let coverAt = 0;
  let coverTimer = 0;
  function renderCovers() {
    // only what has been revealed: a day still at its clue keeps its photograph for the reveal
    const sources = days.filter((d) => isRevealed(d) && d.fullPhoto).slice(-4).reverse();
    const key = sources.map((d) => d.fullPhoto).join('|');
    if (key === coverKey) return;
    coverKey = key;
    clearInterval(coverTimer);
    coverAt = 0;
    if (sources.length) restView.style.setProperty('--ar', ratioOf(sources[0].ratio) || 0.75);
    restFit.replaceChildren(...sources.map((d, i) => {
      const img = new Image();
      img.className = 'cover';
      img.alt = '';
      img.src = d.fullPhoto;
      if (i === 0) img.classList.add('is-on');
      return img;
    }));
    if (sources.length > 1) {
      coverTimer = setInterval(() => {
        const imgs = restFit.children;
        imgs[coverAt].classList.remove('is-on');
        coverAt = (coverAt + 1) % imgs.length;
        imgs[coverAt].classList.add('is-on');
      }, 6400);
    }
  }

  function refresh() {
    todayIdx = dayIndex(new Date());
    let opened = 0;
    days.forEach((d, i) => {
      const el = doorEls[i];
      const state = stateOf(d);
      el.dataset.state = state;
      el.setAttribute('aria-label', doorLabel(d, state));
      if (state === 'peeked' || state === 'revealed') opened += 1;
      // behind the flap: an empty white frame until the door has been opened, come its day or not;
      // then the day's square picture, dimmed while the day is still at its clue
      const mini = el.querySelector('.view');
      const well = mini.querySelector('.view__mask');
      const picture = state === 'peeked' || state === 'revealed' ? (d.thumb || d.fullPhoto) : '';
      mini.dataset.mode = picture ? 'full' : 'hidden';
      let img = well.querySelector('img');
      if (!picture) {
        if (img) img.remove();
      } else {
        if (!img) {
          img = new Image();
          img.alt = '';
          img.onload = () => mini.style.setProperty('--ar', img.naturalWidth / img.naturalHeight);
          well.append(img);
        }
        if (img.getAttribute('src') !== picture) img.src = picture;
      }
    });

    if (todayIdx < 0 || !days.length) {
      action.dataset.mode = 'before';
      actionLabel.textContent = t('actionBefore', { date: monthDay(0) });
    } else {
      const d = days[Math.min(todayIdx, days.length - 1)];
      const state = stateOf(d);
      action.dataset.mode = 'day';
      action.dataset.day = d.day;
      actionLabel.textContent = state === 'revealed' || state === 'peeked' ? t('actionAgain') : t('actionToday');
    }
    progressLine.textContent = t('progress', { opened, count });
    adminChip.hidden = !admin;
    document.body.classList.toggle('is-admin', admin);
    renderCovers();
  }

  // ---------- the pane: one door at a time ----------
  // locked: the day has not come; peek: the clue sits in a round window; reveal: the whole photograph with its words
  const current = { day: null, locked: false, revealed: false, zoomed: false };
  let token = 0; // only the latest day asked for may change the pane
  let loading = false; // the clue is still on its way: the window stays shut
  let fullReady = false; // the photograph is in the page, so the reveal can be shown
  let fullImg = null; // the photograph's element, from the moment it is put in the frame

  const shown = () => (!current.day ? 'rest' : current.locked ? 'locked' : current.revealed ? 'reveal' : 'peek');

  function applySlice(d) {
    view.style.setProperty('--ar', ratioOf(d.ratio) || 0.75);
    view.style.setProperty('--fx', clamp(d.slice.x, 0, 100));
    view.style.setProperty('--fy', clamp(d.slice.y, 0, 100));
    view.style.setProperty('--z', clamp(d.slice.zoom, 1, 6));
  }

  // the round window: shut, the clue, or the whole photograph. With slice on, "zoomed" is the round piece of the photograph
  const viewMode = () => (current.locked ? 'hidden' : current.revealed ? (fullReady ? 'full' : 'peek') : SLICE && !current.zoomed ? 'full' : 'peek');

  // the window follows the day's state. A reveal whose photograph did not arrive leaves an empty white frame
  function syncMode() {
    view.dataset.mode = viewMode();
    view.classList.toggle('is-empty', view.dataset.mode === 'full' && !(fullImg && fullImg.isConnected));
  }

  function loadPhoto(d) {
    const my = ++token;
    loading = true;
    fullReady = !d.fullPhoto;
    fullImg = null;
    // change the picture with no movement of its own; the opening that follows is the movement
    view.classList.add('is-still');
    view.dataset.mode = 'hidden';
    view.classList.remove('is-empty');
    void view.offsetWidth;
    view.classList.remove('is-still');
    if (current.locked) {
      // a locked day shows nothing at all, neither its clue nor its photograph: the same empty frame as when no day is picked
      mask.replaceChildren();
      mask.classList.remove('is-blank');
      view.style.setProperty('--ar', restView.style.getPropertyValue('--ar') || 0.75);
      loading = false;
      return;
    }

    const full = new Image();
    full.className = 'view__full';
    full.alt = `第 ${d.day} 天的照片`;
    full.decoding = 'async';
    fullImg = d.fullPhoto ? full : null;
    const clue = new Image();
    clue.className = 'view__thumb';
    clue.alt = '';
    clue.decoding = 'async';
    // the clue is the day's square picture, lying over the photograph (with slice on, the photograph itself serves);
    // a day already revealed goes straight to the photograph and does not fetch the clue
    const wanted = [];
    if (d.thumb && !SLICE && !current.revealed) wanted.push(['缩略图', clue, d.thumb]);
    if (d.fullPhoto) wanted.push(['照片', full, d.fullPhoto]);
    mask.replaceChildren(...wanted.map(([, img]) => img));
    mask.classList.remove('is-blank');

    let opened = false;
    const open = () => {
      opened = true;
      loading = false;
      syncMode();
    };
    const nothingLeft = () => {
      // no picture came: an empty white window
      mask.classList.add('is-blank');
      open();
    };
    // called after each picture arrives or fails
    const settle = () => {
      if (opened) {
        syncMode();
        return;
      }
      // the window opens on the clue; a day without one opens on the photograph, as soon as that is in
      const first = wanted[0][1];
      const lead = first.isConnected ? first : wanted[1] && wanted[1][1];
      if (lead && lead.complete && lead.naturalWidth) open();
      else if (!wanted.some(([, other]) => other.isConnected)) nothingLeft();
    };
    wanted.forEach(([what, img, src]) => {
      img.onload = () => {
        if (my !== token) return;
        if (img === full) {
          fullReady = true;
          view.style.setProperty('--ar', img.naturalWidth / img.naturalHeight);
        }
        settle();
      };
      img.onerror = () => {
        if (my !== token) return;
        complain(`第 ${d.day} 天的${what}（${src}）打不开，检查一下路径和文件名。`);
        img.remove();
        if (img === full) fullReady = true; // nothing left to wait for: the reveal shows an empty frame
        settle();
      };
      img.src = src;
    });
    settle();
  }

  const paragraphs = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean)
    .map((line) => `<p>${phrase(line)}</p>`).join('');

  function slicerHtml(d) {
    const key = (k, delta, label) => `<button class="key" type="button" data-k="${k}" data-d="${delta}">${label}</button>`;
    return '<div class="slicer">'
      + `<p class="slicer__label">${esc(t('sliceTool'))}</p>`
      + `<p class="slicer__value" id="slice-value">slice: { x: ${round1(d.slice.x)}, y: ${round1(d.slice.y)}, zoom: ${round1(d.slice.zoom)} }</p>`
      + '<div class="slicer__row">'
      + key('x', -2, 'x −') + key('x', 2, 'x +') + key('y', -2, 'y −') + key('y', 2, 'y +') + key('zoom', -0.1, '远一点') + key('zoom', 0.1, '近一点')
      + '<button class="key" type="button" data-act="copy">' + esc(t('copy')) + '</button>'
      + `<button class="key" type="button" data-act="toggle">${current.zoomed ? '看整张' : '看切片'}</button>`
      + '</div></div>';
  }

  // a word left out shows nothing. In preview mode the foot of the slip names the fields of the day that are still empty
  const gaps = (d) => {
    const left = ['hint', 'dateTaken', 'location', 'description'].filter((field) => !d[field]);
    return admin && left.length ? `<p class="slip__gaps">还没写：${left.join('、')}</p>` : '';
  };

  function renderSlip() {
    const d = current.day;
    const state = shown();
    let html = '';
    if (!d) {
      html = `<p class="slip__prompt">${phrase(t('prompt'))}</p>`;
    } else if (state === 'locked') {
      const left = midnight(d.day - 1) - Date.now();
      html = `<h2 class="slip__title">${esc(t('locked'))}</h2>`
        + `<p class="slip__text">${esc(t('lockedBody', { date: monthDay(d.day - 1) }))}</p>`
        + `<p class="slip__soon" data-countdown>${esc(left < 60000 ? t('lockedNow') : t('lockedSoon', { time: duration(left) }))}</p>`;
    } else if (state === 'peek') {
      html = (d.hint ? `<h2 class="slip__title">${phrase(d.hint)}</h2>` : '')
        + `<p class="slip__text">${phrase(t('guess'))}</p>`
        + `<div class="slip__row"><button class="btn" type="button" data-act="reveal">${esc(t('reveal'))}</button></div>`
        + gaps(d);
    } else {
      const meta = [d.dateTaken, d.location, d.tag].filter(Boolean).join(' · ');
      // the heading is the day's own title, or else the date and the place
      const heading = d.title || meta;
      const next = days[days.indexOf(d) + 1];
      html = (heading ? `<h2 class="slip__title">${phrase(heading)}</h2>` : '')
        + (d.title && meta ? `<p class="slip__meta">${esc(meta)}</p>` : '')
        // the clue stays, as a quotation above the words that answer it
        + (d.hint ? `<p class="slip__hint">${phrase(d.hint)}</p>` : '')
        + (d.description ? `<div class="slip__text">${paragraphs(d.description)}</div>` : '')
        + ((SLICE || (next && stateOf(next) !== 'locked'))
          ? '<div class="slip__row">'
            + (SLICE ? `<button class="btn btn--quiet" type="button" data-act="replay">${esc(t('replay'))}</button>` : '')
            + (next && stateOf(next) !== 'locked' ? `<button class="btn" type="button" data-act="next">${esc(t('next'))}</button>` : '')
            + '</div>'
          : '')
        + gaps(d);
    }
    // with slice on, the tool that places the slice sits under the day's words in preview mode, at the clue and after the reveal
    if (d && admin && SLICE) html += slicerHtml(d);
    // a day whose reveal has no words yet: the sheet keeps the height it has at rest, not the height of a day with words
    slip.classList.toggle('is-bare', !!d && state === 'reveal' && !(d.title || d.dateTaken || d.location || d.tag || d.hint || d.description));
    slipInner.innerHTML = html;
    slip.classList.remove('is-in');
    void slip.offsetWidth;
    slip.classList.add('is-in');

    const pickable = state === 'peek' && !(admin && SLICE);
    hit.hidden = !pickable;
    if (pickable) hit.setAttribute('aria-label', t('reveal'));
    // the crosshair that takes the slice's centre is over the photograph only while the whole of it is shown
    pick.hidden = !(SLICE && d && admin && !current.locked && !current.zoomed);
    view.setAttribute('aria-hidden', state === 'rest' || state === 'locked');
    // until the reveal the photograph does not give its title away
    const full = mask.querySelector('.view__full');
    if (d && full) full.alt = state === 'peek' ? `第 ${d.day} 天的照片` : (d.title || `第 ${d.day} 天的照片`);
    paneDay.textContent = d ? `${monthDay(d.day - 1)} · 第 ${d.day} 天` : '';
    closeButton.hidden = !d;
  }

  // ---------- phones: the pane covers the page while a door is open ----------
  const wideQuery = window.matchMedia('(min-width: 1000px)');
  const overlayQuery = window.matchMedia('(max-width: 999px)');
  let lastFocus = null;

  function syncOverlay() {
    const open = overlayQuery.matches && !!current.day;
    if (open === pane.classList.contains('is-overlay')) return;
    pane.classList.toggle('is-overlay', open);
    document.body.classList.toggle('is-open', open);
    for (const el of quiet) el.inert = open;
    if (open) {
      pane.setAttribute('role', 'dialog');
      pane.setAttribute('aria-modal', 'true');
      lastFocus = document.activeElement;
      (slipInner.querySelector('button') || closeButton).focus({ preventScroll: true });
    } else {
      pane.removeAttribute('role');
      pane.removeAttribute('aria-modal');
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
      lastFocus = null;
    }
  }

  // Beside the card the pane is as tall as the window, so the slip is given the height of its words (never less than the sheet's
  // minimum nor more than its maximum, past which it scrolls; both are in the style sheet) and the photograph takes the room left.
  // A height of its own lets it move smoothly from one day's words to the next's. Over the page the slip is as tall as its words too,
  // and moves only between the clue and the reveal of one day (slipMoves, set by paint); every other change is made on the spot.
  // The height is worked out from the words, never by laying the slip out at it: a height seen once would be where the movement starts.
  let slipMoves = false;
  // the height the slip takes for the words in it: their own height and the sheet's padding, held to the sheet's least and greatest
  // height. Those two are read from the sheet's hidden twin, for the slip itself only reaches them at the end of its movement
  function slipHeight() {
    const rule = getComputedStyle(sheetRule);
    const box = getComputedStyle(slip);
    const words = slipInner.getBoundingClientRect().height
      + ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].reduce((sum, side) => sum + (parseFloat(box[side]) || 0), 0);
    const height = Math.max(parseFloat(rule.minHeight) || 0, words);
    const max = parseFloat(rule.maxHeight);
    // past the sheet's greatest height the slip scrolls
    return Number.isFinite(max) ? Math.min(max, height) : height;
  }
  function fitSlip(instant) {
    const still = instant || (!wideQuery.matches && !slipMoves);
    slip.classList.toggle('is-still', still);
    slip.style.height = `${Math.ceil(slipHeight())}px`;
    // with the movement off, the new height is set down for good before the movement comes back
    if (still) void slip.offsetWidth;
    slip.classList.remove('is-still');
    slipMoves = false;
  }

  // moveSlip: the clue of the day is becoming its reveal
  function paint(moveSlip) {
    const state = shown();
    pane.dataset.state = state;
    // while the clue is still loading, loadPhoto decides when the opening starts
    if (current.day && !loading) syncMode();
    renderSlip();
    syncOverlay();
    slipMoves = moveSlip === true;
    fitSlip();
  }

  function show(d, state) {
    const sameDay = current.day === d;
    Object.assign(current, state, { day: d });
    if (d && !sameDay) {
      applySlice(d);
      loadPhoto(d);
    }
    paint();
  }

  function mark(d, level) {
    if (progress[d.day] === 'reveal') return;
    progress[d.day] = level;
    saveProgress();
    refresh();
  }

  function openDoor(d) {
    const state = stateOf(d);
    if (state === 'locked') {
      const el = doorEls[days.indexOf(d)];
      el.classList.remove('is-rattle');
      void el.offsetWidth;
      el.classList.add('is-rattle');
      show(d, { locked: true, revealed: false, zoomed: false });
      return;
    }
    if (state === 'peeked') {
      // opened before: the clue again; the reveal stays the visitor's own click
      show(d, { locked: false, revealed: false, zoomed: SLICE });
      return;
    }
    if (state === 'revealed') {
      show(d, { locked: false, revealed: true, zoomed: false });
      return;
    }
    // its day has come and nobody has opened it: the door opens on the clue
    mark(d, 'peek');
    show(d, { locked: false, revealed: false, zoomed: SLICE });
  }

  function close() {
    show(null, { locked: false, revealed: false, zoomed: false });
  }

  // ---------- input ----------
  doorEls.forEach((el) => el.addEventListener('animationend', () => el.classList.remove('is-rattle')));

  action.addEventListener('click', () => {
    if (!days.length) return;
    const d = action.dataset.mode === 'before' ? days[0] : days[days.findIndex((x) => x.day === Number(action.dataset.day))];
    if (!d) return;
    if (action.dataset.mode === 'before') {
      show(d, { locked: true, revealed: false, zoomed: false });
      return;
    }
    openDoor(d);
  });

  closeButton.addEventListener('click', close);

  // the answer: the clue's window opens onto the photograph, and the sheet below grows with the day's words
  function reveal() {
    if (!current.day || shown() !== 'peek') return;
    mark(current.day, 'reveal');
    current.revealed = true;
    current.zoomed = false;
    paint(true);
  }
  hit.addEventListener('click', reveal);

  pick.addEventListener('click', (event) => {
    const d = current.day;
    if (!SLICE || !d || !admin || current.locked) return;
    const r = fit.getBoundingClientRect();
    if (!r.width || !r.height) return;
    d.slice = { ...d.slice, x: round1(clamp(((event.clientX - r.left) / r.width) * 100, 0, 100)), y: round1(clamp(((event.clientY - r.top) / r.height) * 100, 0, 100)) };
    applySlice(d);
    current.zoomed = true;
    paint();
  });

  slip.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b) return;
    const d = current.day;
    if (!d) return;
    const act = b.dataset.act;
    if (act === 'reveal') reveal();
    else if (act === 'replay' || act === 'toggle') {
      current.zoomed = act === 'replay';
      paint();
    } else if (act === 'next') {
      const next = days[days.indexOf(d) + 1];
      if (next) openDoor(next);
    } else if (act === 'copy') {
      const text = $('#slice-value').textContent;
      const done = (ok) => { b.textContent = ok ? t('copied') : '没复制上，手动抄这一行'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
      else done(false);
    } else if (b.dataset.k) {
      const step = Number(b.dataset.d);
      const k = b.dataset.k;
      d.slice = { ...d.slice, [k]: k === 'zoom' ? round1(clamp(d.slice.zoom + step, 1, 6)) : round1(clamp(d.slice[k] + step, 0, 100)) };
      applySlice(d);
      current.zoomed = true;
      paint();
    }
  });

  // The close button keeps its place at the end of the pane's controls; Escape puts everything back
  pane.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || !pane.classList.contains('is-overlay')) return;
    const focusable = [...pane.querySelectorAll('button:not([hidden])')].filter((el) => !el.closest('[inert]'));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && current.day) close();
  });

  // Links to a door (#day-3) open it
  document.addEventListener('click', (event) => {
    const a = event.target.closest('a[href^="#day-"]');
    if (!a) return;
    const d = days.find((x) => `day-${x.day}` === a.getAttribute('href').slice(1));
    if (!d) return;
    event.preventDefault();
    doorEls[days.indexOf(d)].scrollIntoView({ block: 'center', behavior: 'smooth' });
    openDoor(d);
  });

  overlayQuery.addEventListener('change', syncOverlay);
  // the words may sit on other lines once the window or the letters change: the slip follows at once, with no movement of its own
  window.addEventListener('resize', () => fitSlip(true));
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => fitSlip(true));

  // ---------- the clock ----------
  let boundary = 0;
  function tick() {
    if (Date.now() < boundary) {
      countdown();
      return;
    }
    refresh();
    const d = current.day;
    if (d && current.locked && stateOf(d) !== 'locked') {
      // midnight has passed while the visitor was looking at a shut door
      progress[d.day] = 'peek';
      saveProgress();
      Object.assign(current, { locked: false, revealed: false, zoomed: SLICE });
      applySlice(d);
      loadPhoto(d);
      paint();
      refresh();
    }
    // the next midnight is the next change of door states (also the one before the first day); after the last day there is none
    boundary = todayIdx >= count ? Infinity : midnight(todayIdx + 1) + 1000;
    countdown();
  }
  function countdown() {
    const el = slipInner.querySelector('[data-countdown]');
    if (!el || !current.day || !current.locked) return;
    const left = midnight(current.day.day - 1) - Date.now();
    el.textContent = left < 60000 ? t('lockedNow') : t('lockedSoon', { time: duration(left) });
  }
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

  // ---------- preview mode ----------
  window.adventAdmin = (on) => {
    admin = typeof on === 'boolean' ? on : !admin;
    store.set(KEY_ADMIN, admin);
    if (!admin) previewed.clear();
    progress = store.get(admin ? KEY_PREVIEW : KEY_PROGRESS) || {};
    refresh();
    if (current.day) paint();
    console.info(admin
      ? '预览模式已打开：所有门都能点，打开的记录和正式的分开保存。adventAdmin(false) 退出。'
      : '预览模式已关闭：门按时间开。');
  };
  window.adventReset = () => {
    progress = {};
    saveProgress();
    close();
    refresh();
    console.info(`${admin ? '预览模式' : '正式'}里打开过的门都关回去了。`);
  };
  $('#admin-exit').addEventListener('click', () => window.adventAdmin(false));

  // ---------- music: one song, playing from the start, that the visitor can stop and start again ----------
  const musicButtons = [$('#music'), $('#music-overlay')].filter(Boolean);
  // "on", while the song is sounding: the note with its sound bars. "off", while the page is silent: the note struck through.
  // A browser keeps a new page silent until the visitor has tapped once, so that is also how the icon stands at the start:
  // a tap anywhere brings the sound, and a tap on the icon, too, instead of stopping a song that cannot be heard
  const musicNote = '<path d="M7.8 4c3.1.6 4.9 2.6 4.9 5.6 0 .8-.2 1.5-.6 2.2.6-3.1-1.3-5.2-4.3-5.8z"/>' // the flag
    + '<path d="M6.4 4h1.4v12.4H6.4z"/>' // the stem
    + '<ellipse cx="4.9" cy="16" rx="3" ry="2.3" transform="rotate(-22 4.9 16)"/>'; // the head
  const musicBars = [[4.8, 14.6], [8.4, 17.2], [6.2, 19.8]] // height and place of each bar
    .map(([height, x]) => `<rect class="music__bar" x="${x}" y="${16.4 - height}" width="1.6" height="${height}" rx=".8"/>`).join('');
  // the struck note: the line takes a gap out of the note where it passes, so that both stay legible. Each drawing is centred
  // in the button by its own extent, so the ring keeps the drawing in its middle whether the bars are there or not
  const musicIcons = (cut) => `<svg class="music__icon music__icon--on" viewBox="0.7 0 22 22" aria-hidden="true" fill="currentColor">${musicNote}${musicBars}</svg>`
    + `<svg class="music__icon music__icon--off" viewBox="-2.4 0 22 22" aria-hidden="true" fill="currentColor">`
    + `<mask id="${cut}"><rect x="-2.4" width="22" height="22" fill="#fff"/><path d="M1.6 4L15.6 18" fill="none" stroke="#000" stroke-width="3.6" stroke-linecap="round"/></mask>`
    + `<g mask="url(#${cut})">${musicNote}</g>`
    + '<path d="M1.6 4L15.6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const player = document.createElement('audio');
  player.loop = true; // the song starts again when it ends
  player.preload = 'auto';
  player.hidden = true;
  let songWanted = true; // the visitor has not stopped the song
  let songMissing = false; // the file behind the address could not be opened
  let blow = 0; // every call to play is one blow, and only the answer to the latest one counts
  // sound is coming out now, and the visitor has not stopped the song
  const sounding = () => songWanted && !player.paused && !player.muted;
  const noSong = () => !song || songMissing;
  const say = (message) => { if (admin) console.info(`音乐：${message}`); };

  function renderMusic() {
    const on = sounding();
    for (const b of musicButtons) {
      b.hidden = !song || songMissing;
      b.dataset.state = on ? 'on' : 'off';
      b.setAttribute('aria-label', t(on ? 'musicPause' : 'musicPlay'));
    }
  }

  // One try at starting the song. Where the browser lets a new page start with sound, it does. Where it does not, the song
  // starts without sound and the first tap turns the sound on; on a phone that is saving its battery even that is refused,
  // and the first tap starts the song
  function strike(sound) {
    const mine = ++blow;
    player.muted = !sound;
    return player.play().then(
      () => true,
      () => {
        if (mine !== blow) return false;
        if (!sound) say('浏览器连不出声的播放也不让：访客第一次点屏幕时开始播放。');
        else {
          say('浏览器不让页面一打开就出声：先不出声放着，访客第一次点屏幕时出声。');
          return strike(false);
        }
        return false;
      },
    );
  }

  // the visitor's first tap anywhere on the page: the sound the browser held back until now
  function giveSound(event) {
    // on the music button the button itself answers, so that a tap there does not turn the sound on and stop the song at once
    if (event.target && event.target.closest && event.target.closest('.music')) return;
    if (noSong() || !songWanted || sounding()) return;
    strike(true);
  }

  function stopOrStart() {
    if (noSong()) return;
    if (sounding()) {
      songWanted = false;
      blow += 1; // an answer still on its way to an earlier try no longer counts
      player.pause();
    } else {
      songWanted = true;
      strike(true);
    }
  }

  musicButtons.forEach((b, i) => {
    b.insertAdjacentHTML('afterbegin', musicIcons(`music-cut-${i}`));
    b.addEventListener('click', stopOrStart);
  });
  // a finger leaving the screen (pointerup, touchend), the click after it and a key press are each a tap to the browser;
  // the finger coming down is not one, on a phone
  for (const name of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(name, giveSound, true);
  for (const name of ['play', 'pause', 'volumechange']) player.addEventListener(name, renderMusic);
  // as with a photograph that cannot be opened: the notice names the file, and nothing is left to press
  player.addEventListener('error', () => {
    songMissing = true;
    complain(`音乐（${song}）打不开，检查一下路径和文件名。`);
    renderMusic();
  });
  renderMusic();

  if (song) {
    player.src = song;
    document.body.append(player); // in the page, where a phone lets it play
    strike(true);
  }

  // ---------- entrances on the way down ----------
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    : null;
  document.querySelectorAll('[data-reveal]').forEach((el) => { if (io) io.observe(el); else el.classList.add('is-in'); });

  // ---------- go ----------
  refresh();
  paint();
  tick();
  console.info('2026 Advent Calendar：预览所有门，在控制台输入 adventAdmin()；清空打开记录，输入 adventReset()。');

  const hashed = /^#day-(\d+)$/.exec(location.hash);
  const wanted = days.find((d) => `day-${d.day}` === (hashed && hashed[0].slice(1)));
  if (wanted) {
    openDoor(wanted);
    // the browser jumps to the door's own anchor; the photograph is shown in the pane, so start from the top
    const toTop = () => window.scrollTo({ top: 0, behavior: 'instant' });
    toTop();
    window.addEventListener('load', toTop, { once: true });
  }
})();
