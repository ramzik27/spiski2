(function () {
  var ICONS = {
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    cart: '<path d="M3 4h2.2l2.2 11h10.4L20 8H6"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
    food: '<path d="M7 3v7M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M7 10v11M17 21V3c-2.2 1.6-3.2 4-3.2 7.5H17"/>',
    pin: '<path d="M12 21s-7-6-7-11.2a7 7 0 0 1 14 0C19 15 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.5"/>',
    gift: '<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14"/><path d="M12 7C10.5 3.5 6.5 3.5 7.5 6.5 8 7 10 7 12 7zM12 7c1.5-3.5 5.5-3.5 4.5-.5-.5.5-2.500.5-4.500.5z"/>',
    heart: '<path d="M12 20.5s-8-4.8-8-10.6A4.5 4.5 0 0 1 12 7a4.500 4.500 0 0 1 8 2.900c0 5.800-8 10.600-8 10.600z"/>',
    star: '<path d="M12 3.200l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17.200l-5.400 2.900 1-6.100L3.200 9.700l6.100-.9z"/>',
    home: '<path d="M3 11.500L12 3.500l9 8M5.500 10v10.500h13V10"/>',
    plane: '<path d="M21 3L3 10.500l7 3 3 7z"/><path d="M10 13.500L21 3"/>',
    card: '<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="M3 10h18M7 15h3"/>'
  };
  var UI = {
    check: '<path d="M5 12.500l4.500 4.500L19 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    inbox: '<path d="M3 13l2.500-8h13L21 13v6H3zM3 13h5.500a3.500 3.500 0 0 0 7 0H21"/>'
  };
  var COLORS = ['blue', 'green', 'red', 'orange', 'purple', 'pink', 'teal', 'gray'];
  var ICON_KEYS = ['list', 'cart', 'food', 'pin', 'gift', 'heart', 'star', 'home', 'plane', 'card'];

  function svg(path, fill) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = path; /* только статические строки из ICONS и UI */
    return s;
  }
  function h(tag, props) {
    var e = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var kids = [].concat(arguments[i]);
      kids.forEach(function (c) { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); });
    }
    return e;
  }

  var home = document.getElementById('home');
  var view = document.getElementById('view');
  var layer = document.getElementById('layer');

  var db = null, canWrite = true;
  var lists = [], items = [];
  var got = { lists: false, items: false };
  var syncState = 'wait';
  var route = { t: 'home' };
  var originPoint = null;
  var activeBox = null, doneBox = null, titleEl = null;
  var editingItem = false;
  var me = null;
  var viewDates = false;
  var dragging = false, suppressUntil = 0;
  var ROLE_NAME = { husband: 'Муж', wife: 'Жена' };

  function listById(id) { for (var i = 0; i < lists.length; i++) if (lists[i].id === id) return lists[i]; return null; }
  function itemsOf(done, listId) {
    return items.filter(function (it) { return !!it.done === done && listById(it.listId) && (!listId || it.listId === listId); });
  }
  function toast(msg) {
    var t = h('div', { class: 'toast', role: 'status', text: msg });
    document.body.append(t);
    setTimeout(function () { t.remove(); }, 3200);
  }
  function fail(e) { toast('Не удалось сохранить. Проверьте соединение и попробуйте ещё раз.'); }

  /* ---------- Главный экран ---------- */
  function tile(cls, icon, count, name, onclick) {
    var b = h('button', { class: 'tile ' + cls, onclick: function (ev) {
      var r = b.getBoundingClientRect();
      originPoint = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      onclick();
    } },
      h('div', { class: 'row' }, svg(icon), h('span', { class: 'n', text: String(count) })),
      h('div', { class: 'name', text: name })
    );
    return b;
  }
  function renderHome() {
    if (dragging) return;
    var sync = h('div', { class: 'sync ' + (syncState === 'ok' ? 'ok' : syncState === 'bad' ? 'bad' : '') },
      h('i'), syncState === 'ok' ? 'Сохраняется в облаке' : syncState === 'bad' ? 'Нет связи с облаком' : 'Подключаюсь…');
    var top = h('div', { class: 'top' },
      h('div', {}, h('h1', { text: 'Наши списки' }), sync),
      h('div', { class: 'top-r' },
        me ? h('button', { class: 'by by-' + me + ' who', 'aria-label': 'Сменить, кто вы', onclick: function () { openWho(false); } }, 'Я: ' + ROLE_NAME[me]) : null,
        canWrite ? h('button', { class: 'round', 'aria-label': 'Новый список', onclick: openNewList }, svg(UI.plus)) : null
      )
    );
    var grid = h('div', { class: 'grid' },
      lists.map(function (l) {
        return tile('c-' + (COLORS.indexOf(l.color) >= 0 ? l.color : 'blue'), ICONS[l.icon] || ICONS.list,
          itemsOf(false, l.id).length, l.name || 'Без названия', function () { go('l-' + l.id); });
      })
    );
    if (canWrite) {
      [].slice.call(grid.children).forEach(function (t, i) {
        if (!lists[i]) return;
        t.dataset.id = lists[i].id;
        enableDrag(t, grid);
      });
    }
    var kids = [top, grid];
    if (canWrite && lists.length > 1) kids.push(h('div', { class: 'drag-hint', text: 'Чтобы поменять порядок, зажмите плашку и перетащите.' }));
    if (got.lists && !lists.length) {
      kids.push(h('div', { class: 'empty', text: canWrite ? 'Списков пока нет. Нажмите «+», чтобы создать первый.' : 'Списков пока нет.' }));
    }
    home.replaceChildren.apply(home, kids);
  }

  /* Перетаскивание плашек: мышь сразу при движении, палец после короткого удержания */
  function enableDrag(btn, grid) {
    var timer = null, pending = false, active = false, sx = 0, sy = 0, ox = 0, oy = 0, ph = null;
    function blockScroll(e) { if (active && e.cancelable) e.preventDefault(); }
    function cleanup() {
      clearTimeout(timer); pending = false;
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onEnd);
      document.removeEventListener('pointercancel', onEnd);
      document.removeEventListener('touchmove', blockScroll, { passive: false });
    }
    function begin() {
      if (active) return;
      active = true; dragging = true;
      var r = btn.getBoundingClientRect();
      ox = sx - r.left; oy = sy - r.top;
      ph = h('div', { class: 'tile-ph' });
      ph.style.height = r.height + 'px';
      btn.before(ph);
      btn.classList.add('dragging');
      btn.style.width = r.width + 'px'; btn.style.height = r.height + 'px';
      btn.style.left = r.left + 'px'; btn.style.top = r.top + 'px';
      try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
    }
    function onMove(e) {
      if (!active) {
        var dx = e.clientX - sx, dy = e.clientY - sy, dist = Math.sqrt(dx * dx + dy * dy);
        if (e.pointerType === 'mouse') { if (pending && dist > 6) begin(); }
        else if (dist > 8) { cleanup(); return; }
        if (!active) return;
      }
      btn.style.left = (e.clientX - ox) + 'px';
      btn.style.top = (e.clientY - oy) + 'px';
      var kids = [].slice.call(grid.children);
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i];
        if (c === btn || c === ph) continue;
        var r = c.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          if (ph.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) c.after(ph); else c.before(ph);
          break;
        }
      }
    }
    function finish() {
      active = false;
      suppressUntil = Date.now() + 500;
      ph.replaceWith(btn);
      btn.classList.remove('dragging');
      ['width', 'height', 'left', 'top'].forEach(function (p) { btn.style[p] = ''; });
      dragging = false;
      var writes = [];
      [].slice.call(grid.children).forEach(function (c, i) {
        var l = listById(c.dataset.id);
        if (l && l.order !== i + 1) { l.order = i + 1; writes.push([l.id, i + 1]); }
      });
      lists.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      renderHome();
      (async function () {
        for (var k = 0; k < writes.length; k++) await db.doc('lists/' + writes[k][0]).update({ order: writes[k][1] });
      })().catch(fail);
    }
    function onEnd() { var was = active; cleanup(); if (was) finish(); }
    btn.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (active) return;
      sx = e.clientX; sy = e.clientY;
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onEnd);
      document.addEventListener('pointercancel', onEnd);
      if (e.pointerType === 'mouse') pending = true;
      else {
        document.addEventListener('touchmove', blockScroll, { passive: false });
        timer = setTimeout(begin, 380);
      }
    });
    btn.addEventListener('click', function (e) {
      if (Date.now() < suppressUntil) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* ---------- Навигация ---------- */
  function parseHash() {
    var t = location.hash.slice(1);
    if (t === 'all') return { t: 'all' };
    if (t === 'done') return { t: 'done' };
    if (t.indexOf('l-') === 0) return { t: 'list', id: t.slice(2) };
    return { t: 'home' };
  }
  function go(name) { location.hash = name; }
  function back() { if (location.hash) { location.hash = ''; } else applyRoute(); }

  function applyRoute() {
    route = parseHash();
    if (route.t === 'list' && got.lists && !listById(route.id)) { route = { t: 'home' }; }
    if (route.t === 'home') {
      view.hidden = true; view.classList.remove('open');
      activeBox = doneBox = titleEl = null;
      document.body.style.overflow = '';
      return;
    }
    if (route.t === 'list' && !listById(route.id)) { return; } /* ждём данные */
    buildView();
  }

  /* ---------- Экран списка ---------- */
  function buildView() {
    var l = route.t === 'list' ? listById(route.id) : null;
    var cls = l ? 'c-' + (COLORS.indexOf(l.color) >= 0 ? l.color : 'blue') : (route.t === 'all' ? 'c-dark' : 'c-gray');
    var title = l ? (l.name || 'Без названия') : (route.t === 'all' ? 'Все' : 'Завершено');
    var delArmed = false, delTimer = null;

    var bar = h('div', { class: 'bar' },
      h('button', { class: 'back', onclick: back }, svg(UI.back), 'Назад')
    );
    var acts = h('div', { class: 'bar-acts' });
    bar.append(acts);
    if (l && canWrite) {
      acts.append(h('button', { class: 'link-btn', text: 'Переименовать', onclick: function () { startRename(l); } }));
      acts.append(h('button', { class: 'link-btn', text: 'Цвет и значок', onclick: function () { openStyle(l); } }));
      var del = h('button', { class: 'link-btn', text: 'Удалить список' });
      del.addEventListener('click', function () {
        if (!delArmed) {
          delArmed = true; del.textContent = 'Точно удалить?'; del.className = 'link-btn warn';
          delTimer = setTimeout(function () { delArmed = false; del.textContent = 'Удалить список'; del.className = 'link-btn'; }, 4000);
          return;
        }
        clearTimeout(delTimer);
        deleteList(l.id);
      });
      acts.append(del);
    }
    if (route.t === 'done' && canWrite) {
      var clr = h('button', { class: 'link-btn', text: 'Очистить' }), armed = false;
      clr.addEventListener('click', function () {
        if (!armed) { armed = true; clr.textContent = 'Удалить все завершённые?'; clr.className = 'link-btn warn'; setTimeout(function () { armed = false; clr.textContent = 'Очистить'; clr.className = 'link-btn'; }, 4000); return; }
        clearDone();
      });
      acts.append(clr);
    }

    viewDates = !!(l && l.dates);
    titleEl = h('h2', { text: title });
    activeBox = h('div');
    doneBox = h('div');
    var kids = [bar, titleEl];
    if (!canWrite) kids.push(h('div', { class: 'ro', text: 'У вас доступ только для просмотра.' }));
    if (l && canWrite) {
      var input = h('input', { type: 'text', id: 'new-item', placeholder: 'Добавить в список', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Новая запись' });
      var addBtn = h('button', { class: 'btn', type: 'button', text: 'Добавить' });
      var linkInput = h('input', { type: 'text', id: 'new-link', class: 'add-link', placeholder: 'Ссылка (необязательно)', autocomplete: 'off', autocapitalize: 'off', inputmode: 'url', 'aria-label': 'Ссылка' });
      var dateInput = l.dates ? h('input', { type: 'date', id: 'new-due', 'aria-label': 'Срок' }) : null;
      var dateRow = dateInput ? h('label', { class: 'add-date' }, h('span', { text: 'Срок до' }), dateInput) : null;
      var submit = function () {
        var txt = input.value.trim();
        if (!txt) return;
        var lk = normLink(linkInput.value);
        if (lk === null) { toast('Ссылка не похожа на адрес сайта.'); linkInput.focus(); return; }
        input.value = ''; linkInput.value = '';
        var dv = dateInput ? dateInput.value : '';
        if (dateInput) dateInput.value = '';
        var rec = { listId: l.id, text: txt, done: false, createdAt: Date.now() };
        if (lk) rec.link = lk;
        if (dv) rec.due = dv;
        if (me) rec.by = me;
        db.collection('items').add(rec).catch(fail);
        input.focus();
      };
      addBtn.addEventListener('click', submit);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
      linkInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
      kids.push(h('div', { class: 'add' }, input, addBtn, linkInput, dateRow));
    }
    kids.push(activeBox, doneBox);

    view.className = 'view ' + cls;
    view.replaceChildren(h('div', { class: 'view-in' }, kids));
    view.scrollTop = 0;
    view.hidden = false;
    document.body.style.overflow = 'hidden';
    if (originPoint) view.style.transformOrigin = originPoint.x + 'px ' + originPoint.y + 'px';
    view.classList.remove('open'); void view.offsetWidth; view.classList.add('open');
    renderViewBody();
  }

  var MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  function dueInfo(it) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(it.due || '');
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12) return null;
    var now = new Date();
    var label = d + ' ' + MONTHS[mo - 1] + (y !== now.getFullYear() ? ' ' + y : '');
    var diff = Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    if (it.done) return { text: 'до ' + label, cls: '' };
    if (diff < 0) return { text: 'просрочено · ' + label, cls: 'bad' };
    if (diff === 0) return { text: 'сегодня · ' + label, cls: 'bad' };
    if (diff === 1) return { text: 'завтра · ' + label, cls: 'warn' };
    return { text: 'до ' + label, cls: diff <= 3 ? 'warn' : '' };
  }

  /* Адрес для кнопки-ссылки: '' нет ссылки, null не похоже на адрес, иначе https-адрес */
  function normLink(s) {
    s = (s || '').trim();
    if (!s) return '';
    if (/^http:\/\//i.test(s)) s = 'https://' + s.slice(7);
    else if (!/^https:\/\//i.test(s)) s = 'https://' + s;
    try {
      var u = new URL(s);
      if (u.protocol === 'https:' && u.hostname.indexOf('.') > 0) return u.href;
    } catch (e) {}
    return null;
  }

  /* Ссылки: кликабельны только https:// и www. (их превращаем в https://) */
  function linkify(text) {
    var out = [], last = 0, re = /(https:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi, m;
    while ((m = re.exec(text)) !== null) {
      var raw = m[0], tail = '';
      var t = raw.match(/[.,;:!?)\]]+$/);
      if (t) { tail = t[0]; raw = raw.slice(0, raw.length - tail.length); }
      var href = /^www\./i.test(raw) ? 'https://' + raw : raw, ok = false;
      try { ok = new URL(href).protocol === 'https:'; } catch (e) {}
      if (m.index > last) out.push(text.slice(last, m.index));
      if (ok && raw.length > 4) {
        var a = h('a', { href: href, target: '_blank', rel: 'noopener noreferrer', text: raw });
        a.addEventListener('click', function (ev) { ev.stopPropagation(); });
        out.push(a);
        if (tail) out.push(tail);
      } else {
        out.push(raw + tail);
      }
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }

  function itemRow(it, showSource) {
    var l = listById(it.listId);
    var cls = 'item' + (it.done ? ' done' : '');
    var colorCls = l ? ' c-' + (COLORS.indexOf(l.color) >= 0 ? l.color : 'blue') : '';
    var row = h('div', { class: cls + colorCls });
    var chk = h('button', { class: 'check', 'aria-label': it.done ? 'Вернуть в список' : 'Отметить выполненным', 'aria-pressed': it.done ? 'true' : 'false', disabled: canWrite ? false : 'true' }, svg(UI.check));
    chk.addEventListener('click', function () {
      if (!canWrite) return;
      chk.disabled = true;
      row.classList.add('out');
      setTimeout(function () {
        var patch = it.done ? { done: false, doneAt: null } : { done: true, doneAt: Date.now() };
        db.doc('items/' + it.id).update(patch).catch(function (e) { row.classList.remove('out'); chk.disabled = false; fail(e); });
      }, 200);
    });
    var meta = h('div', { class: 'meta' });
    if (showSource && l) meta.append(h('span', { class: 'src', text: l.name || '' }));
    var di = (l && l.dates) ? dueInfo(it) : null;
    if (di) meta.append(h('span', { class: 'due ' + di.cls, text: di.text }));
    var host = '';
    if (typeof it.link === 'string' && /^https:\/\//i.test(it.link)) { try { host = new URL(it.link).hostname.replace(/^www\./, ''); } catch (e) {} }
    if (host) {
      var la = h('a', { class: 'lnk', href: it.link, target: '_blank', rel: 'noopener noreferrer' }, svg(UI.link), host);
      la.addEventListener('click', function (ev) { ev.stopPropagation(); });
      meta.append(la);
    }
    if (ROLE_NAME[it.by]) meta.append(h('span', { class: 'by by-' + it.by, text: ROLE_NAME[it.by] }));
    var txt = h('div', { class: 'txt' }, h('span', { class: 't' }, linkify(it.text || '')), meta);
    row.append(chk, txt);
    if (canWrite) {
      txt.classList.add('editable');
      txt.addEventListener('click', function () {
        if (editingItem) return;
        editingItem = true;
        var fin = false;
        var inp = h('input', { type: 'text', class: 'edit-item', 'aria-label': 'Название', autocomplete: 'off', enterkeyhint: 'done', value: it.text || '' });
        var lin = h('input', { type: 'text', class: 'edit-item', 'aria-label': 'Ссылка', placeholder: 'Ссылка (необязательно)', autocomplete: 'off', autocapitalize: 'off', inputmode: 'url', value: it.link || '' });
        var din = (l && l.dates) ? h('input', { type: 'date', class: 'edit-item', id: 'edit-due', 'aria-label': 'Срок', value: it.due || '' }) : null;
        var box = h('div', { class: 'edit-box' }, inp, lin, din,
          h('div', { class: 'edit-acts' },
            h('button', { class: 'btn', type: 'button', text: 'Сохранить', onclick: function () { finish(true); } }),
            h('button', { class: 'btn ghost', type: 'button', text: 'Отмена', onclick: function () { finish(false); } })
          ));
        function finish(save) {
          if (fin) return;
          if (save) {
            var v = inp.value.trim(), lk = normLink(lin.value);
            if (!v) { inp.focus(); return; }
            if (lk === null) { toast('Ссылка не похожа на адрес сайта.'); lin.focus(); return; }
            var dueVal = din ? din.value : (it.due || '');
            if (v !== it.text || lk !== (it.link || '') || dueVal !== (it.due || '')) {
              var patch = { text: v, link: lk };
              if (din) patch.due = dueVal;
              db.doc('items/' + it.id).update(patch).catch(fail);
            }
          }
          fin = true; editingItem = false;
          if (box.parentNode) box.replaceWith(txt);
          renderViewBody();
        }
        function keys(e) {
          if (e.key === 'Enter') { e.preventDefault(); finish(true); }
          else if (e.key === 'Escape') finish(false);
        }
        inp.addEventListener('keydown', keys);
        lin.addEventListener('keydown', keys);
        txt.replaceWith(box);
        inp.focus();
        inp.select();
      });
      row.append(h('button', { class: 'x', 'aria-label': 'Удалить запись', onclick: function () {
        row.classList.add('out');
        setTimeout(function () { db.doc('items/' + it.id).delete().catch(function (e) { row.classList.remove('out'); fail(e); }); }, 200);
      } }, svg(UI.x)));
    }
    return row;
  }

  function renderViewBody() {
    if (route.t === 'home' || !activeBox || editingItem) return;
    var l = route.t === 'list' ? listById(route.id) : null;
    if (route.t === 'list') {
      if (!l) { location.hash = ''; return; }
      if (!!l.dates !== viewDates) { buildView(); return; }
      titleEl.textContent = l.name || 'Без названия';
      COLORS.forEach(function (c) { view.classList.remove('c-' + c); });
      view.classList.add('c-' + (COLORS.indexOf(l.color) >= 0 ? l.color : 'blue'));
    }
    var showSrc = route.t !== 'list';
    var active = route.t === 'done' ? [] : itemsOf(false, l ? l.id : null).sort(function (a, b) {
      if (l && l.dates) { var x = a.due || '9999', y = b.due || '9999'; if (x !== y) return x < y ? -1 : 1; }
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
    var done = (route.t === 'all') ? [] : itemsOf(true, l ? l.id : null).sort(function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); });

    activeBox.replaceChildren();
    doneBox.replaceChildren();
    if (route.t !== 'done') {
      if (active.length) activeBox.append(h('div', { class: 'card' }, active.map(function (it) { return itemRow(it, showSrc); })));
      else activeBox.append(h('div', { class: 'empty', text: route.t === 'list' ? 'Здесь пусто. Добавьте первую запись.' : 'Всё сделано, активных записей нет.' }));
    }
    if (done.length) {
      doneBox.append(
        h('div', { class: 'sub' }, h('span', { text: 'Завершено · ' + done.length })),
        h('div', { class: 'card' }, done.map(function (it) { return itemRow(it, showSrc); }))
      );
    } else if (route.t === 'done') {
      doneBox.append(h('div', { class: 'empty', text: 'Завершённых записей пока нет.' }));
    }
  }

  /* ---------- Действия ---------- */
  function startRename(l) {
    if (!titleEl || !canWrite) return;
    var cur = titleEl, finished = false;
    var inp = h('input', { type: 'text', id: 'rename-list', class: 'rename', 'aria-label': 'Название списка', autocomplete: 'off', enterkeyhint: 'done', value: l.name || '' });
    function finish(save) {
      if (finished) return;
      finished = true;
      var v = inp.value.trim();
      if (save && v && v !== l.name) db.doc('lists/' + l.id).update({ name: v }).catch(fail);
      if (inp.parentNode) inp.replaceWith(cur);
    }
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { finish(false); }
    });
    inp.addEventListener('blur', function () { finish(true); });
    cur.replaceWith(inp);
    inp.focus();
    inp.select();
  }

  async function deleteList(id) {
    try {
      var mine = items.filter(function (it) { return it.listId === id; });
      for (var i = 0; i < mine.length; i++) { await db.doc('items/' + mine[i].id).delete(); }
      await db.doc('lists/' + id).delete();
      location.hash = '';
    } catch (e) { fail(e); }
  }
  async function clearDone() {
    try {
      var d = itemsOf(true);
      for (var i = 0; i < d.length; i++) { await db.doc('items/' + d[i].id).delete(); }
    } catch (e) { fail(e); }
  }

  function openNewList() {
    var color = 'blue', icon = 'list';
    var name = h('input', { type: 'text', id: 'new-list-name', placeholder: 'Например, Вишлист', autocomplete: 'off', 'aria-label': 'Название списка' });
    var sheet = h('div', { class: 'sheet c-blue', role: 'dialog', 'aria-label': 'Новый список' });
    var sws = COLORS.map(function (c) {
      var b = h('button', { class: 'sw c-' + c, role: 'radio', 'aria-label': c, 'aria-checked': c === color ? 'true' : 'false', type: 'button' });
      b.addEventListener('click', function () {
        color = c;
        sws.forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        sheet.className = 'sheet c-' + c;
      });
      return b;
    });
    var ics = ICON_KEYS.map(function (k) {
      var b = h('button', { class: 'ic', role: 'radio', 'aria-label': k, 'aria-checked': k === icon ? 'true' : 'false', type: 'button' }, svg(ICONS[k]));
      b.addEventListener('click', function () {
        icon = k;
        ics.forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
      });
      return b;
    });
    var close = function () { layer.replaceChildren(); };
    var datesBox = h('input', { type: 'checkbox', id: 'new-list-dates' });
    var create =h('button', { class: 'btn', type: 'button', text: 'Создать' });
    create.addEventListener('click', function () {
      var n = name.value.trim();
      if (!n) { name.focus(); return; }
      create.disabled = true;
      var rec = { name: n, color: color, icon: icon, order: Date.now(), createdAt: Date.now() };
      if (datesBox.checked) rec.dates = true;
      db.collection('lists').add(rec)
        .then(close).catch(function (e) { create.disabled = false; fail(e); });
    });
    name.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); create.click(); } });
    sheet.append(
      h('h3', { text: 'Новый список' }), name,
      h('div', { class: 'lbl', text: 'Цвет' }), h('div', { class: 'pick', role: 'radiogroup' }, sws),
      h('div', { class: 'lbl', text: 'Значок' }), h('div', { class: 'pick', role: 'radiogroup' }, ics),
      h('label', { class: 'toggle' }, datesBox, 'Со сроком: можно указывать, до какой даты (например, оплатить)'),
      h('div', { class: 'acts' }, h('button', { class: 'btn ghost', type: 'button', text: 'Отмена', onclick: close }), create)
    );
    var bg = h('div', { class: 'sheet-bg' }, sheet);
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    layer.replaceChildren(bg);
    name.focus();
  }

  function openStyle(l) {
    var cur = listById(l.id) || l;
    var curColor = COLORS.indexOf(cur.color) >= 0 ? cur.color : 'blue';
    var curIcon = ICONS[cur.icon] ? cur.icon : 'list';
    var sheet = h('div', { class: 'sheet c-' + curColor, role: 'dialog', 'aria-label': 'Цвет и значок' });
    var close = function () { layer.replaceChildren(); };
    var datesToggle = h('input', { type: 'checkbox', id: 'list-dates' });
    datesToggle.checked = !!cur.dates;
    datesToggle.addEventListener('change', function () {
      db.doc('lists/' + l.id).update({ dates: datesToggle.checked }).catch(fail);
    });
    var sws = COLORS.map(function (c) {
      var b = h('button', { class: 'sw c-' + c, role: 'radio', 'aria-label': c, 'aria-checked': c === curColor ? 'true' : 'false', type: 'button' });
      b.addEventListener('click', function () {
        sws.forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        sheet.className = 'sheet c-' + c;
        db.doc('lists/' + l.id).update({ color: c }).catch(fail);
      });
      return b;
    });
    var ics = ICON_KEYS.map(function (k) {
      var b = h('button', { class: 'ic', role: 'radio', 'aria-label': k, 'aria-checked': k === curIcon ? 'true' : 'false', type: 'button' }, svg(ICONS[k]));
      b.addEventListener('click', function () {
        ics.forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        db.doc('lists/' + l.id).update({ icon: k }).catch(fail);
      });
      return b;
    });
    sheet.append(
      h('h3', { text: 'Цвет и значок' }),
      h('div', { class: 'lbl', text: 'Цвет' }), h('div', { class: 'pick', role: 'radiogroup' }, sws),
      h('div', { class: 'lbl', text: 'Значок' }), h('div', { class: 'pick', role: 'radiogroup' }, ics),
      h('label', { class: 'toggle' }, datesToggle, 'Со сроком: можно указывать, до какой даты'),
      h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', text: 'Готово', onclick: close }))
    );
    var bg = h('div', { class: 'sheet-bg' }, sheet);
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    layer.replaceChildren(bg);
  }

  /* ---------- Кто я ---------- */
  function roleStore() {
    try { var r = localStorage.getItem('who'); return ROLE_NAME[r] ? r : null; } catch (e) { return null; }
  }
  function saveRole(role) {
    me = role;
    try { localStorage.setItem('who', role); } catch (e) {}
    layer.replaceChildren();
    renderHome();
    if (route.t !== 'home') renderViewBody();
  }
  function openWho(first) {
    var sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Кто вы' },
      h('h3', { text: first ? 'Кто вы?' : 'Сменить, кто вы' }),
      h('p', { class: 'hint', text: 'Новые записи будут подписаны вашей меткой. Выбор запоминается на этом устройстве.' }),
      h('div', { class: 'who-row' },
        ['husband', 'wife'].map(function (r) {
          return h('button', { class: 'who-btn by-' + r, type: 'button', text: ROLE_NAME[r], onclick: function () { saveRole(r); } });
        })
      )
    );
    var bg = h('div', { class: 'sheet-bg' }, sheet);
    if (!first) bg.addEventListener('click', function (e) { if (e.target === bg) layer.replaceChildren(); });
    layer.replaceChildren(bg);
  }


  /* ---------- Облачное хранилище на Cloudflare (D1) ---------- */
  var CloudDb = (function () {
    var code = '', cache = { lists: [], items: [] }, subs = { lists: [], items: [] };
    var last = '', inflight = 0, started = false;
    try { code = localStorage.getItem('code') || ''; } catch (e) {}

    function headers() { return { 'content-type': 'application/json', 'x-access-code': code }; }
    function snap(n) {
      var docs = cache[n].map(function (d) {
        return { id: d.id, exists: true, data: function () { return d.data; }, metadata: { fromCache: false, hasPendingWrites: false } };
      });
      return { docs: docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false } };
    }
    function emit() {
      ['lists', 'items'].forEach(function (n) { subs[n].forEach(function (s) { s.next(snap(n)); }); });
    }
    async function pull(force) {
      var r = await fetch('/api/data', { headers: headers(), cache: 'no-store' });
      if (r.status === 401) { var e = new Error('unauthorized'); e.code = 'unauthorized'; throw e; }
      if (!r.ok) throw new Error('http ' + r.status);
      var txt = await r.text();
      if (inflight > 0) return;
      if (txt === last && !force) return;
      last = txt;
      var j = JSON.parse(txt);
      cache.lists = j.lists || [];
      cache.items = j.items || [];
      if (started) emit();
    }
    function apply(op) {
      var arr = cache[op.coll], i = -1;
      for (var k = 0; k < arr.length; k++) if (arr[k].id === op.id) { i = k; break; }
      if (op.op === 'delete') { if (i >= 0) arr.splice(i, 1); }
      else if (op.op === 'set') { var d = { id: op.id, data: Object.assign({}, op.data) }; if (i >= 0) arr[i] = d; else arr.push(d); }
      else if (i >= 0) {
        var nd = Object.assign({}, arr[i].data, op.data);
        Object.keys(nd).forEach(function (key) { if (nd[key] === null) delete nd[key]; });
        arr[i] = { id: op.id, data: nd };
      }
    }
    async function send(op) {
      inflight++;
      apply(op); emit();
      try {
        var r = await fetch('/api/op', { method: 'POST', headers: headers(), body: JSON.stringify(op) });
        if (!r.ok) throw new Error('http ' + r.status);
      } catch (e) {
        inflight--;
        try { await pull(true); } catch (e2) {}
        throw e;
      }
      inflight--;
    }
    function newId() {
      var a = new Uint8Array(10);
      crypto.getRandomValues(a);
      return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    }
    function askCode(msg) {
      return new Promise(function (resolve) {
        var inp = h('input', { type: 'password', id: 'access-code', placeholder: 'Код доступа', autocomplete: 'current-password', 'aria-label': 'Код доступа' });
        var ok = h('button', { class: 'btn', type: 'button', text: 'Войти' });
        var go = function () { var v = inp.value.trim(); if (!v) return; layer.replaceChildren(); resolve(v); };
        ok.addEventListener('click', go);
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        var sheet = h('div', { class: 'sheet c-blue', role: 'dialog', 'aria-label': 'Вход' },
          h('h3', { text: 'Наши списки' }),
          h('p', { class: 'hint', text: msg || 'Введите код доступа, который вы задали при установке.' }),
          inp, h('div', { class: 'acts' }, ok));
        layer.replaceChildren(h('div', { class: 'sheet-bg' }, sheet));
        inp.focus();
      });
    }
    var api = {
      collection: function (c) {
        return {
          onSnapshot: function (next, error) {
            var s = { next: next, error: error };
            subs[c].push(s);
            if (started) next(snap(c));
            return function () { subs[c] = subs[c].filter(function (x) { return x !== s; }); };
          },
          add: function (data) {
            var id = newId();
            return send({ op: 'set', coll: c, id: id, data: data }).then(function () { return { id: id }; });
          }
        };
      },
      doc: function (path) {
        var p = path.split('/');
        return {
          update: function (d) { return send({ op: 'update', coll: p[0], id: p[1], data: d }); },
          delete: function () { return send({ op: 'delete', coll: p[0], id: p[1] }); }
        };
      }
    };
    function tick() { if (!document.hidden) pull(false).catch(function () {}); }
    async function connect() {
      for (;;) {
        try { await pull(true); break; }
        catch (e) {
          if (e.code === 'unauthorized') { code = await askCode(code ? 'Код не подошёл. Попробуйте ещё раз.' : ''); continue; }
          throw e;
        }
      }
      try { localStorage.setItem('code', code); } catch (e) {}
      started = true;
      setInterval(tick, 4000);
      document.addEventListener('visibilitychange', tick);
      return api;
    }
    return { connect: connect };
  })();

  /* ---------- Запуск ---------- */
  function setSync() {
    var next = (got.lists && got.items && !fromCache.lists && !fromCache.items) ? 'ok' : syncState === 'bad' ? 'bad' : 'wait';
    if (next !== syncState) { syncState = next; }
  }
  var fromCache = { lists: true, items: true };

  function refresh() { setSync(); renderHome(); if (route.t !== 'home') { if (view.hidden) applyRoute(); else renderViewBody(); } else if (parseHash().t !== 'home') applyRoute(); }

  async function start() {
    renderHome();
    window.addEventListener('hashchange', applyRoute);
    try { db = await CloudDb.connect(); canWrite = true; } catch (e) { db = null; }
    if (!db) {
      home.replaceChildren(h('h1', { text: 'Наши списки' }), h('div', { class: 'empty', text: 'Не удалось подключиться к серверу. Проверьте интернет и обновите страницу.' }));
      return;
    }
    me = roleStore();
    renderHome();
    if (!me && canWrite) openWho(true);
    var timer = setTimeout(function () { if (syncState !== 'ok') { syncState = 'bad'; renderHome(); } }, 10000);
    db.collection('lists').onSnapshot(function (snap) {
      lists = snap.docs.map(function (d) { var o = Object.assign({}, d.data()); o.id = d.id; return o; })
        .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      got.lists = true; fromCache.lists = snap.metadata.fromCache;
      if (!snap.metadata.fromCache) clearTimeout(timer);
      refresh();
    }, function () { syncState = 'bad'; renderHome(); });
    db.collection('items').onSnapshot(function (snap) {
      items = snap.docs.map(function (d) { var o = Object.assign({}, d.data()); o.id = d.id; return o; });
      got.items = true; fromCache.items = snap.metadata.fromCache;
      refresh();
    }, function () { syncState = 'bad'; renderHome(); });
    applyRoute();
  }
  start();
})();
