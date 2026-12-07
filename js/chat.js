/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const root = document.getElementById('chat-root');
  let activeId = (window.location.hash || '').replace('#', '');
  let pendingFile = null; // { file, fileName, fileType, fileSize }

  function myTeams(user) {
    return SkillSync.getDB().projects.filter((project) => {
      return project.ownerId === user.id || (project.team || []).some((m) => m.userId === user.id);
    }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function formatBytes(bytes) {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return Math.round(bytes / 1024) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function attachmentHtml(m) {
    if (!m.fileUrl) return '';
    if (String(m.fileType || '').startsWith('image/')) {
      return '<a href="' + UI.escape(m.fileUrl) + '" target="_blank" rel="noopener noreferrer" download="' + UI.escape(m.fileName || 'image') + '"><img class="chat-img" src="' + UI.escape(m.fileUrl) + '" alt="' + UI.escape(m.fileName || 'Attachment') + '" /></a>';
    }
    return '<a class="chat-file-card" href="' + UI.escape(m.fileUrl) + '" target="_blank" rel="noopener noreferrer" download="' + UI.escape(m.fileName || 'file') + '"><i data-lucide="file-text" style="width:15px;height:15px"></i><span>' + UI.escape(m.fileName || 'Attachment') + '</span><span class="faint tiny">' + UI.escape(formatBytes(m.fileSize)) + '</span></a>';
  }

  function render() {
    const user = SkillSync.getCurrentUser();
    const teams = myTeams(user);

    if (!teams.length) {
      root.innerHTML = UI.emptyState({
        icon: 'message-square',
        title: 'No team chats yet',
        text: 'Join an event room or project (or create one) to unlock live discussion and file sharing with your teammates.',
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
        m.text ? '<div>' + UI.escape(m.text) + '</div>' : '',
        attachmentHtml(m),
        '</div>'
      ].join('')).join('')
      : '<p class="faint tiny">No messages yet in ' + UI.escape(current.title) + '. Drop a file or say hi!</p>';

    const headerBadge = current.kind === 'room'
      ? '<span class="badge badge-indigo"><i data-lucide="trophy" style="width:12px;height:12px;margin-right:4px"></i>' + UI.escape(current.eventName || 'Event Room') + '</span>'
      : UI.projectBadge(current.status);

    const stagedHtml = pendingFile
      ? '<div class="attach-preview"><span class="row"><i data-lucide="paperclip" style="width:14px;height:14px"></i><strong>' + UI.escape(pendingFile.fileName) + '</strong><span class="faint tiny">(' + formatBytes(pendingFile.fileSize) + ')</span></span><button type="button" class="text-btn" id="clear-attach">Remove</button></div>'
      : '';

    root.innerHTML = [
      '<div class="chat-shell">',
      '<aside class="panel glass chat-list"><div class="section-label" style="margin-bottom:4px">Your Rooms &amp; Projects</div>' + listHtml + '</aside>',
      '<section class="panel glass chat-panel" id="chat-panel">',
      '<div class="chat-dropzone"><div><i data-lucide="upload-cloud" style="width:34px;height:34px;color:#22d3ee"></i><h3 class="mt-2">Drop file to share with ' + UI.escape(current.title) + '</h3><p class="faint tiny mt-2">Code, PDFs, screenshots, or zip archives</p></div></div>',
      '<div class="between start"><div><div class="row wrap">' + headerBadge + '<span class="faint tiny">' + UI.escape(members) + '</span></div><h2 class="mt-2">' + UI.escape(current.title) + '</h2></div><a class="btn btn-ghost btn-sm" href="dashboard.html#' + current.id + '">View Board</a></div>',
      '<div class="chat-log" id="chat-log">' + msgsHtml + '</div>',
      stagedHtml,
      '<div class="chat-form"><input type="file" id="chat-file-input" hidden /><button type="button" class="btn btn-ghost" id="chat-attach" title="Attach or drag & drop file" aria-label="Attach file"><i data-lucide="paperclip"></i></button><input class="control" id="chat-input" maxlength="400" placeholder="Message or drag & drop a file..." aria-label="Chat message" /><button type="button" class="btn btn-primary" id="chat-send"><i data-lucide="send"></i> Send</button></div>',
      '</section>',
      '</div>'
    ].join('');

    const log = document.getElementById('chat-log');
    if (log) log.scrollTop = log.scrollHeight;
    UI.icons();
  }

  function stageFile(file) {
    if (!file) return;
    pendingFile = { file, fileName: file.name, fileType: file.type || 'application/octet-stream', fileSize: file.size };
    render();
    const input = document.getElementById('chat-input');
    if (input) input.focus();
  }

  async function handleSend() {
    const input = document.getElementById('chat-input');
    if (!input || !activeId) return;
    const text = input.value;
    let fileMeta = null;
    if (pendingFile) {
      const uploaded = await SkillSync.uploadAttachment(pendingFile.file, 'chat-files');
      if (!uploaded.ok) {
        UI.toast(uploaded.message, 'error');
        return;
      }
      fileMeta = {
        fileName: pendingFile.fileName,
        fileType: pendingFile.fileType,
        fileSize: pendingFile.fileSize,
        fileUrl: uploaded.url
      };
    }
    const result = await SkillSync.sendMessage(activeId, text, SkillSync.getCurrentUser(), fileMeta);
    if (!result.ok) {
      UI.toast(result.message, 'error');
      return;
    }
    pendingFile = null;
    render();
    const nextInput = document.getElementById('chat-input');
    if (nextInput) nextInput.focus();
  }

  root.addEventListener('click', (event) => {
    const roomBtn = event.target.closest('[data-room]');
    if (roomBtn) {
      activeId = roomBtn.getAttribute('data-room');
      pendingFile = null;
      window.location.hash = activeId;
      render();
      return;
    }
    if (event.target.closest('#chat-attach')) {
      const fileInput = document.getElementById('chat-file-input');
      if (fileInput) fileInput.click();
      return;
    }
    if (event.target.closest('#clear-attach')) {
      pendingFile = null;
      render();
      return;
    }
    if (event.target.closest('#chat-send')) {
      handleSend();
    }
  });

  root.addEventListener('change', (event) => {
    if (event.target.id === 'chat-file-input' && event.target.files && event.target.files[0]) {
      stageFile(event.target.files[0]);
    }
  });

  root.addEventListener('dragover', (event) => {
    const panel = event.target.closest('#chat-panel');
    if (!panel) return;
    event.preventDefault();
    panel.classList.add('dragging');
  });

  root.addEventListener('dragleave', (event) => {
    const panel = event.target.closest('#chat-panel');
    if (!panel) return;
    if (!panel.contains(event.relatedTarget)) panel.classList.remove('dragging');
  });

  root.addEventListener('drop', (event) => {
    const panel = event.target.closest('#chat-panel');
    if (!panel) return;
    event.preventDefault();
    panel.classList.remove('dragging');
    if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
      stageFile(event.dataTransfer.files[0]);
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
    pendingFile = null;
    render();
  });
})();
