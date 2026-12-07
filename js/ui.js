/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
/* Shared chrome: floating nav, toasts, modals, spotlight hover, and small view helpers. */
const UI = (() => {
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icons() {
    try {
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    } catch (err) {
      console.warn('Icons could not be rendered', err);
    }
  }

  function hashHue(name) {
    let hash = 0;
    const text = String(name || '');
    for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    return hash % 360;
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/).slice(0, 2);
    const letters = parts.map((part) => part.charAt(0).toUpperCase()).join('');
    return letters || '?';
  }

  function avatarGradient(name) {
    const hue = hashHue(name);
    return 'linear-gradient(140deg, hsl(' + hue + ' 85% 62%), hsl(' + ((hue + 36) % 360) + ' 80% 48%))';
  }

  function avatar(name, size) {
    const px = size || 36;
    const font = Math.max(11, Math.round(px * 0.34));
    return '<span class="avatar" style="width:' + px + 'px;height:' + px + 'px;font-size:' + font + 'px;background:' + avatarGradient(name) + '">' + escapeHtml(initials(name)) + '</span>';
  }

  function currentFile() {
    const path = window.location.pathname || '';
    const file = path.split('/').pop();
    return file || 'index.html';
  }

  function ensureRoots() {
    if (!document.getElementById('toast-wrap')) {
      document.body.insertAdjacentHTML('beforeend', '<div class="toast-wrap" id="toast-wrap" role="status" aria-live="polite"></div>');
    }
    if (!document.getElementById('modal-root')) {
      document.body.insertAdjacentHTML('beforeend', [
        '<div id="modal-root" class="modal-root" hidden>',
        '<div class="modal-backdrop" data-close="true"></div>',
        '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">',
        '<div class="modal-head between">',
        '<h3 id="modal-title"></h3>',
        '<button type="button" class="icon-btn" data-close="true" aria-label="Close dialog"><i data-lucide="x"></i></button>',
        '</div>',
        '<div class="modal-body" id="modal-body"></div>',
        '</div>',
        '</div>'
      ].join(''));
      document.getElementById('modal-root').addEventListener('click', (event) => {
        if (event.target.closest('[data-close="true"]')) closeModal();
      });
    }
  }

  function toast(message, type) {
    ensureRoots();
    const kind = type || 'info';
    const icon = kind === 'success' ? 'check' : kind === 'error' ? 'alert-triangle' : 'info';
    const wrap = document.getElementById('toast-wrap');
    const el = document.createElement('div');
    el.className = 'toast toast-' + kind;
    el.innerHTML = '<i data-lucide="' + icon + '"></i><span>' + escapeHtml(message) + '</span>';
    wrap.appendChild(el);
    icons();
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 280);
    }, 3400);
  }

  function flash(message, type) {
    sessionStorage.setItem('skillsync_flash', JSON.stringify({ message, type: type || 'success' }));
  }

  function consumeFlash() {
    const raw = sessionStorage.getItem('skillsync_flash');
    if (!raw) return;
    sessionStorage.removeItem('skillsync_flash');
    try {
      const data = JSON.parse(raw);
      if (data && data.message) toast(data.message, data.type || 'success');
    } catch (err) {
      sessionStorage.removeItem('skillsync_flash');
    }
  }

  function openModal(options) {
    ensureRoots();
    const opts = options || {};
    const root = document.getElementById('modal-root');
    root.hidden = false;
    document.body.classList.add('modal-open');
    document.getElementById('modal-title').textContent = opts.title || '';
    document.getElementById('modal-body').innerHTML = opts.html || '';
    if (typeof opts.onMount === 'function') opts.onMount(root);
    icons();
    const field = root.querySelector('#modal-body input, #modal-body textarea, #modal-body select, #modal-body button');
    if (field) field.focus();
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.hidden = true;
    document.body.classList.remove('modal-open');
    const body = document.getElementById('modal-body');
    if (body) body.innerHTML = '';
  }

  function confirmModal(options) {
    const opts = options || {};
    openModal({
      title: opts.title || 'Confirm',
      html: [
        '<p class="modal-copy">' + escapeHtml(opts.text || '') + '</p>',
        '<div class="modal-actions">',
        '<button type="button" class="btn btn-ghost" data-close="true">Cancel</button>',
        '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" id="modal-confirm">' + escapeHtml(opts.confirmText || 'Confirm') + '</button>',
        '</div>'
      ].join(''),
      onMount(root) {
        root.querySelector('#modal-confirm').addEventListener('click', () => {
          if (typeof opts.onConfirm === 'function') opts.onConfirm();
        });
      }
    });
  }

  const BASE_TITLE = document.title;

  function notifIcon(kind) {
    if (kind === 'chat') return 'message-square';
    if (kind === 'accepted') return 'check-circle-2';
    if (kind === 'rejected') return 'x-circle';
    if (kind === 'like') return 'heart';
    if (kind === 'follow') return 'user-plus';
    if (kind === 'timer') return 'alarm-clock';
    return 'inbox';
  }

  function renderNotifications(me) {
    const badge = document.getElementById('notif-count');
    const listEl = document.getElementById('notif-list');
    if (!badge || !listEl || typeof SkillSync.getNotifications !== 'function') return;
    const all = SkillSync.getNotifications(me.id);
    const unread = all.filter((n) => !n.read).length;
    badge.textContent = unread > 9 ? '9+' : String(unread);
    badge.hidden = unread === 0;
    document.title = unread > 0 ? '(' + unread + ') ' + BASE_TITLE : BASE_TITLE;

    if (!all.length) {
      listEl.innerHTML = '<div class="faint tiny" style="padding:18px 8px;text-align:center">You’re all caught up. Requests &amp; team messages appear here.</div>';
      return;
    }
    listEl.innerHTML = all.slice(0, 20).map((n) => [
      '<a href="' + escapeHtml(n.link || 'requests.html') + '" class="notif-item kind-' + escapeHtml(n.kind) + (n.read ? '' : ' unread') + '" data-notif-id="' + escapeHtml(n.id) + '">',
      '<span class="notif-ico"><i data-lucide="' + notifIcon(n.kind) + '"></i></span>',
      '<div class="notif-body"><div class="notif-title"><span>' + escapeHtml(n.title) + '</span><span class="faint tiny">' + escapeHtml(timeAgo(n.createdAt)) + '</span></div>',
      '<div class="notif-text">' + escapeHtml(n.body) + '</div></div>',
      n.read ? '' : '<span class="notif-dot" aria-hidden="true"></span>',
      '</a>'
    ].join('')).join('');
    icons();
  }

  function showNotifPopup(ntf) {
    if (!ntf) return;
    if (ntf.kind === 'chat' && currentFile() === 'chat.html') {
      const targetHash = '#' + (String(ntf.link || '').split('#')[1] || '');
      if (window.location.hash === targetHash) {
        SkillSync.markNotificationRead(ntf.id);
        syncChrome();
        return;
      }
    }
    ensureRoots();
    const wrap = document.getElementById('toast-wrap');
    const existingPopups = wrap.querySelectorAll('.notif-popup');
    if (existingPopups.length >= 2) existingPopups[0].remove();

    const el = document.createElement('div');
    el.className = 'notif-popup kind-' + escapeHtml(ntf.kind || 'request');
    el.setAttribute('role', 'status');
    el.innerHTML = [
      '<span class="notif-ico"><i data-lucide="' + notifIcon(ntf.kind) + '"></i></span>',
      '<div class="notif-body"><div class="notif-title"><span>' + escapeHtml(ntf.title) + '</span></div><div class="notif-text">' + escapeHtml(ntf.body) + '</div></div>',
      '<button type="button" class="notif-close" aria-label="Dismiss notification"><i data-lucide="x" style="width:14px;height:14px"></i></button>'
    ].join('');
    wrap.appendChild(el);
    icons();

    let timer = null;
    function dismiss() {
      clearTimeout(timer);
      el.classList.add('out');
      setTimeout(() => el.remove(), 250);
    }
    function scheduleHide() {
      clearTimeout(timer);
      timer = setTimeout(dismiss, 4500);
    }
    el.addEventListener('mouseenter', () => clearTimeout(timer));
    el.addEventListener('mouseleave', scheduleHide);
    el.addEventListener('click', (event) => {
      if (event.target.closest('.notif-close')) {
        event.stopPropagation();
        dismiss();
        return;
      }
      SkillSync.markNotificationRead(ntf.id);
      window.location.href = ntf.link || 'requests.html';
    });
    scheduleHide();
  }

  function syncChrome() {
    const me = SkillSync.getCurrentUser();
    if (!me) return;
    const avatarEl = document.getElementById('nav-avatar');
    if (avatarEl) {
      avatarEl.textContent = initials(me.name);
      avatarEl.style.background = avatarGradient(me.name);
    }
    const nameEl = document.getElementById('nav-name');
    if (nameEl) nameEl.textContent = me.name;
    const emailEl = document.getElementById('nav-email');
    if (emailEl) emailEl.textContent = me.email;
    const count = SkillSync.pendingIncomingCount(me.id);
    const pill = document.getElementById('req-count');
    if (pill) {
      pill.textContent = String(count);
      pill.hidden = count === 0;
    }
    const chatPill = document.getElementById('chat-count');
    if (chatPill && typeof SkillSync.unreadChatCount === 'function') {
      const chatUnread = SkillSync.unreadChatCount(me.id);
      chatPill.textContent = String(chatUnread);
      chatPill.hidden = chatUnread === 0;
    }
    renderNotifications(me);
    tickHackathonTimers();
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (d > 0) return d + 'd ' + pad(h) + 'h ' + pad(m) + 'm';
    return pad(h) + ':' + pad(m) + ':' + pad(s);
  }

  function formatRoomCountdown(room) {
    if (!room || (!room.startsAt && !room.endsAt)) return null;
    const now = Date.now();
    const startMs = room.startsAt ? new Date(room.startsAt).getTime() : 0;
    const endMs = room.endsAt ? new Date(room.endsAt).getTime() : 0;
    if (startMs && now < startMs) {
      return { state: 'upcoming', urgent: false, label: 'Starts in ' + formatDuration(startMs - now), remainingMs: startMs - now };
    }
    if (endMs && now < endMs) {
      const left = endMs - now;
      return { state: 'live', urgent: left <= 3600000, label: 'Ends in ' + formatDuration(left), remainingMs: left };
    }
    if (endMs && now >= endMs) {
      return { state: 'ended', urgent: false, label: 'Ended', remainingMs: 0 };
    }
    return { state: 'live', urgent: false, label: 'Live now', remainingMs: 0 };
  }

  function tickHackathonTimers() {
    const pill = document.getElementById('hackathon-timer-bar');
    const me = SkillSync.getCurrentUser();
    if (!me || typeof SkillSync.getActiveHackathonTimers !== 'function') return;
    const rooms = SkillSync.getActiveHackathonTimers(me.id);
    if (!rooms.length) {
      if (pill) pill.hidden = true;
      return;
    }

    let fired = {};
    try { fired = JSON.parse(localStorage.getItem('skillsync.timerAlerts.v1') || '{}'); } catch (e) { fired = {}; }
    let changed = false;
    const now = Date.now();

    function fireAlert(room, key, title, body) {
      const fullKey = me.id + ':' + room.id + ':' + key;
      if (fired[fullKey]) return;
      fired[fullKey] = true;
      changed = true;
      const ntf = { id: 'tm_' + Date.now(), userId: me.id, kind: 'timer', title, body, link: 'chat.html#' + room.id, read: false, createdAt: new Date().toISOString() };
      showNotifPopup(ntf);
      if (typeof SkillSync.pushNotification === 'function') {
        SkillSync.pushNotification({ userId: me.id, kind: 'timer', title, body, link: 'chat.html#' + room.id });
      }
    }

    rooms.forEach((room) => {
      const startMs = room.startsAt ? new Date(room.startsAt).getTime() : 0;
      const endMs = room.endsAt ? new Date(room.endsAt).getTime() : 0;
      const evTitle = room.eventName || room.title;
      if (startMs && now >= startMs && now - startMs < 1800000 && (!endMs || now < endMs)) {
        fireAlert(room, 'started', evTitle + ' Started!', 'Your hackathon room "' + room.title + '" is live now.');
      }
      if (endMs && now < endMs) {
        const left = endMs - now;
        if (left <= 3600000 && left > 900000) {
          fireAlert(room, '1h', '1 Hour Left!', evTitle + ' ends in under 1 hour. Push your final updates!');
        } else if (left <= 900000) {
          fireAlert(room, '15m', '15 Mins Left!', evTitle + ' is almost over — prepare your submission!');
        }
      } else if (endMs && now >= endMs && now - endMs < 1800000) {
        fireAlert(room, 'ended', evTitle + ' Ended', 'Time is up for "' + room.title + '".');
      }
    });

    if (changed) localStorage.setItem('skillsync.timerAlerts.v1', JSON.stringify(fired));

    if (!pill) return;
    const primary = rooms[0];
    const info = formatRoomCountdown(primary);
    if (!info) {
      pill.hidden = true;
      return;
    }
    pill.hidden = false;
    pill.href = 'chat.html#' + primary.id;
    pill.classList.toggle('urgent', !!info.urgent);
    pill.innerHTML = '<i data-lucide="alarm-clock" style="width:14px;height:14px"></i><span>' + escapeHtml(primary.eventName || primary.title) + '</span><span class="mono">' + escapeHtml(info.label) + '</span>';
    icons();
  }

  function injectNav() {
    const me = SkillSync.getCurrentUser();
    if (!me || document.getElementById('app-sidebar')) return;
    const count = SkillSync.pendingIncomingCount(me.id);
    const chatCount = typeof SkillSync.unreadChatCount === 'function' ? SkillSync.unreadChatCount(me.id) : 0;
    const notifCount = typeof SkillSync.unreadNotificationCount === 'function' ? SkillSync.unreadNotificationCount(me.id) : 0;
    const file = currentFile();
    const groups = [
      {
        label: 'Discover',
        items: [
          ['feed.html', 'newspaper', 'Feed'],
          ['find-projects.html', 'compass', 'Find Projects'],
          ['events.html', 'trophy', 'Events & Rooms'],
          ['find-teammates.html', 'users', 'Find Teammates'],
          ['leaderboard.html', 'award', 'Leaderboard'],
          ['courses.html', 'book-open', 'Courses']
        ]
      },
      {
        label: 'Workspace',
        items: [
          ['requests.html', 'inbox', 'Requests'],
          ['dashboard.html', 'layout-dashboard', 'Dashboard'],
          ['chat.html', 'message-square', 'Chat'],
          ['skills.html', 'user', 'My Profile']
        ]
      }
    ];
    const groupsHtml = groups.map((group) => {
      const itemsHtml = group.items.map((item) => {
        const active = file === item[0] ? ' active' : '';
        const current = file === item[0] ? ' aria-current="page"' : '';
        let pill = '';
        if (item[0] === 'requests.html') pill = '<span class="count-pill" id="req-count"' + (count ? '' : ' hidden') + '>' + count + '</span>';
        if (item[0] === 'chat.html') pill = '<span class="count-pill" id="chat-count"' + (chatCount ? '' : ' hidden') + '>' + chatCount + '</span>';
        return '<a href="' + item[0] + '" data-nav="' + item[0] + '" class="' + active.trim() + '"' + current + '><i data-lucide="' + item[1] + '"></i><span>' + item[2] + '</span>' + pill + '</a>';
      }).join('');
      return '<div><div class="nav-group-label">' + group.label + '</div><div class="nav-links">' + itemsHtml + '</div></div>';
    }).join('');
    const createActive = file === 'create-project.html' ? ' active-page' : '';
    const brandSvg = '<svg viewBox="0 0 40 40" width="22" height="22"><defs><linearGradient id="nav-blue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#80f5fc"/><stop offset="1" stop-color="#7391ff"/></linearGradient><linearGradient id="nav-violet" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a4a0ff"/><stop offset="1" stop-color="#6755e9"/></linearGradient></defs><path d="M34 3H17L2 18l10 10 6-6-4-4 8-8h12z" fill="url(#nav-blue)"/><path d="M6 37h17l15-15-10-10-6 6 4 4-8 8H6z" fill="url(#nav-violet)"/></svg>';
    const html = [
      '<aside class="sidebar" id="app-sidebar" aria-label="Primary">',
      '<div class="sidebar-head">',
      '<a class="brand" href="feed.html"><span class="brand-mark" aria-hidden="true">' + brandSvg + '</span><span>SkillSync</span></a>',
      '<button type="button" class="sidebar-close" id="sidebar-close" aria-label="Close navigation"><i data-lucide="x"></i></button>',
      '</div>',
      '<a class="btn btn-primary create-link' + createActive + '" href="create-project.html"><i data-lucide="plus"></i> Create Project</a>',
      '<div class="sidebar-scroll">' + groupsHtml + '</div>',
      '<div class="sidebar-foot">',
      '<a href="skills.html" class="row" style="flex:1;min-width:0;text-decoration:none">' + avatar(me.name, 34) + '<div style="min-width:0"><strong class="ellipsis" style="display:block;font-size:13px">' + escapeHtml(me.name) + '</strong><div class="faint tiny ellipsis">' + escapeHtml(me.college || me.status || 'Campus builder') + '</div></div></a>',
      '<button type="button" class="icon-btn" id="sidebar-logout" title="Log out" aria-label="Log out"><i data-lucide="log-out"></i></button>',
      '</div>',
      '</aside>',
      '<div class="sidebar-backdrop" id="sidebar-backdrop"></div>',
      '<header class="topbar" id="app-topbar">',
      '<div class="topbar-left">',
      '<button type="button" class="nav-toggle" id="nav-toggle" aria-label="Open menu" aria-expanded="false"><i data-lucide="menu"></i></button>',
      '<a class="brand mobile-brand" href="feed.html"><span class="brand-mark" aria-hidden="true">' + brandSvg + '</span><span>SkillSync</span></a>',
      '<a class="timer-pill" id="hackathon-timer-bar" href="events.html" hidden></a>',
      '</div>',
      '<div class="nav-actions">',
      '<div class="notif-wrap" id="notif-wrap">',
      '<button type="button" class="notif-btn" id="notif-btn" aria-label="Notifications" aria-haspopup="true" aria-expanded="false"><i data-lucide="bell"></i><span class="notif-badge" id="notif-count"' + (notifCount ? '' : ' hidden') + '>' + notifCount + '</span></button>',
      '<div class="notif-menu" id="notif-menu">',
      '<div class="notif-head"><strong>Notifications</strong><button type="button" class="text-btn" id="notif-read-all">Mark all read</button></div>',
      '<div class="notif-list" id="notif-list"></div>',
      '</div>',
      '</div>',
      '<div class="user-menu" id="user-menu">',
      '<button type="button" class="avatar" id="nav-avatar" aria-haspopup="true" aria-expanded="false" style="background:' + avatarGradient(me.name) + '">' + escapeHtml(initials(me.name)) + '</button>',
      '<div class="menu" id="user-dropdown">',
      '<div class="menu-meta"><strong id="nav-name" class="ellipsis">' + escapeHtml(me.name) + '</strong><div id="nav-email" class="faint tiny ellipsis">' + escapeHtml(me.email) + '</div></div>',
      '<a href="skills.html?edit=1"><i data-lucide="pencil"></i> Edit profile</a>',
      '<button type="button" id="logout-btn"><i data-lucide="log-out"></i> Log out</button>',
      '</div>',
      '</div>',
      '</div>',
      '</header>'
    ].join('');
    document.body.insertAdjacentHTML('afterbegin', html);
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const toggle = document.getElementById('nav-toggle');
    const closeBtn = document.getElementById('sidebar-close');
    const dropdown = document.getElementById('user-dropdown');
    const avatarBtn = document.getElementById('nav-avatar');
    const notifBtn = document.getElementById('notif-btn');
    const notifMenu = document.getElementById('notif-menu');
    const notifWrap = document.getElementById('notif-wrap');
    renderNotifications(me);
    tickHackathonTimers();

    function setSidebar(open) {
      sidebar.classList.toggle('open', open);
      backdrop.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    toggle.addEventListener('click', () => setSidebar(!sidebar.classList.contains('open')));
    closeBtn.addEventListener('click', () => setSidebar(false));
    backdrop.addEventListener('click', () => setSidebar(false));

    notifBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      dropdown.classList.remove('open');
      avatarBtn.setAttribute('aria-expanded', 'false');
      const open = notifMenu.classList.toggle('open');
      notifBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) renderNotifications(SkillSync.getCurrentUser());
    });
    document.getElementById('notif-read-all').addEventListener('click', (event) => {
      event.stopPropagation();
      if (typeof SkillSync.markAllNotificationsRead === 'function') SkillSync.markAllNotificationsRead();
      syncChrome();
    });
    notifMenu.addEventListener('click', (event) => {
      const item = event.target.closest('[data-notif-id]');
      if (!item) return;
      if (typeof SkillSync.markNotificationRead === 'function') {
        SkillSync.markNotificationRead(item.getAttribute('data-notif-id'));
      }
      notifMenu.classList.remove('open');
      syncChrome();
    });
    avatarBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      notifMenu.classList.remove('open');
      notifBtn.setAttribute('aria-expanded', 'false');
      const open = dropdown.classList.toggle('open');
      avatarBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    async function handleLogout() {
      if (typeof sb !== 'undefined') await sb.auth.signOut();
      SkillSync.logout();
      flash('Signed out.', 'info');
      window.location.href = 'login.html';
    }
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('sidebar-logout').addEventListener('click', handleLogout);
    document.addEventListener('click', (event) => {
      if (!document.getElementById('user-menu').contains(event.target)) dropdown.classList.remove('open');
      if (notifWrap && !notifWrap.contains(event.target)) {
        notifMenu.classList.remove('open');
        notifBtn.setAttribute('aria-expanded', 'false');
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 980) setSidebar(false);
    });
  }

  function bindSpotlight() {
    document.addEventListener('pointermove', (event) => {
      const card = event.target.closest ? event.target.closest('.spotlight') : null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', (event.clientX - rect.left) + 'px');
      card.style.setProperty('--mouse-y', (event.clientY - rect.top) + 'px');
    });
  }

  function editing(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function bindKeys() {
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        const root = document.getElementById('modal-root');
        if (root && !root.hidden) {
          closeModal();
          return;
        }
        const sidebar = document.getElementById('app-sidebar');
        if (sidebar) sidebar.classList.remove('open');
        const backdrop = document.getElementById('sidebar-backdrop');
        if (backdrop) backdrop.classList.remove('open');
        const notifMenu = document.getElementById('notif-menu');
        if (notifMenu) notifMenu.classList.remove('open');
        const dropdown = document.getElementById('user-dropdown');
        if (dropdown) dropdown.classList.remove('open');
      }
      if (event.key === '/' && !editing(event.target)) {
        const search = document.querySelector('[data-search]');
        if (search) {
          event.preventDefault();
          search.focus();
        }
      }
    });
  }

  function tagEditor(mount, options) {
    const opts = options || {};
    let tags = Array.isArray(opts.initial) ? opts.initial.slice(0, opts.max || 12) : [];
    const suggestions = opts.suggestions || [];
    const placeholder = opts.placeholder || 'Type and press Enter';
    const max = opts.max || 12;
    mount.innerHTML = [
      '<div class="tag-box">',
      '<div class="tag-list"></div>',
      '<input class="tag-entry" type="text" autocomplete="off" placeholder="' + escapeHtml(placeholder) + '" aria-label="' + escapeHtml(placeholder) + '" />',
      '</div>',
      suggestions.length ? '<div class="suggest"></div>' : ''
    ].join('');
    const list = mount.querySelector('.tag-list');
    const input = mount.querySelector('.tag-entry');
    const suggest = mount.querySelector('.suggest');

    function emit() {
      if (typeof opts.onChange === 'function') opts.onChange(tags.slice());
    }

    function paint() {
      list.innerHTML = tags.map((tag, index) => {
        return '<button type="button" class="tag tag-edit" data-index="' + index + '">' + escapeHtml(tag) + '<i data-lucide="x"></i></button>';
      }).join('');
      if (suggest) {
        suggest.innerHTML = suggestions.map((skill, index) => {
          const on = tags.some((tag) => tag.toLowerCase() === skill.toLowerCase());
          return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-index="' + index + '">' + escapeHtml(skill) + '</button>';
        }).join('');
      }
      icons();
    }

    function commit(raw) {
      String(raw || '').split(',').forEach((part) => {
        const value = part.trim().replace(/\s+/g, ' ').slice(0, 32);
        if (!value || tags.length >= max) return;
        if (tags.some((tag) => tag.toLowerCase() === value.toLowerCase())) return;
        tags.push(value);
      });
      paint();
      emit();
    }

    list.addEventListener('click', (event) => {
      const button = event.target.closest('[data-index]');
      if (!button) return;
      tags.splice(Number(button.getAttribute('data-index')), 1);
      paint();
      emit();
    });
    if (suggest) {
      suggest.addEventListener('click', (event) => {
        const button = event.target.closest('[data-index]');
        if (!button) return;
        const name = suggestions[Number(button.getAttribute('data-index'))];
        const existing = tags.findIndex((tag) => tag.toLowerCase() === name.toLowerCase());
        if (existing >= 0) tags.splice(existing, 1);
        else if (tags.length < max) tags.push(name);
        paint();
        emit();
      });
    }
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ',') {
        event.preventDefault();
        commit(input.value);
        input.value = '';
      } else if (event.key === 'Backspace' && !input.value && tags.length) {
        tags.pop();
        paint();
        emit();
      }
    });
    paint();
    return {
      get() { return tags.slice(); },
      set(next) {
        tags = Array.isArray(next) ? next.slice(0, max) : [];
        paint();
        emit();
      }
    };
  }

  function skillTags(skills, mine) {
    const have = new Set((mine || []).map((skill) => String(skill).toLowerCase()));
    return (skills || []).map((skill) => {
      const on = have.has(String(skill).toLowerCase());
      return '<span class="tag' + (on ? ' tag-on' : '') + '">' + escapeHtml(skill) + '</span>';
    }).join('');
  }

  function matchRing(pct) {
    const value = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    const cls = value >= 70 ? 'match-high' : value >= 40 ? 'match-mid' : 'match-low';
    const label = value >= 70 ? 'Strong skill match' : value >= 40 ? 'Partial skill match' : 'Stretch skill match';
    return '<div class="match-ring ' + cls + '" style="--p:' + value + '" title="' + label + '" aria-label="' + label + ' ' + value + ' percent"><span>' + value + '%</span></div>';
  }

  function projectBadge(status) {
    const map = { Ideation: 'badge-indigo', 'In Progress': 'badge-amber', Completed: 'badge-emerald' };
    return '<span class="badge ' + (map[status] || 'badge-indigo') + '">' + escapeHtml(status || 'Ideation') + '</span>';
  }

  function requestBadge(status) {
    const map = {
      pending: ['badge-amber', 'Pending'],
      accepted: ['badge-emerald', 'Accepted'],
      rejected: ['badge-rose', 'Rejected']
    };
    const item = map[status] || ['badge-indigo', status || 'Pending'];
    return '<span class="badge ' + item[0] + '">' + escapeHtml(item[1]) + '</span>';
  }

  function categoryIcon(category) {
    const map = { Hackathon: 'trophy', Academic: 'graduation-cap', Startup: 'rocket', 'Open Source': 'git-branch' };
    return map[category] || 'folder';
  }

  function timeAgo(iso) {
    const then = new Date(iso).getTime();
    if (Number.isNaN(then)) return '';
    const seconds = Math.max(0, (Date.now() - then) / 1000);
    if (seconds < 45) return 'just now';
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return minutes + 'm ago';
    const hours = Math.round(minutes / 60);
    if (hours < 24) return hours + 'h ago';
    const days = Math.round(hours / 24);
    if (days < 14) return days + 'd ago';
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function prettyDate(value) {
    if (!value) return 'No deadline';
    const date = new Date(String(value).length === 10 ? value + 'T00:00:00' : value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function normalizeUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    return 'https://' + raw.replace(/^\/+/, '');
  }

  function safeUrl(value) {
    if (!value) return '';
    try {
      const url = new URL(normalizeUrl(value));
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.href;
    } catch (err) {
      return '';
    }
    return '';
  }

  function shortLink(value) {
    const href = safeUrl(value);
    if (!href) return '';
    try {
      const url = new URL(href);
      return (url.host.replace(/^www\./, '') + url.pathname.replace(/\/$/, '')).replace(/\/$/, '');
    } catch (err) {
      return href;
    }
  }

  function socialLinks(user) {
    const iconsSvg = {
      github: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.88-2.78.62-3.37-1.21-3.37-1.21-.46-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.86.09-.67.35-1.12.64-1.38-2.22-.26-4.55-1.14-4.55-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.4 9.4 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2z"/></svg>',
      linkedin: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>'
    };
    const items = [
      ['github', user.github, 'GitHub'],
      ['linkedin', user.linkedin, 'LinkedIn']
    ];
    return items.map((item) => {
      const href = safeUrl(item[1]);
      if (!href) return '';
      return '<a class="icon-btn" href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" aria-label="' + item[2] + '" title="' + item[2] + '">' + iconsSvg[item[0]] + '</a>';
    }).join('');
  }

  function likeButton(userId) {
    const me = SkillSync.getCurrentUser();
    const stats = typeof SkillSync.getLikeStats === 'function' ? SkillSync.getLikeStats(userId) : { count: 0, likedByMe: false };
    const disabled = me && me.id === userId ? ' disabled title="Your profile"' : '';
    return '<button type="button" class="like-btn' + (stats.likedByMe ? ' liked' : '') + '" data-like-user="' + escapeHtml(userId) + '"' + disabled + '><i data-lucide="heart"></i><span>' + stats.count + '</span></button>';
  }

  function followButton(userId) {
    const me = SkillSync.getCurrentUser();
    if (!me || me.id === userId) return '';
    const stats = typeof SkillSync.getFollowStats === 'function'
      ? SkillSync.getFollowStats(userId)
      : { followersCount: 0, followedByMe: false, isMutual: false };
    const cls = stats.isMutual ? ' following mutual' : stats.followedByMe ? ' following' : '';
    const label = stats.isMutual ? 'Mutual' : stats.followedByMe ? 'Following' : 'Follow';
    const icon = stats.isMutual ? 'user-check' : stats.followedByMe ? 'check' : 'user-plus';
    return '<button type="button" class="follow-btn' + cls + '" data-follow-user="' + escapeHtml(userId) + '"><i data-lucide="' + icon + '"></i><span>' + label + ' (' + stats.followersCount + ')</span></button>';
  }

  function mutualBadge(userId) {
    const me = SkillSync.getCurrentUser();
    if (!me || me.id === userId || typeof SkillSync.getFollowStats !== 'function') return '';
    const stats = SkillSync.getFollowStats(userId);
    if (!stats.isMutual) return '';
    return '<span class="badge badge-emerald" title="You follow each other"><i data-lucide="user-check" style="width:12px;height:12px;margin-right:4px"></i>Mutual</span>';
  }

  function openProfile(userId) {
    const person = SkillSync.userById(userId);
    if (!person) return;
    const me = SkillSync.getCurrentUser();
    const mySkills = me ? me.skills || [] : [];
    const line = [person.college, person.branch, person.year].filter(Boolean).join(' · ') || 'Campus student';
    const skillsHtml = (person.skills && person.skills.length)
      ? skillTags(person.skills, mySkills)
      : '<span class="faint tiny">No skills listed yet</span>';
    const interestsHtml = (person.interests && person.interests.length)
      ? person.interests.map((item) => '<span class="interest">' + escapeHtml(item) + '</span>').join('')
      : '<span class="faint tiny">No interests listed</span>';
    const linksHtml = socialLinks(person) || '<span class="faint tiny">No public links added</span>';

    const activity = typeof SkillSync.getUserActivity === 'function' ? SkillSync.getUserActivity(person.id) : { rooms: [], projects: [], posts: [] };
    const roomItems = activity.rooms.map((r) => '<div class="activity-item"><div class="between"><strong>' + escapeHtml(r.title) + '</strong>' + projectBadge(r.status) + '</div><div class="faint tiny mt-2"><span class="badge badge-indigo">' + escapeHtml(r.eventName || 'Hackathon') + '</span> · ' + ((r.team || []).find((m) => m.userId === person.id)?.role || 'Member') + '</div></div>').join('');
    const projItems = activity.projects.map((p) => '<div class="activity-item"><div class="between"><strong>' + escapeHtml(p.title) + '</strong>' + projectBadge(p.status) + '</div><div class="faint tiny mt-2">' + escapeHtml(p.category) + ' · ' + ((p.team || []).find((m) => m.userId === person.id)?.role || 'Member') + '</div></div>').join('');
    const postItems = activity.posts.slice(0, 4).map((post) => '<div class="activity-item"><div class="between"><strong>Achievement Post</strong><span class="faint tiny">' + escapeHtml(timeAgo(post.createdAt)) + '</span></div><p class="muted tiny mt-2">' + escapeHtml(post.caption || 'Shared a photo') + '</p></div>').join('');
    const activityHtml = (roomItems || projItems || postItems)
      ? [
        roomItems ? '<div class="label">Hackathons &amp; Event Rooms</div><div class="stack mt-2" style="gap:8px">' + roomItems + '</div>' : '',
        projItems ? '<div class="label mt-4">Projects</div><div class="stack mt-2" style="gap:8px">' + projItems + '</div>' : '',
        postItems ? '<div class="label mt-4">Recent Feed Posts</div><div class="stack mt-2" style="gap:8px">' + postItems + '</div>' : ''
      ].join('')
      : '<p class="faint tiny">No projects, hackathons, or posts logged yet.</p>';

    const followStats = typeof SkillSync.getFollowStats === 'function'
      ? SkillSync.getFollowStats(person.id)
      : { followersCount: 0, followingCount: 0 };

    openModal({
      title: person.name || 'Student Profile',
      html: [
        '<div class="row start">', avatar(person.name, 56),
        '<div><div class="row wrap">' + statusBadge(person.status) + mutualBadge(person.id) + likeButton(person.id) + followButton(person.id) + '</div><div class="muted tiny mt-2">' + escapeHtml(line) + '</div><div class="faint tiny mt-2">' + followStats.followersCount + ' followers · ' + followStats.followingCount + ' following · ' + escapeHtml(person.email || '') + '</div></div>',
        '</div>',
        '<div class="tabs mt-4" role="tablist"><button type="button" class="tab active" data-prof-tab="overview">Overview</button><button type="button" class="tab" data-prof-tab="activity">Recent Activity (' + (activity.rooms.length + activity.projects.length + activity.posts.length) + ')</button></div>',
        '<div id="prof-pane-overview">',
        '<div class="mt-3"><div class="label">Bio</div><p class="mt-2">' + escapeHtml(person.bio || 'No bio added yet.') + '</p></div>',
        '<div class="mt-4"><div class="label">Skills</div><div class="tags mt-2">' + skillsHtml + '</div></div>',
        '<div class="mt-4"><div class="label">Interests</div><div class="tags mt-2">' + interestsHtml + '</div></div>',
        '<div class="mt-4 between wrap"><div class="socials">' + linksHtml + '</div><button type="button" class="btn btn-ghost btn-sm" data-close="true">Close</button></div>',
        '</div>',
        '<div id="prof-pane-activity" hidden>' + activityHtml + '<div class="modal-actions"><button type="button" class="btn btn-ghost btn-sm" data-close="true">Close</button></div></div>'
      ].join(''),
      onMount(root) {
        root.querySelectorAll('[data-prof-tab]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const tab = btn.getAttribute('data-prof-tab');
            root.querySelectorAll('[data-prof-tab]').forEach((b) => b.classList.toggle('active', b === btn));
            root.querySelector('#prof-pane-overview').hidden = tab !== 'overview';
            root.querySelector('#prof-pane-activity').hidden = tab !== 'activity';
          });
        });
      }
    });
  }

  function coveredText(userSkills, projectSkills) {
    const needed = projectSkills || [];
    if (!needed.length) return 'Open to any skill mix';
    const have = new Set((userSkills || []).map((skill) => String(skill).toLowerCase()));
    const hit = needed.filter((skill) => have.has(String(skill).toLowerCase())).length;
    return hit + ' of ' + needed.length + ' skills covered';
  }

  function emptyState(opts) {
    const options = opts || {};
    return [
      '<div class="empty glass">',
      '<div class="empty-icon"><i data-lucide="' + (options.icon || 'sparkles') + '"></i></div>',
      '<h3>' + escapeHtml(options.title || '') + '</h3>',
      '<p>' + escapeHtml(options.text || '') + '</p>',
      options.action || '',
      '</div>'
    ].join('');
  }

  function statusBadge(status) {
    const val = status || 'Available for Hackathons';
    const cls = val === 'Building / Busy'
      ? 'badge-amber'
      : val === 'Have an Idea'
        ? 'badge-indigo'
        : 'badge-emerald';
    return '<span class="badge ' + cls + '">' + escapeHtml(val) + '</span>';
  }

  function localISODate(date) {
    const value = date ? new Date(date.getTime()) : new Date();
    value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
    return value.toISOString().slice(0, 10);
  }

  function init() {
    ensureRoots();
    const page = document.body.getAttribute('data-page');
    if (page !== 'auth') {
      if (!SkillSync.requireAuth()) return;
      injectNav();
      if (typeof SkillSync.subscribeNotifications === 'function') {
        SkillSync.subscribeNotifications((ntf) => {
          syncChrome();
          window.dispatchEvent(new Event('skillsync:sync'));
          if (ntf) showNotifPopup(ntf);
        });
      }
      if (typeof SkillSync.syncProfiles === 'function') {
        SkillSync.syncProfiles().then((updated) => {
          if (updated) syncChrome();
        });
      }
      setInterval(tickHackathonTimers, 1000);
    }
    bindSpotlight();
    bindKeys();
    document.addEventListener('click', async (event) => {
      const likeBtn = event.target.closest('[data-like-user]');
      if (likeBtn && typeof SkillSync.toggleLike === 'function') {
        const targetId = likeBtn.getAttribute('data-like-user');
        const res = await SkillSync.toggleLike(targetId);
        if (!res.ok) {
          toast(res.message, 'error');
          return;
        }
        document.querySelectorAll('[data-like-user="' + targetId + '"]').forEach((btn) => {
          btn.classList.toggle('liked', res.liked);
          const span = btn.querySelector('span');
          if (span) span.textContent = String(res.stats.count);
        });
        window.dispatchEvent(new Event('skillsync:sync'));
        return;
      }
      const followBtn = event.target.closest('[data-follow-user]');
      if (followBtn && typeof SkillSync.toggleFollow === 'function') {
        const targetId = followBtn.getAttribute('data-follow-user');
        const res = await SkillSync.toggleFollow(targetId);
        if (!res.ok) {
          toast(res.message, 'error');
          return;
        }
        const s = res.stats;
        const label = s.isMutual ? 'Mutual' : s.followedByMe ? 'Following' : 'Follow';
        const icon = s.isMutual ? 'user-check' : s.followedByMe ? 'check' : 'user-plus';
        document.querySelectorAll('[data-follow-user="' + targetId + '"]').forEach((btn) => {
          btn.classList.toggle('following', s.followedByMe);
          btn.classList.toggle('mutual', s.isMutual);
          btn.innerHTML = '<i data-lucide="' + icon + '"></i><span>' + label + ' (' + s.followersCount + ')</span>';
        });
        icons();
        window.dispatchEvent(new Event('skillsync:sync'));
        return;
      }
      const profileBtn = event.target.closest('[data-view-profile]');
      if (!profileBtn) return;
      openProfile(profileBtn.getAttribute('data-view-profile'));
    });
    consumeFlash();
    icons();
    window.addEventListener('load', icons);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return {
    escape: escapeHtml,
    icons,
    toast,
    flash,
    openModal,
    openProfile,
    closeModal,
    confirmModal,
    syncChrome,
    tagEditor,
    avatar,
    initials,
    skillTags,
    matchRing,
    projectBadge,
    requestBadge,
    statusBadge,
    likeButton,
    followButton,
    mutualBadge,
    formatRoomCountdown,
    categoryIcon,
    timeAgo,
    prettyDate,
    normalizeUrl,
    safeUrl,
    shortLink,
    socialLinks,
    coveredText,
    emptyState,
    localISODate
  };
})();
