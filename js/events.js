/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const eventsOn = new Set();
  const skillsOn = new Set();
  const grid = document.getElementById('grid');
  const count = document.getElementById('count');
  const queryInput = document.getElementById('q');

  function roomsList() {
    return SkillSync.getDB().projects.filter((project) => project.kind === 'room');
  }

  function paintChips() {
    const rooms = roomsList();
    const events = [];
    const seenEvents = new Set();
    const skills = [];
    const seenSkills = new Set();

    rooms.forEach((room) => {
      if (room.eventName) {
        const key = room.eventName.toLowerCase();
        if (!seenEvents.has(key)) {
          seenEvents.add(key);
          events.push(room.eventName);
        }
      }
      (room.skills || []).forEach((skill) => {
        const key = skill.toLowerCase();
        if (!seenSkills.has(key)) {
          seenSkills.add(key);
          skills.push(skill);
        }
      });
    });

    document.getElementById('event-chips').innerHTML = events.length
      ? events.map((ev) => '<button type="button" class="chip' + (eventsOn.has(ev) ? ' on' : '') + '" data-event="' + UI.escape(ev) + '">' + UI.escape(ev) + '</button>').join('')
      : '<span class="faint tiny">No events created yet — open the first room!</span>';

    document.getElementById('skill-chips').innerHTML = skills.length
      ? skills.map((sk) => '<button type="button" class="chip' + (skillsOn.has(sk) ? ' on' : '') + '" data-skill="' + UI.escape(sk) + '">' + UI.escape(sk) + '</button>').join('')
      : '';
  }

  function pendingFor(room, requests) {
    return requests.find((item) => item.status === 'pending' && item.projectId === room.id && (
      (item.type === 'join' && item.fromUserId === me.id) ||
      (item.type === 'invite' && item.toUserId === me.id)
    ));
  }

  function actionFor(room, requests) {
    const user = SkillSync.getCurrentUser();
    if (room.ownerId === user.id) return '<a class="btn btn-ghost btn-sm" href="chat.html#' + room.id + '">Open Chat</a>';
    if ((room.team || []).some((m) => m.userId === user.id)) return '<a class="btn btn-ghost btn-sm" href="chat.html#' + room.id + '">Open Chat</a>';
    const pending = pendingFor(room, requests);
    if (pending) {
      return '<a class="btn btn-ghost btn-sm" href="requests.html">' + (pending.type === 'invite' ? 'Invite waiting' : 'Request pending') + '</a>';
    }
    if (room.status === 'Completed') return '<button type="button" class="btn btn-ghost btn-sm" disabled>Closed</button>';
    if (!(room.roles || []).some((r) => r.open)) return '<button type="button" class="btn btn-ghost btn-sm" disabled>Room full</button>';
    return '<button type="button" class="btn btn-primary btn-sm" data-join="' + room.id + '">Request to Join Room</button>';
  }

  function render() {
    const user = SkillSync.getCurrentUser();
    const db = SkillSync.getDB();
    const query = queryInput.value.trim().toLowerCase();
    const evNeed = Array.from(eventsOn).map((v) => v.toLowerCase());
    const skNeed = Array.from(skillsOn).map((v) => v.toLowerCase());

    const list = roomsList().map((room) => ({
      room,
      match: SkillSync.calculateSkillMatch(user.skills, room.skills)
    })).filter(({ room }) => {
      if (evNeed.length && !evNeed.includes(String(room.eventName || '').toLowerCase())) return false;
      if (skNeed.length) {
        const have = (room.skills || []).map((s) => s.toLowerCase());
        if (!skNeed.some((s) => have.includes(s))) return false;
      }
      if (!query) return true;
      const owner = SkillSync.userById(room.ownerId);
      const hay = [
        room.eventName,
        room.title,
        room.description,
        owner ? owner.name : '',
        owner ? (owner.college || '') : '',
        ...(owner ? owner.skills || [] : []),
        ...(room.skills || []),
        ...(room.roles || []).map((r) => r.name)
      ].join(' ').toLowerCase();
      return hay.includes(query);
    }).sort((a, b) => b.match - a.match || new Date(b.room.createdAt) - new Date(a.room.createdAt));

    count.textContent = list.length + (list.length === 1 ? ' event room' : ' event rooms') + ' · sorted by your skill match';
    if (!list.length) {
      grid.innerHTML = UI.emptyState({
        icon: 'trophy',
        title: 'No hackathon rooms yet',
        text: 'Create an event room so students with the missing skills can request to join your squad.',
        action: '<button type="button" class="btn btn-primary btn-sm" id="empty-create-room">Create Event Room</button>'
      });
      UI.icons();
      return;
    }

    grid.innerHTML = list.map(({ room, match }) => {
      const owner = SkillSync.userById(room.ownerId);
      const ownerName = owner ? owner.name : 'Student';
      const ownerSkills = owner && owner.skills && owner.skills.length
        ? UI.skillTags(owner.skills, owner.skills)
        : '<span class="faint tiny">No skills listed</span>';
      const openRoles = (room.roles || []).filter((r) => r.open);
      const rolesHtml = openRoles.map((r) => '<span class="role-chip">' + UI.escape(r.name) + '</span>').join('') || '<span class="faint tiny">All roles filled</span>';
      const timer = UI.formatRoomCountdown(room);
      const timerBadge = timer
        ? '<span class="badge ' + (timer.urgent ? 'badge-rose' : timer.state === 'live' ? 'badge-emerald' : 'badge-amber') + '"><i data-lucide="alarm-clock" style="width:12px;height:12px;margin-right:4px"></i>' + UI.escape(timer.label) + '</span>'
        : '';
      return [
        '<article class="card spotlight">',
        '<div class="between start"><div class="row wrap"><span class="badge badge-indigo"><i data-lucide="trophy" style="width:12px;height:12px;margin-right:4px"></i>' + UI.escape(room.eventName || 'Hackathon') + '</span>' + UI.projectBadge(room.status) + timerBadge + '</div>' + UI.matchRing(match) + '</div>',
        '<div><h2>' + UI.escape(room.title) + '</h2><p class="muted clamp-3 mt-2">' + UI.escape(room.description) + '</p></div>',
        '<div class="mt-2"><span class="faint tiny">Lead (' + UI.escape(ownerName) + ') brings:</span><div class="tags mt-2">' + ownerSkills + '</div></div>',
        '<div class="mt-2"><span class="faint tiny">Required skills:</span><div class="tags mt-2">' + UI.skillTags(room.skills, user.skills) + '</div></div>',
        '<div class="tags">' + rolesHtml + '</div>',
        '<div class="card-foot"><button type="button" class="row profile-link" data-view-profile="' + room.ownerId + '">' + UI.avatar(ownerName, 30) + '<div class="tiny"><strong>' + UI.escape(ownerName) + '</strong><div class="faint">' + UI.escape(owner && owner.college ? owner.college + ' · ' : '') + (room.team || []).length + ' in squad</div></div></button>' + actionFor(room, db.requests) + '</div>',
        '</article>'
      ].join('');
    }).join('');
    UI.icons();
  }

  function toLocalInput(date) {
    const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return d.toISOString().slice(0, 16);
  }

  function openCreateRoom() {
    const user = SkillSync.getCurrentUser();
    const now = new Date();
    const later = new Date(now.getTime() + 24 * 3600000);
    const mySkillsHtml = (user.skills && user.skills.length)
      ? UI.skillTags(user.skills, user.skills)
      : '<span class="faint tiny">No skills on your profile yet — <a href="skills.html" class="linkish">add them</a>.</span>';

    UI.openModal({
      title: 'Create Event / Hackathon Room',
      html: [
        '<label class="field"><span class="label">Event / Hackathon Name</span><input class="control" id="rm-event" list="event-list" maxlength="80" placeholder="e.g. Smart India Hackathon 2026" /><datalist id="event-list"><option value="Smart India Hackathon 2026"></option><option value="Campus Hack Night"></option><option value="AI Builders Sprint"></option><option value="ETHIndia / Web3 Jam"></option></datalist></label>',
        '<label class="field mt-3"><span class="label">Room / Team Name</span><input class="control" id="rm-title" maxlength="80" placeholder="e.g. FinTech Health Squad" /></label>',
        '<div class="field mt-3"><span class="label">Your Skills (automatically listed)</span><div class="tags">' + mySkillsHtml + '</div></div>',
        '<div class="field mt-3"><span class="label">Required Skills Needed</span><div id="rm-skills"></div></div>',
        '<div class="field mt-3"><span class="label">Open Roles</span><div id="rm-roles"></div></div>',
        '<label class="field mt-3"><span class="label">Idea / What you are building</span><textarea class="control" id="rm-desc" maxlength="400" placeholder="Short pitch so skilled teammates want to join your room..."></textarea></label>',
        '<div class="two-col mt-3">',
        '<label class="field"><span class="label">Start Date &amp; Time</span><input class="control" id="rm-start" type="datetime-local" value="' + toLocalInput(now) + '" /></label>',
        '<label class="field"><span class="label">End Date &amp; Time</span><input class="control" id="rm-end" type="datetime-local" value="' + toLocalInput(later) + '" /></label>',
        '</div>',
        '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-close="true">Cancel</button><button type="button" class="btn btn-primary" id="save-room">Publish Room</button></div>'
      ].join(''),
      onMount(root) {
        const skillEd = UI.tagEditor(root.querySelector('#rm-skills'), {
          initial: ['Node.js', 'SQL'],
          placeholder: 'Add needed skill',
          suggestions: ['React', 'Node.js', 'Python', 'SQL', 'AI/ML', 'UI/UX', 'Flutter', 'Docker']
        });
        const roleEd = UI.tagEditor(root.querySelector('#rm-roles'), {
          initial: ['Backend Dev'],
          placeholder: 'Add open role',
          suggestions: ['Frontend Dev', 'Backend Dev', 'UI Designer', 'ML Engineer', 'Mobile Dev']
        });

        root.querySelector('#save-room').addEventListener('click', async () => {
          const current = SkillSync.getCurrentUser();
          const startVal = root.querySelector('#rm-start').value;
          const endVal = root.querySelector('#rm-end').value;
          const result = SkillSync.createProject({
            kind: 'room',
            eventName: root.querySelector('#rm-event').value,
            title: root.querySelector('#rm-title').value,
            description: root.querySelector('#rm-desc').value,
            skills: skillEd.get(),
            roles: roleEd.get(),
            startsAt: startVal ? new Date(startVal).toISOString() : '',
            endsAt: endVal ? new Date(endVal).toISOString() : '',
            deadline: endVal ? endVal.slice(0, 10) : ''
          }, current.id);

          if (!result.ok) {
            UI.toast(result.message, 'error');
            return;
          }
          const cloud = await SkillSync.pushProject(result.project);
          if (!cloud.ok) {
            UI.toast('Room saved locally, but Supabase sync failed: ' + cloud.message, 'error');
            return;
          }
          UI.closeModal();
          UI.toast('Event room published! Live timer & alerts are now active.', 'success');
          UI.syncChrome();
          paintChips();
          render();
        });
      }
    });
  }

  function openJoin(roomId) {
    const room = roomsList().find((item) => item.id === roomId);
    if (!room) return;
    const open = (room.roles || []).filter((role) => role.open);
    UI.openModal({
      title: 'Join ' + room.title,
      html: [
        '<p class="modal-copy">Event: <strong>' + UI.escape(room.eventName) + '</strong>. Pick an open role and tell the lead why you fit.</p>',
        '<label class="field mt-3"><span class="label">Open role</span><select class="control" id="role-select">' + open.map((r) => '<option>' + UI.escape(r.name) + '</option>').join('') + '</select></label>',
        '<label class="field mt-3"><span class="label">Your pitch</span><textarea class="control" id="pitch" maxlength="280" placeholder="I build Node.js + Postgres APIs and I am free for this hackathon."></textarea><span class="counter"><span id="pitch-count">0</span>/280</span></label>',
        '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-close="true">Cancel</button><button type="button" class="btn btn-primary" id="send-request">Send Request</button></div>'
      ].join(''),
      onMount(root) {
        const pitch = root.querySelector('#pitch');
        pitch.addEventListener('input', () => { root.querySelector('#pitch-count').textContent = String(pitch.value.length); });
        root.querySelector('#send-request').addEventListener('click', async () => {
          const result = SkillSync.createRequest({
            type: 'join',
            projectId: room.id,
            role: root.querySelector('#role-select').value,
            pitch: pitch.value
          });
          if (!result.ok) {
            UI.toast(result.message, 'error');
            return;
          }
          const cloud = await SkillSync.pushRequest(result.request);
          if (!cloud.ok) {
            UI.toast('Saved locally, but Supabase sync failed: ' + cloud.message, 'error');
            return;
          }
          UI.closeModal();
          UI.toast('Room join request sent!', 'success');
          UI.syncChrome();
          render();
        });
      }
    });
  }

  document.getElementById('create-room-btn').addEventListener('click', openCreateRoom);
  document.getElementById('event-chips').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-event]');
    if (!chip) return;
    const val = chip.getAttribute('data-event');
    if (eventsOn.has(val)) eventsOn.delete(val);
    else eventsOn.add(val);
    chip.classList.toggle('on');
    render();
  });
  document.getElementById('skill-chips').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-skill]');
    if (!chip) return;
    const val = chip.getAttribute('data-skill');
    if (skillsOn.has(val)) skillsOn.delete(val);
    else skillsOn.add(val);
    chip.classList.toggle('on');
    render();
  });
  queryInput.addEventListener('input', render);
  grid.addEventListener('click', (event) => {
    if (event.target.id === 'empty-create-room') {
      openCreateRoom();
      return;
    }
    const joinBtn = event.target.closest('[data-join]');
    if (joinBtn) openJoin(joinBtn.getAttribute('data-join'));
  });

  paintChips();
  render();

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    paintChips();
    render();
    UI.syncChrome();
  });
})();
