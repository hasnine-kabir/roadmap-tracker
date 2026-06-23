(function () {
  'use strict';

  var PALETTE = [
    { key: 'blue', dot: '#378ADD', bg: '#042C53', text: '#85B7EB' },
    { key: 'purple', dot: '#7F77DD', bg: '#1a1a2e', text: '#AFA9EC' },
    { key: 'teal', dot: '#1D9E75', bg: '#04342C', text: '#5DCAA5' },
    { key: 'coral', dot: '#D85A30', bg: '#4A1B0C', text: '#F0997B' },
    { key: 'pink', dot: '#D4537E', bg: '#4B1528', text: '#ED93B1' },
    { key: 'green', dot: '#639922', bg: '#173404', text: '#97C459' },
    { key: 'amber', dot: '#EF9F27', bg: '#412402', text: '#EF9F27' },
    { key: 'red', dot: '#E24B4A', bg: '#501313', text: '#F09595' }
  ];

  var TEMPLATES = ['Career', 'Health & fitness', 'Learning', 'Finance', 'Side project'];

  var KEY = 'roadmap_tracker_data_v1';

  var S = { tracks: [], tasks: [], progress: {}, logs: [], target: null };
  var selectedSwatchKey = PALETTE[0].key;
  var curTaskTrackId = null;

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) S = JSON.parse(raw);
    } catch (e) {
      console.warn('Load failed', e);
    }
    if (!S.tracks) S.tracks = [];
    if (!S.tasks) S.tasks = [];
    if (!S.logs) S.logs = [];
    if (!S.progress) S.progress = {};
    if (S.target === undefined) S.target = null;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      flashStatus('saved on device', '#1D9E75');
    } catch (e) {
      flashStatus('storage full', '#E24B4A');
    }
  }

  function flashStatus(text, color) {
    var el = document.getElementById('sync-status');
    if (!el) return;
    el.innerHTML = '<span class="saving-dot" style="background:' + color + '"></span>' + text;
  }

  function today() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function esc(s) {
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function uid() { return Date.now() + Math.floor(Math.random() * 1000); }

  function paletteOf(key) {
    for (var i = 0; i < PALETTE.length; i++) if (PALETTE[i].key === key) return PALETTE[i];
    return PALETTE[0];
  }

  function trackById(id) {
    for (var i = 0; i < S.tracks.length; i++) if (S.tracks[i].id === id) return S.tracks[i];
    return null;
  }

  // ---- Tabs ----
  function initTabs() {
    var tabs = document.querySelectorAll('.tab');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var id = tab.getAttribute('data-tab');
        document.querySelectorAll('.section').forEach(function (s) { s.classList.remove('active'); });
        document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('active'); });
        document.getElementById('s-' + id).classList.add('active');
        tab.classList.add('active');
        renderAll();
      });
    });
  }

  function goToTab(id) {
    document.querySelectorAll('.section').forEach(function (s) { s.classList.remove('active'); });
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('active'); });
    document.getElementById('s-' + id).classList.add('active');
    document.querySelector('.tab[data-tab="' + id + '"]').classList.add('active');
    renderAll();
  }

  // ---- Countdown ----
  function renderCountdown() {
    var titleEl = document.getElementById('cd-title-text');
    var subEl = document.getElementById('cd-sub-text');
    var numEl = document.getElementById('cd-num');
    if (!numEl) return;
    if (S.target && S.target.date) {
      var target = new Date(S.target.date + 'T23:59:59');
      var diff = Math.ceil((target - new Date()) / 86400000);
      if (diff >= 0) {
        numEl.textContent = diff;
        titleEl.textContent = S.target.label || 'Deadline';
        subEl.textContent = 'Tap to edit';
      } else {
        numEl.textContent = '0';
        titleEl.textContent = (S.target.label || 'Deadline') + ' has passed';
        subEl.textContent = 'Tap to set a new one';
      }
    } else {
      numEl.textContent = '—';
      titleEl.textContent = 'Set your next deadline';
      subEl.textContent = 'Tap to edit';
    }
  }

  function initCountdownEdit() {
    var strip = document.getElementById('countdown-strip');
    var editCard = document.getElementById('cd-edit-card');
    var labelInput = document.getElementById('cd-label-input');
    var dateInput = document.getElementById('cd-date-input');
    var saveBtn = document.getElementById('cd-save-btn');

    strip.addEventListener('click', function () {
      var isOpen = editCard.style.display !== 'none';
      editCard.style.display = isOpen ? 'none' : 'block';
      if (!isOpen && S.target) {
        labelInput.value = S.target.label || '';
        dateInput.value = S.target.date || '';
      }
    });

    saveBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var label = labelInput.value.trim();
      var date = dateInput.value;
      if (!date) return;
      S.target = { label: label || 'Deadline', date: date };
      editCard.style.display = 'none';
      save();
      renderCountdown();
    });

    editCard.addEventListener('click', function (e) { e.stopPropagation(); });
  }

  // ---- Tracks (Tracks tab) ----
  function initTrackCreation() {
    var swatchContainer = document.getElementById('swatches');
    swatchContainer.innerHTML = PALETTE.map(function (p, i) {
      return '<div class="swatch ' + (i === 0 ? 'sel' : '') + '" style="background:' + p.dot + '" data-key="' + p.key + '"></div>';
    }).join('');
    swatchContainer.querySelectorAll('.swatch').forEach(function (sw) {
      sw.addEventListener('click', function () {
        swatchContainer.querySelectorAll('.swatch').forEach(function (s) { s.classList.remove('sel'); });
        sw.classList.add('sel');
        selectedSwatchKey = sw.getAttribute('data-key');
      });
    });

    var templateContainer = document.getElementById('template-chips');
    templateContainer.innerHTML = TEMPLATES.map(function (t) {
      return '<div class="template-chip" data-name="' + esc(t) + '">' + esc(t) + '</div>';
    }).join('');
    templateContainer.querySelectorAll('.template-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.getElementById('track-name-input').value = chip.getAttribute('data-name');
      });
    });

    document.getElementById('add-track-btn').addEventListener('click', addTrack);
  }

  function addTrack() {
    var input = document.getElementById('track-name-input');
    var name = input.value.trim();
    if (!name) return;
    var track = { id: uid(), name: name, colorKey: selectedSwatchKey, roadmap: [] };
    S.tracks.push(track);
    S.progress[track.id] = 0;
    input.value = '';
    if (curTaskTrackId === null) curTaskTrackId = track.id;
    save();
    renderAll();
  }

  function deleteTrack(id) {
    if (!confirm('Delete this track? Its tasks and progress will be removed too. Log entries stay.')) return;
    S.tracks = S.tracks.filter(function (t) { return t.id !== id; });
    S.tasks = S.tasks.filter(function (t) { return t.trackId !== id; });
    delete S.progress[id];
    if (curTaskTrackId === id) curTaskTrackId = S.tracks.length ? S.tracks[0].id : null;
    save();
    renderAll();
  }

  function addStep(trackId, text) {
    var track = trackById(trackId);
    if (!track || !text.trim()) return;
    track.roadmap.push({ id: uid(), text: text.trim() });
    save();
    renderAll();
  }

  function deleteStep(trackId, stepId) {
    var track = trackById(trackId);
    if (!track) return;
    track.roadmap = track.roadmap.filter(function (s) { return s.id !== stepId; });
    save();
    renderAll();
  }

  function renderTracksTab() {
    var list = document.getElementById('tracks-list');
    if (!S.tracks.length) {
      list.innerHTML = '<div class="empty-state"><i class="ti ti-route ic"></i>No tracks yet — create your first one above</div>';
      return;
    }
    list.innerHTML = S.tracks.map(function (track) {
      var pal = paletteOf(track.colorKey);
      var steps = track.roadmap.map(function (s) {
        return (
          '<div class="step-row"><div class="step-text">' + esc(s.text) + '</div>' +
          '<button class="btn btn-sm btn-del" data-del-step="' + track.id + ':' + s.id + '"><i class="ti ti-trash"></i></button></div>'
        );
      }).join('');
      return (
        '<div class="track-card">' +
        '<div class="track-card-header">' +
        '<div class="track-name-row"><span class="track-dot" style="background:' + pal.dot + '"></span>' +
        '<span class="track-name">' + esc(track.name) + '</span></div>' +
        '<button class="btn btn-sm btn-del" data-del-track="' + track.id + '"><i class="ti ti-trash"></i></button>' +
        '</div>' +
        (steps || '<div class="hint-text" style="margin-bottom:0">No roadmap steps yet.</div>') +
        '<div class="step-add-row">' +
        '<input type="text" placeholder="Add a roadmap step..." data-step-input="' + track.id + '">' +
        '<button class="btn btn-ghost" data-add-step="' + track.id + '"><i class="ti ti-plus"></i></button>' +
        '</div>' +
        '</div>'
      );
    }).join('');

    list.querySelectorAll('[data-del-track]').forEach(function (el) {
      el.addEventListener('click', function () { deleteTrack(parseInt(el.getAttribute('data-del-track'), 10)); });
    });
    list.querySelectorAll('[data-del-step]').forEach(function (el) {
      el.addEventListener('click', function () {
        var parts = el.getAttribute('data-del-step').split(':');
        deleteStep(parseInt(parts[0], 10), parseInt(parts[1], 10));
      });
    });
    list.querySelectorAll('[data-add-step]').forEach(function (el) {
      el.addEventListener('click', function () {
        var trackId = parseInt(el.getAttribute('data-add-step'), 10);
        var inputEl = list.querySelector('[data-step-input="' + trackId + '"]');
        addStep(trackId, inputEl.value);
        inputEl.value = '';
      });
    });
    list.querySelectorAll('[data-step-input]').forEach(function (el) {
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var trackId = parseInt(el.getAttribute('data-step-input'), 10);
          addStep(trackId, el.value);
          el.value = '';
        }
      });
    });
  }

  // ---- Tasks ----
  function renderChips() {
    var chipRow = document.getElementById('chip-row');
    if (!S.tracks.length) {
      chipRow.innerHTML = '<div class="hint-text" style="margin:0">No tracks yet. <a href="#" data-goto-tracks style="color:#AFA9EC">Create one first</a>.</div>';
      var link = chipRow.querySelector('[data-goto-tracks]');
      if (link) link.addEventListener('click', function (e) { e.preventDefault(); goToTab('tracks'); });
      return;
    }
    if (curTaskTrackId === null || !trackById(curTaskTrackId)) curTaskTrackId = S.tracks[0].id;
    chipRow.innerHTML = S.tracks.map(function (t) {
      var pal = paletteOf(t.colorKey);
      var sel = t.id === curTaskTrackId;
      var style = sel ? 'background:' + pal.bg + ';color:' + pal.text + ';border-color:' + pal.dot : '';
      return '<div class="chip" data-track-chip="' + t.id + '" style="' + style + '">' + esc(t.name) + '</div>';
    }).join('');
    chipRow.querySelectorAll('[data-track-chip]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        curTaskTrackId = parseInt(chip.getAttribute('data-track-chip'), 10);
        renderChips();
      });
    });
  }

  function addTask() {
    if (!S.tracks.length) { goToTab('tracks'); return; }
    var input = document.getElementById('ti');
    var txt = input.value.trim();
    if (!txt) return;
    var dateInput = document.getElementById('td');
    var dt = dateInput.value || today();
    S.tasks.push({ id: uid(), text: txt, trackId: curTaskTrackId, date: dt, done: false });
    input.value = '';
    save();
    renderAll();
  }

  function toggleTask(id) {
    var t = S.tasks.find(function (x) { return x.id === id; });
    if (t) t.done = !t.done;
    save();
    renderAll();
  }

  function delTask(id) {
    S.tasks = S.tasks.filter(function (x) { return x.id !== id; });
    save();
    renderAll();
  }

  function taskHTML(t, showDel) {
    var track = trackById(t.trackId);
    var pal = track ? paletteOf(track.colorKey) : PALETTE[0];
    var trackName = track ? track.name : 'Unknown track';
    var del = showDel
      ? '<button class="btn btn-sm btn-del" data-del-task="' + t.id + '"><i class="ti ti-trash"></i></button>'
      : '';
    return (
      '<div class="task-item">' +
      '<input type="checkbox" class="task-check" ' + (t.done ? 'checked' : '') + ' data-toggle-task="' + t.id + '">' +
      '<div class="task-body">' +
      '<div class="task-text ' + (t.done ? 'done' : '') + '">' + esc(t.text) +
      '<span class="badge" style="background:' + pal.bg + ';color:' + pal.text + '">' + esc(trackName) + '</span></div>' +
      '<div class="task-date-lbl">' + t.date + '</div>' +
      '</div>' + del +
      '</div>'
    );
  }

  function attachTaskHandlers(container) {
    container.querySelectorAll('[data-toggle-task]').forEach(function (el) {
      el.addEventListener('change', function () { toggleTask(parseInt(el.getAttribute('data-toggle-task'), 10)); });
    });
    container.querySelectorAll('[data-del-task]').forEach(function (el) {
      el.addEventListener('click', function () { delTask(parseInt(el.getAttribute('data-del-task'), 10)); });
    });
  }

  // ---- Progress ----
  function renderProgressSelect() {
    var sel = document.getElementById('pt');
    if (!S.tracks.length) {
      sel.innerHTML = '<option value="">No tracks yet</option>';
      return;
    }
    sel.innerHTML = S.tracks.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + '</option>'; }).join('');
  }

  function updateProg() {
    if (!S.tracks.length) { goToTab('tracks'); return; }
    var trackId = parseInt(document.getElementById('pt').value, 10);
    var track = trackById(trackId);
    if (!track) return;
    var raw = parseInt(document.getElementById('pv').value, 10);
    var v = isNaN(raw) ? (S.progress[trackId] || 0) : Math.min(100, Math.max(0, raw));
    var n = document.getElementById('pn').value.trim();
    S.progress[trackId] = v;
    if (n) S.logs.unshift({ id: uid(), text: '[' + track.name + '] ' + n, date: today() });
    document.getElementById('pv').value = '';
    document.getElementById('pn').value = '';
    save();
    renderAll();
  }

  function progHTML() {
    if (!S.tracks.length) return '<div class="empty-state"><i class="ti ti-route ic"></i>No tracks yet</div>';
    return S.tracks.map(function (t) {
      var v = S.progress[t.id] || 0;
      var pal = paletteOf(t.colorKey);
      return (
        '<div class="prog-block">' +
        '<div class="prog-header"><span class="prog-name">' + esc(t.name.toUpperCase()) + '</span>' +
        '<span class="prog-pct">' + Math.round(v) + '%</span></div>' +
        '<div class="prog-bar"><div class="prog-fill" style="width:' + v + '%;background:' + pal.dot + '"></div></div>' +
        '</div>'
      );
    }).join('');
  }

  // ---- Log ----
  function addLog() {
    var textarea = document.getElementById('lt');
    var txt = textarea.value.trim();
    if (!txt) return;
    var dateInput = document.getElementById('ld');
    var dt = dateInput.value || today();
    S.logs.unshift({ id: uid(), text: txt, date: dt });
    textarea.value = '';
    save();
    renderAll();
  }

  function delLog(id) {
    S.logs = S.logs.filter(function (x) { return x.id !== id; });
    save();
    renderAll();
  }

  // ---- Main render ----
  function renderAll() {
    renderCountdown();

    var todayList = S.tasks.filter(function (t) { return t.date === today(); });
    var pendingAll = S.tasks.filter(function (t) { return !t.done; });
    var doneToday = todayList.filter(function (t) { return t.done; }).length;

    var dm = document.getElementById('dash-metrics');
    if (dm) {
      dm.innerHTML =
        '<div class="metric"><div class="num">' + todayList.filter(function (t) { return !t.done; }).length + '</div><div class="lbl">DUE TODAY</div></div>' +
        '<div class="metric"><div class="num">' + doneToday + '</div><div class="lbl">DONE TODAY</div></div>' +
        '<div class="metric"><div class="num">' + pendingAll.length + '</div><div class="lbl">TOTAL PENDING</div></div>' +
        '<div class="metric"><div class="num">' + S.logs.length + '</div><div class="lbl">LOG ENTRIES</div></div>';
    }

    var dt = document.getElementById('dash-today');
    if (dt) {
      var items = todayList.slice(0, 6);
      dt.innerHTML = items.length
        ? items.map(function (t) { return taskHTML(t, false); }).join('')
        : '<div class="empty-state"><i class="ti ti-checkbox ic"></i>No tasks for today yet</div>';
      attachTaskHandlers(dt);
    }

    var dp = document.getElementById('dash-progress');
    if (dp) dp.innerHTML = progHTML();

    renderChips();

    var tp = document.getElementById('t-pending');
    if (tp) {
      var p = S.tasks.filter(function (t) { return !t.done; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
      tp.innerHTML = p.length
        ? p.map(function (t) { return taskHTML(t, true); }).join('')
        : '<div class="empty-state"><i class="ti ti-check ic"></i>All clear — no pending tasks</div>';
      attachTaskHandlers(tp);
    }

    var tdn = document.getElementById('t-done');
    if (tdn) {
      var d = S.tasks.filter(function (t) { return t.done; }).slice(-8).reverse();
      tdn.innerHTML = d.length
        ? d.map(function (t) { return taskHTML(t, true); }).join('')
        : '<div class="empty-state" style="padding:1rem"><i class="ti ti-clock ic"></i>Nothing completed yet</div>';
      attachTaskHandlers(tdn);
    }

    renderProgressSelect();
    var prt = document.getElementById('prog-tracks');
    if (prt) prt.innerHTML = '<div class="card">' + progHTML() + '</div>';

    var ll = document.getElementById('log-list');
    if (ll) {
      ll.innerHTML = S.logs.length
        ? S.logs.slice(0, 30).map(function (l) {
            return (
              '<div class="log-entry"><div class="log-dt">' + l.date + '</div>' +
              '<div class="log-txt">' + esc(l.text) + '</div>' +
              '<button class="btn btn-sm btn-del" style="margin-top:8px" data-del-log="' + l.id + '"><i class="ti ti-trash"></i> Delete</button></div>'
            );
          }).join('')
        : '<div class="empty-state"><i class="ti ti-notebook ic"></i>Start logging daily — it builds discipline</div>';
      ll.querySelectorAll('[data-del-log]').forEach(function (el) {
        el.addEventListener('click', function () { delLog(parseInt(el.getAttribute('data-del-log'), 10)); });
      });
    }

    renderTracksTab();

    var tdInput = document.getElementById('td');
    if (tdInput && !tdInput.value) tdInput.value = today();
    var ldInput = document.getElementById('ld');
    if (ldInput && !ldInput.value) ldInput.value = today();
  }

  // ---- PWA install ----
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var banner = document.getElementById('install-banner');
    if (banner) banner.classList.add('show');
  });

  function initInstall() {
    var btn = document.getElementById('install-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        document.getElementById('install-banner').classList.remove('show');
      });
    });
  }

  function initServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function (err) { console.warn('SW registration failed', err); });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    load();
    initTabs();
    initCountdownEdit();
    initTrackCreation();
    initInstall();
    initServiceWorker();

    document.getElementById('add-task-btn').addEventListener('click', addTask);
    document.getElementById('save-prog-btn').addEventListener('click', updateProg);
    document.getElementById('add-log-btn').addEventListener('click', addLog);

    document.getElementById('ti').addEventListener('keydown', function (e) { if (e.key === 'Enter') addTask(); });
    document.getElementById('track-name-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') addTrack(); });

    if (S.tracks.length) curTaskTrackId = S.tracks[0].id;

    renderAll();
  });
})();
