'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const desktop = byId('desktop');
  const apps = {
    pdf: { name: 'PDF 편집기', title: 'PDF 편집기 · 나의 다이어리' },
    chat: { name: '메신저', title: '냥이 메신저' },
    game: { name: '수박게임', title: '수박게임' },
    web: { name: '인터넷', title: '냥 인터넷' }
  };
  const tasks = {pdf:'원고 타이핑하기', chat:'친구에게 답장하기', game:'과일 두 번 떨어뜨리기', music:'플레이리스트 듣기'};
  const windows = new Map();
  const recency = [];
  let active = null;
  let restoredApps = [];
  let unread = true;
  let toastTimer;
  const storageKey = 'nyang-gbz-desk-v1';
  const initialState = () => ({ book: 'daily', sheets: {}, tasks: {}, drops: 0, track: 0, volume: 40 });
  let state = initialState();
  try {
    const loaded = JSON.parse(localStorage.getItem(storageKey));
    if (loaded && typeof loaded === 'object') state = { ...state, ...loaded };
  } catch {}
  if (!Object.hasOwn(BOOKS, state.book)) state.book = 'daily';
  for (const key of ['sheets', 'tasks']) if (!state[key] || typeof state[key] !== 'object') state[key] = {};
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
  }
  function toast(message) {
    clearTimeout(toastTimer);
    byId('toast').textContent = message;
    byId('toast').hidden = false;
    toastTimer = setTimeout(() => { byId('toast').hidden = true; }, 3900);
  }
  function icon(id) {
    const image = document.createElement('img');
    image.src = 'assets/' + id + '.png';
    image.alt = '';
    return image;
  }
  function button(label, action) {
    const node = document.createElement('button');
    node.type = 'button';
    node.setAttribute('aria-label', label);
    node.title = label;
    node.onclick = action;
    return node;
  }
  function closeMenu() {
    byId('start-menu').hidden = true;
    byId('start').setAttribute('aria-expanded', 'false');
  }
  function updateBadge() {
    const badge = byId('chat-badge');
    badge.hidden = !unread;
    byId('shortcut-chat').setAttribute('aria-label', unread ? '메신저 열기, 새 메시지' : '메신저 열기');
  }
  function makeTab(id) {
    const tab = document.createElement('div');
    tab.className = 'window-tab';
    tab.dataset.app = id;
    const select = button(apps[id].name, () => active === id ? hideWindow(id, false) : openWindow(id));
    select.className = 'tab-select';
    select.setAttribute('aria-controls', 'win-' + id);
    const label = document.createElement('span');
    select.append(icon(id), label);
    tab.append(select);
    return { node: tab, select, label };
  }
  function drawTabs() {
    for (const [id, win] of windows) {
      const tab = win.tab;
      if (!tab.node.isConnected) continue;
      const title = apps[id].name;
      tab.label.textContent = title;
      tab.select.title = title + (win.el.hidden ? ' · 최소화됨' : '');
      tab.select.setAttribute('aria-label', tab.select.title);
      tab.select.setAttribute('aria-pressed', String(active === id));
      tab.node.classList.toggle('active', active === id);
      tab.node.classList.toggle('minimized', win.el.hidden);
    }
  }
  function focusWindow(id) {
    const old = active;
    if (old) windows.get(old).el.classList.remove('front');
    active = id;
    if (id) {
      const record = windows.get(id);
      const index = recency.indexOf(id);
      if (index >= 0) recency.splice(index, 1);
      recency.push(id);
      recency.forEach((key, i) => { windows.get(key).el.style.zIndex = 4 + i; });
      record.el.classList.add('front');
      if (id === 'chat') { unread = false; updateBadge(); }
    }
    drawTabs();
    if (id) windows.get(id).tab.node.scrollIntoView({block: 'nearest', inline: 'nearest'});
    if (old !== id) document.dispatchEvent(new CustomEvent('desk-focus', { detail: id }));
  }
  function place(id, reset = false) {
    const win = windows.get(id);
    const el = win.el;
    if (el.hidden || el.classList.contains('maxed')) return;
    const w = desktop.clientWidth, h = desktop.clientHeight;
    const ew = el.offsetWidth, eh = el.offsetHeight;
    let x = win.x, y = win.y;
    if (!win.moved || reset) {
      if (w <= 760) {
        x = (w - ew) / 2; y = 81;
      } else if (id === 'pdf') {
        const left = w <= 1050 ? 95 : Math.min(w * .115, 220);
        const right = w - document.querySelector('.widgets').offsetLeft + (w <= 1050 ? 10 : 22);
        x = left + (w - left - right - ew) * .52;
        y = (h - eh) * .40;
      } else {
        const offset = { chat: 25, game: -15, web: 55 }[id] || 0;
        x = (w - ew) / 2 + offset;
        y = (h - eh) * .39 + offset * .23;
      }
    }
    win.x = Math.max(2, Math.min(x, w - ew - 3));
    win.y = Math.max(3, Math.min(y, h - eh - 4));
    el.style.left = win.x + 'px';
    el.style.top = win.y + 'px';
  }
  function openWindow(id) {
    closeMenu();
    restoredApps = [];
    const win = windows.get(id);
    if (!win.tab.node.isConnected) byId('task-tabs').append(win.tab.node);
    win.el.hidden = false;
    place(id);
    focusWindow(id);
  }
  function hideWindow(id, close) {
    const win = windows.get(id);
    win.el.hidden = true;
    if (close) {
      win.tab.node.remove();
      if (id === 'web') byId('radio').pause();
      restoredApps = restoredApps.filter(key => key !== id);
    }
    if (active === id) {
      const next = [...recency].reverse().find(key => !windows.get(key).el.hidden);
      focusWindow(next || null);
    } else drawTabs();
    if (!active) byId('shortcut-' + id).focus({ preventScroll: true });
  }
  function maximize(id) {
    const el = windows.get(id).el;
    el.classList.toggle('maxed');
    el.querySelector('.zoom-window').setAttribute('aria-pressed', String(el.classList.contains('maxed')));
    place(id);
  }
  function buildWindows() {
    for (const [id, app] of Object.entries(apps)) {
      const el = byId('win-' + id);
      const record = { el, tab: makeTab(id), moved: false, x: 0, y: 0 };
      windows.set(id, record);
      const shortcut = button(app.name + ' 열기', () => openWindow(id));
      shortcut.id = 'shortcut-' + id;
      shortcut.className = 'shortcut';
      const label = document.createElement('span');
      label.textContent = app.name;
      shortcut.append(icon(id), label);
      if (id === 'chat') {
        const badge = document.createElement('b');
        badge.id = 'chat-badge'; badge.className = 'badge'; badge.textContent = '1';
        shortcut.append(badge);
      }
      byId('shortcuts').append(shortcut);
      const menuItem = button(app.name + ' 열기', () => openWindow(id));
      menuItem.append(icon(id), app.name); byId('start-apps').append(menuItem);
      const bar = el.querySelector('.window-head');
      const headIcon = icon(id); headIcon.className = 'head-icon';
      const title = document.createElement('span'); title.className = 'head-label'; title.textContent = app.title;
      const lines = document.createElement('span'); lines.className = 'head-lines';
      const actions = document.createElement('div'); actions.className = 'window-actions';
      const min = button(app.name + ' 최소화', () => hideWindow(id, false)); min.textContent = '−';
      const big = button(app.name + ' 최대화 또는 복원', () => maximize(id)); big.className = 'zoom-window'; big.innerHTML = '<b aria-hidden="true"></b>';
      const close = button(app.name + ' 닫기', () => hideWindow(id, true)); close.textContent = '×';
      actions.append(min, big, close); bar.append(headIcon, title, lines, actions);
      el.addEventListener('pointerdown', () => { if (active !== id) focusWindow(id); });
      el.addEventListener('focusin', () => { if (!el.hidden && active !== id) focusWindow(id); });
      bar.addEventListener('dblclick', event => { if (!event.target.closest('button')) maximize(id); });
      let drag = null;
      bar.addEventListener('pointerdown', event => {
        if (event.button !== 0 || event.target.closest('button') || el.classList.contains('maxed')) return;
        drag = { x: event.clientX - record.x, y: event.clientY - record.y };
        bar.setPointerCapture(event.pointerId);
      });
      bar.addEventListener('pointermove', event => {
        if (!drag) return;
        record.x = event.clientX - drag.x; record.y = event.clientY - drag.y;
        record.moved = true; place(id);
      });
      bar.addEventListener('lostpointercapture', () => { drag = null; });
    }
    const link = button('GB-Z CONTACT 웹 바로가기', () => openSite('contact'));
    link.id = 'shortcut-contact'; link.className = 'shortcut web-shortcut';
    const label = document.createElement('span'); label.textContent = 'CONTACT';
    link.append(icon('contact'), label);
    byId('shortcuts').append(link);
    updateBadge();
  }

  const sites = {
    music: { title: '냥튜브 · 플레이리스트', address: 'nyang://tube/playlist', icon: 'music' },
    contact: { title: 'GB-Z CONTACT', address: 'nyang://gb-z/contact', icon: 'contact' },
    home: { title: '새 탭', address: 'nyang://home', icon: 'web' }
  };
  let currentSite = 'music';
  const siteTabs = ['music'];
  function renderSites(focusTab = false) {
    const tabs = byId('web-tabs'); tabs.replaceChildren();
    for (const id of siteTabs) {
      const site = sites[id], selected = id === currentSite;
      const item = document.createElement('div'); item.className = 'site-tab' + (selected ? ' selected' : '');
      item.dataset.siteId = id;
      const select = button(site.title, () => { currentSite = id; renderSites(true); });
      select.className = 'site-select';
      select.setAttribute('aria-pressed', String(selected)); select.setAttribute('aria-controls', 'page-' + id);
      const label = document.createElement('span'); label.textContent = site.title;
      select.append(icon(site.icon), label); item.append(select);
      if (id !== 'home' || siteTabs.length > 1) {
        const close = button(site.title + ' 탭 닫기', () => {
          const index = siteTabs.indexOf(id); siteTabs.splice(index, 1);
          if (id === 'music') byId('radio').pause();
          if (!siteTabs.length) siteTabs.push('home');
          if (currentSite === id) currentSite = siteTabs[Math.min(index, siteTabs.length - 1)];
          renderSites(true);
        });
        close.className = 'site-close'; close.textContent = '×'; item.append(close);
      }
      tabs.append(item);
    }
    for (const id of Object.keys(sites)) byId('page-' + id).hidden = currentSite !== id;
    byId('web-url').textContent = sites[currentSite].address;
    const selected = tabs.querySelector('.selected');
    if (focusTab) selected.querySelector('button').focus({preventScroll:true});
    selected.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function openSite(id) {
    if (currentSite === 'home' && id !== 'home') siteTabs.splice(siteTabs.indexOf('home'), 1);
    if (!siteTabs.includes(id)) siteTabs.push(id);
    currentSite = id;
    openWindow('web'); renderSites();
  }
  document.querySelectorAll('[data-site]').forEach(item => { item.onclick = () => openSite(item.dataset.site); });
  byId('web-new').onclick = byId('web-home').onclick = () => openSite('home');
  renderSites();
  byId('start').onclick = () => {
    const menu = byId('start-menu');
    menu.hidden = !menu.hidden;
    byId('start').setAttribute('aria-expanded', String(!menu.hidden));
  };
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('#start-menu,#start')) closeMenu();
  });
  byId('show-desk').onclick = () => {
    const visible = recency.filter(id => !windows.get(id).el.hidden);
    if (visible.length) {
      restoredApps = visible;
      for (const id of visible) windows.get(id).el.hidden = true;
      focusWindow(null);
    } else if (restoredApps.length) {
      const group = [...restoredApps]; restoredApps = [];
      group.forEach(openWindow);
    }
  };
  window.addEventListener('resize', () => windows.forEach((_, id) => place(id)));
  function drawTasks() {
    const list = byId('todo-list'); list.replaceChildren();
    let done = 0;
    for (const [id, task] of Object.entries(tasks)) {
      const completed = Boolean(state.tasks[id]);
      done += Number(completed);
      const item = button(task + (completed ? ' · 완료' : '') + ' 열기', () => id === 'music' ? openSite(id) : openWindow(id));
      item.className = completed ? 'todo done' : 'todo';
      const check = document.createElement('span'); check.className = 'check'; check.textContent = completed ? '✓' : '';
      const label = document.createElement('span'); label.className = 'todo-text'; label.textContent = task;
      item.append(check, label); list.append(item);
    }
    byId('task-fraction').textContent = done + ' / 4 DONE';
  }
  function completeTask(id) {
    if (state.tasks[id]) return;
    state.tasks[id] = true; save(); drawTasks();
    const next = Object.keys(tasks).find(key => !state.tasks[key]);
    toast(next ? tasks[id] + ' 완료! 다음 할 일은 ‘' + tasks[next] + '’예요.' : '오늘의 할 일 4개를 모두 마쳤어요. 고양이와 느긋하게 쉬어 가세요!');
  }
  document.addEventListener('desk-reply', () => completeTask('chat'));
  document.addEventListener('desk-unread', () => { unread = true; updateBadge(); });
  document.addEventListener('desk-drop', () => {
    state.drops = (Number(state.drops) || 0) + 1; save();
    if (state.drops >= 2) completeTask('game');
  });

  const typing = byId('typing');
  const selector = byId('book-select');
  for (const [id, book] of Object.entries(BOOKS)) selector.add(new Option(book.title + '.pdf', id));
  function sheet() {
    if (!state.sheets[state.book]) state.sheets[state.book] = { start: 0, count: 0, value: '' };
    return state.sheets[state.book];
  }
  function line() {
    const s = sheet(), lines = PASSAGES[state.book];
    return lines[(s.start + Math.min(2, s.count)) % lines.length];
  }
  function drawTyping(message = '') {
    const s = sheet(), book = BOOKS[state.book], done = s.count >= 3;
    const value = s.value || '', expected = line();
    const target = byId('target'), hint = byId('type-hint');
    selector.value = state.book;
    byId('book-title').textContent = book.title;
    byId('book-source').textContent = book.author + ' · ' + book.detail;
    byId('book-source').href = book.url;
    byId('line-number').textContent = 'LINE ' + String(Math.min(3, s.count + 1)).padStart(2, '0') + ' / 03';
    if (typing.value !== value) typing.value = value;
    typing.disabled = done;
    typing.hidden = done;
    target.replaceChildren();
    let mismatched = false;
    if (done) target.textContent = '세 문장을 모두 옮겼어요. 오늘의 원고를 저장했어요!';
    else {
      const chars = document.createDocumentFragment();
      [...expected].forEach((char, index) => {
        const letter = document.createElement('span'); letter.textContent = char;
        if (index < value.length) {
          letter.className = value[index] === char ? 'right' : 'wrong';
          if (value[index] !== char) mismatched = true;
        } else if (index === value.length) letter.className = 'current';
        chars.append(letter);
      });
      target.append(chars);
      if (value.length > expected.length) mismatched = true;
    }
    hint.textContent = message || (done ? '✓ 원고 작업 완료' : (mismatched && !composing ? '표시된 글자를 확인해 주세요.' : 'Enter 키로 문장 완료'));
    hint.classList.toggle('error', !done && (Boolean(message) || (mismatched && !composing)));
    byId('submit-line').innerHTML = done ? '다음 원고 <span aria-hidden="true">＋</span>' : '문장 완료 <span aria-hidden="true">↵</span>';
    byId('progress-count').textContent = s.count + '/3';
    byId('save-status').textContent = done ? '저장 완료' : (s.count || value ? '작성 중' : '작업 대기');
    byId('progress-cells').replaceChildren(...Array.from({ length: 9 }, (_, i) => {
      const cell = document.createElement('i'); if (i < s.count * 3) cell.className = 'on'; return cell;
    }));
  }
  let composing = false;
  typing.addEventListener('compositionstart', () => { composing = true; });
  typing.addEventListener('compositionend', () => { composing = false; sheet().value = typing.value; drawTyping(); save(); });
  typing.addEventListener('input', () => { sheet().value = typing.value; drawTyping(); save(); });
  function submitLine() {
    const s = sheet();
    if (s.count === 3) {
      s.start = (s.start + 3) % PASSAGES[state.book].length; s.count = 0; s.value = '';
    } else if (typing.value.normalize('NFC') === line().normalize('NFC')) {
      s.count++; s.value = '';
      if (s.count === 3) completeTask('pdf');
    } else {
      drawTyping('띄어쓰기와 문장부호까지 맞춰 주세요.'); typing.focus(); return;
    }
    save(); drawTyping(); if (s.count !== 3) typing.focus();
    else byId('submit-line').focus();
  }
  typing.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing && !composing && event.keyCode !== 229) {
      event.preventDefault(); if (!event.repeat) submitLine();
    }
  };
  byId('submit-line').onclick = submitLine;
  selector.onchange = () => { state.book = selector.value; save(); drawTyping(); drawTabs(); place('pdf'); };
  let zoom = 100;
  function setZoom(delta) {
    zoom = Math.max(80, Math.min(140, zoom + delta));
    document.querySelector('.paper').style.setProperty('--zoom', zoom / 100);
    byId('zoom-label').textContent = zoom + '%';
    byId('zoom-in').disabled = zoom >= 140; byId('zoom-out').disabled = zoom <= 80;
    place('pdf');
  }
  byId('zoom-in').onclick = () => setZoom(10); byId('zoom-out').onclick = () => setZoom(-10);

  const audio = byId('radio');
  const tracks = [
    { name: '햇살 한 조각', duration: 46.27 },
    { name: '낮잠의 온도', duration: 52.60 },
    { name: '저녁 작업실', duration: 43.64 }
  ];
  let trackIndex = Math.max(0, Math.min(2, Math.trunc(state.track) || 0));
  function formatTime(seconds) {
    const whole = Math.floor(Number(seconds) || 0);
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }
  function syncMusic() {
    const duration = audio.duration || tracks[trackIndex].duration;
    const playing = !audio.paused && !audio.ended;
    document.body.classList.toggle('playing', playing);
    document.querySelectorAll('[data-track-title]').forEach(node => { node.textContent = tracks[trackIndex].name; });
    document.querySelectorAll('[data-player="toggle"]').forEach(node => {
      node.textContent = playing ? 'Ⅱ' : '▶';
      node.setAttribute('aria-label', playing ? '일시 정지' : '재생');
      node.title = playing ? '일시 정지' : '재생';
    });
    [...byId('track-list').children].forEach((node, i) => {
      node.classList.toggle('selected', trackIndex === i);
      node.setAttribute('aria-pressed', String(trackIndex === i));
    });
    byId('elapsed').textContent = formatTime(audio.currentTime);
    byId('duration').textContent = formatTime(duration);
    byId('seek').value = Math.round(audio.currentTime / duration * 1000) || 0;
  }
  async function playMusic() {
    try { await audio.play(); }
    catch (error) { if (error.name !== 'AbortError') toast('음악을 재생하려면 재생 버튼을 한 번 더 눌러 주세요.'); }
  }
  function chooseTrack(index, play) {
    trackIndex = (index + tracks.length) % tracks.length;
    state.track = trackIndex; save();
    audio.src = 'assets/radio-' + (trackIndex + 1) + '.wav';
    syncMusic();
    if (play) playMusic();
  }
  tracks.forEach((track, i) => {
    const row = button(track.name + ' 재생', () => chooseTrack(i, true));
    const no = document.createElement('span'); no.textContent = '0' + (i + 1);
    const name = document.createElement('span'); name.textContent = track.name;
    const length = document.createElement('span'); length.textContent = formatTime(track.duration);
    row.append(no, name, length); byId('track-list').append(row);
  });
  document.querySelectorAll('[data-player]').forEach(node => {
    node.onclick = () => {
      if (node.closest('.mini-radio') && (!siteTabs.includes('music') || !windows.get('web').tab.node.isConnected)) openSite('music');
      if (node.dataset.player === 'toggle') { if (audio.paused) playMusic(); else audio.pause(); }
      else chooseTrack(trackIndex + (node.dataset.player === 'next' ? 1 : -1), true);
    };
  });
  for (const event of ['pause', 'timeupdate', 'loadedmetadata', 'play']) audio.addEventListener(event, syncMusic);
  audio.onplaying = () => completeTask('music');
  audio.onended = () => chooseTrack(trackIndex + 1, true);
  byId('seek').oninput = () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = audio.duration * Number(byId('seek').value) / 1000;
  };
  byId('volume').value = String(state.volume);
  audio.volume = Number(byId('volume').value) / 100;
  byId('volume').oninput = () => {
    state.volume = Number(byId('volume').value); audio.volume = state.volume / 100; save();
  };
  byId('expand-radio').onclick = () => openSite('music');
  chooseTrack(trackIndex, false);

  const intro = byId('intro');
  const bootFiles = ['diary.pdf', 'friends.db', 'seoyoung.png', 'nahyun.png', 'mijin.png', 'minji.png', 'melon.png', 'watermelon.png', 'mixtape-1.wav', 'mixtape-2.wav', 'mixtape-3.wav', 'cat.exe'];
  const bootCells = byId('boot-cells');
  bootCells.replaceChildren(...bootFiles.map(() => document.createElement('i')));
  let introTimers = [];
  function setDesktopInert(value) {
    for (const selector of ['.system-bar', '#desktop', '.taskbar']) document.querySelector(selector).inert = value;
  }
  function later(ms, fn) { introTimers.push(setTimeout(fn, ms)); }
  function bootProgress(count) {
    [...bootCells.children].forEach((cell, i) => cell.classList.toggle('on', i < count));
    byId('boot-file').textContent = bootFiles[Math.min(count, bootFiles.length - 1)];
    byId('boot-count').textContent = count + ' of ' + bootFiles.length + ' files';
  }
  function finishIntro() {
    if (intro.hidden) return;
    introTimers.forEach(clearTimeout); introTimers = [];
    intro.hidden = true; intro.className = ''; setDesktopInert(false);
    openWindow('pdf');
  }
  function startIntro() {
    closeMenu(); intro.hidden = false; setDesktopInert(true);
    introTimers.forEach(clearTimeout); introTimers = [];
    intro.className = ''; bootProgress(0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      intro.className = 's-welcome'; later(1500, finishIntro); return;
    }
    later(250, () => { intro.className = 's-copy'; });
    bootFiles.forEach((_, i) => later(550 + i * 190 + (i === 7 ? 260 : 0), () => bootProgress(i + 1)));
    later(3300, () => { intro.className = 's-welcome'; });
    later(7600, finishIntro);
  }
  byId('skip').onclick = finishIntro;
  byId('replay').onclick = startIntro;
  byId('reset-round').onclick = () => { closeMenu(); byId('reset-dialog').showModal(); };
  byId('cancel-reset').onclick = () => byId('reset-dialog').close();
  byId('confirm-reset').onclick = () => {
    const volume = state.volume;
    state = initialState(); state.volume = volume; save();
    location.reload();
  };
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { if (!intro.hidden) finishIntro(); else closeMenu(); }
  });
  function clock() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', weekday: 'short' }).formatToParts(now);
    const part = key => parts.find(piece => piece.type === key).value;
    byId('sys-date').textContent = (part('weekday') + ', ' + part('month') + ' ' + part('day')).toUpperCase();
    byId('sys-time').textContent = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }).format(now);
  }
  buildWindows(); drawTasks(); drawTyping(); clock(); setInterval(clock, 10000);
  startIntro();
})();
