(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const root = document.getElementById('chat-root');
  let activeId = (window.location.hash || '').replace('#', '');

  function myTeams(user) {
    return SkillSync.getDB().projects.filter((project) => {
      return project.ownerId === user.id || (project.team || []).some((m) => m.userId === user.id);
    }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function render() {
    const user = SkillSync.getCurrentUser();
    const teams = myTeams(user);

    if (!teams.length) {
      root.innerHTML = UI.emptyState({
        icon: 'message-square',
        title: 'No team chats yet',
        text: 'Join an event room or project (or create one) to unlock live discussion with your teammates.',
        action: '<span class="row wrap"><a class="btn btn-primary btn-sm" href="events.html">Explore Events</a><a class="btn btn-ghost btn-sm" href="find-projects.html">Find Projects</a></span>'
      });
      UI.icons();
      return;
    }

    let current = teams.find((t) => t.id === activeId);
    if (!current) {
      current = teams[0];
      activeId = current.id;
    }
    if (typeof SkillSync.markChatNotificationsRead === 'function') {
      SkillSync.markChatNotificationsRead(current.id, user.id);
      UI.syncChrome();
    }

    const listHtml = teams.map((team) => {
      const isSelected = team.id === current.id;
      const badge = team.kind === 'room'
        ? '<span class="badge badge-indigo">' + UI.escape(team.eventName || 'Event') + '</span>'
        : '<span class="badge badge-emerald">' + UI.escape(team.category) + '</span>';
      return [
        '<button type="button" class="chat-item' + (isSelected ? ' active' : '') + '" data-room="' + team.id + '">',
        '<div class="between"><strong>' + UI.escape(team.title) + '</strong><span class="faint tiny">' + (team.team || []).length + ' members</span></div>',
        '<div class="row wrap mt-2">' + badge + '</div>',
        '</button>'
      ].join('');
    }).join('');

    const members = (current.team || []).map((m) => {
      const p = SkillSync.userById(m.userId);
      return p ? p.name : 'Student';
    }).join(', ');

    const msgs = SkillSync.getMessages(current.id);
    const msgsHtml = msgs.length
      ? msgs.map((m) => [
        '<div class="chat-msg' + (m.userId === user.id ? ' mine' : '') + '">',
        '<div class="chat-meta"><strong>' + UI.escape(m.userName) + '</strong><span>' + UI.escape(UI.timeAgo(m.createdAt)) + '</span></div>',
        '<div>' + UI.escape(m.text) + '</div>',
        '</div>'
      ].join('')).join('')
      : '<p class="faint tiny">No messages yet in ' + UI.escape(current.title) + '. Start the conversation!</p>';

    const headerBadge = current.kind === 'room'
      ? '<span class="badge badge-indigo"><i data-lucide="trophy" style="width:12px;height:12px;margin-right:4px"></i>' + UI.escape(current.eventName || 'Event Room') + '</span>'
      : UI.projectBadge(current.status);

    root.innerHTML = [
      '<div class="chat-shell">',
      '<aside class="panel glass chat-list"><div class="section-label" style="margin-bottom:4px">Your Rooms &amp; Projects</div>' + listHtml + '</aside>',
      '<section class="panel glass chat-panel">',
      '<div class="between start"><div><div class="row wrap">' + headerBadge + '<span class="faint tiny">' + UI.escape(members) + '</span></div><h2 class="mt-2">' + UI.escape(current.title) + '</h2></div><a class="btn btn-ghost btn-sm" href="dashboard.html#' + current.id + '">View Board</a></div>',
      '<div class="chat-log" id="chat-log">' + msgsHtml + '</div>',
      '<div class="chat-form"><input class="control" id="chat-input" maxlength="400" placeholder="Message ' + UI.escape(current.title) + '..." aria-label="Chat message" /><button type="button" class="btn btn-primary" id="chat-send"><i data-lucide="send"></i> Send</button></div>',
      '</section>',
      '</div>'
    ].join('');

    const log = document.getElementById('chat-log');
    if (log) log.scrollTop = log.scrollHeight;
    UI.icons();
  }

  async function handleSend() {
    const input = document.getElementById('chat-input');
    if (!input || !activeId) return;
    const result = await SkillSync.sendMessage(activeId, input.value, SkillSync.getCurrentUser());
    if (!result.ok) {
      UI.toast(result.message, 'error');
      return;
    }
    render();
    const nextInput = document.getElementById('chat-input');
    if (nextInput) nextInput.focus();
  }

  root.addEventListener('click', (event) => {
    const roomBtn = event.target.closest('[data-room]');
    if (roomBtn) {
      activeId = roomBtn.getAttribute('data-room');
      window.location.hash = activeId;
      render();
      return;
    }
    if (event.target.closest('#chat-send')) {
      handleSend();
    }
  });

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.id === 'chat-input') {
      event.preventDefault();
      handleSend();
    }
  });

  render();

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    render();
    UI.syncChrome();
  });

  SkillSync.subscribeMessages(() => {
    render();
  });

  window.addEventListener('hashchange', () => {
    activeId = (window.location.hash || '').replace('#', '');
    render();
  });
})();
