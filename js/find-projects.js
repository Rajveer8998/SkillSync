/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const selected = new Set();
  const grid = document.getElementById('grid');
  const count = document.getElementById('count');
  const queryInput = document.getElementById('q');
  const statusInput = document.getElementById('status');

  function stats() {
    const live = SkillSync.feedStats(SkillSync.getCurrentUser());
    document.getElementById('stats').innerHTML = [
      stat('folder-kanban', live.openProjects, 'Open projects'),
      stat('users', live.recruiting, 'Recruiting roles'),
      stat('sparkles', live.avg + '%', 'Your avg match', true)
    ].join('');
    const user = SkillSync.getCurrentUser();
    document.getElementById('banner').innerHTML = user.skills.length
      ? ''
      : '<div class="banner"><span>Add your skills to turn on live match percentages.</span><a href="skills.html">Set up profile</a></div>';
  }

  function stat(icon, value, label, gradient) {
    return '<article class="stat glass spotlight"><div class="stat-icon"><i data-lucide="' + icon + '"></i></div><div><div class="stat-num' + (gradient ? ' grad-text' : '') + '">' + UI.escape(value) + '</div><div class="stat-label">' + label + '</div></div></article>';
  }

  function chips() {
    const skills = [];
    const seen = new Set();
    SkillSync.getDB().projects.filter((project) => project.kind !== 'room').forEach((project) => {
      (project.skills || []).forEach((skill) => {
        const key = skill.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        skills.push(skill);
      });
    });
    document.getElementById('chips').innerHTML = skills.map((skill) => {
      const on = selected.has(skill) ? ' on' : '';
      return '<button type="button" class="chip' + on + '" data-skill="' + UI.escape(skill) + '">' + UI.escape(skill) + '</button>';
    }).join('');
  }

  function pendingFor(project, requests) {
    return requests.find((item) => item.status === 'pending' && item.projectId === project.id && (
      (item.type === 'join' && item.fromUserId === me.id) ||
      (item.type === 'invite' && item.toUserId === me.id)
    ));
  }

  function actionFor(project, requests) {
    const user = SkillSync.getCurrentUser();
    if (project.ownerId === user.id) return '<a class="btn btn-ghost btn-sm" href="dashboard.html#' + project.id + '">View team</a>';
    if ((project.team || []).some((member) => member.userId === user.id)) {
      return '<a class="btn btn-ghost btn-sm" href="dashboard.html#' + project.id + '">Open team</a>';
    }
    const pending = pendingFor(project, requests);
    if (pending) {
      const label = pending.type === 'invite' ? 'Invite waiting' : 'Request pending';
      return '<a class="btn btn-ghost btn-sm" href="requests.html">' + label + '</a>';
    }
    if (project.status === 'Completed') return '<button type="button" class="btn btn-ghost btn-sm" disabled>Closed</button>';
    if (!(project.roles || []).some((role) => role.open)) return '<button type="button" class="btn btn-ghost btn-sm" disabled>Team full</button>';
    return '<button type="button" class="btn btn-primary btn-sm" data-join="' + project.id + '">Request to Join</button>';
  }

  function render() {
    const user = SkillSync.getCurrentUser();
    const db = SkillSync.getDB();
    const query = queryInput.value.trim().toLowerCase();
    const status = statusInput.value;
    const chosen = Array.from(selected).map((skill) => skill.toLowerCase());
    const list = db.projects.filter((project) => project.kind !== 'room').map((project) => {
      return { project, match: SkillSync.calculateSkillMatch(user.skills, project.skills) };
    }).filter((item) => {
      const project = item.project;
      if (status !== 'all' && project.status !== status) return false;
      if (chosen.length) {
        const have = (project.skills || []).map((skill) => skill.toLowerCase());
        if (!chosen.some((skill) => have.indexOf(skill) >= 0)) return false;
      }
      if (!query) return true;
      const owner = SkillSync.userById(project.ownerId);
      const hay = [project.title, project.description, project.category, project.status, owner ? owner.name : '', ...(project.skills || []), ...(project.roles || []).map((role) => role.name)].join(' ').toLowerCase();
      return hay.indexOf(query) >= 0;
    }).sort((a, b) => b.match - a.match || new Date(b.project.createdAt) - new Date(a.project.createdAt));

    count.textContent = list.length + (list.length === 1 ? ' project' : ' projects') + ' · sorted by your skill match';
    if (!list.length) {
      grid.innerHTML = UI.emptyState({
        icon: 'search-x',
        title: 'No projects match',
        text: 'Try another skill chip or clear the search.',
        action: '<button type="button" class="btn btn-ghost btn-sm" id="clear-filters">Clear filters</button>'
      });
      const clear = document.getElementById('clear-filters');
      if (clear) clear.addEventListener('click', () => {
        selected.clear();
        queryInput.value = '';
        statusInput.value = 'all';
        chips();
        render();
      });
      UI.icons();
      return;
    }

    grid.innerHTML = list.map((item, index) => {
      const project = item.project;
      const owner = SkillSync.userById(project.ownerId);
      const ownerName = owner ? owner.name : 'Former student';
      const open = (project.roles || []).filter((role) => role.open);
      const pending = pendingFor(project, db.requests);
      const note = pending && pending.type === 'invite'
        ? '<p class="hint mt-2">' + UI.escape((SkillSync.userById(pending.fromUserId) || {}).name || 'A teammate') + ' invited you · ' + UI.escape(pending.role) + '</p>'
        : '';
      return [
        '<article class="card project-card spotlight' + (index === 0 ? ' featured' : '') + '">',
        '<div class="between start">',
        '<div><div class="row wrap">' + UI.projectBadge(project.status) + '<span class="cat-ico"><i data-lucide="' + UI.categoryIcon(project.category) + '"></i>' + UI.escape(project.category) + '</span></div>',
        '<h2 class="mt-3">' + UI.escape(project.title) + '</h2></div>',
        UI.matchRing(item.match),
        '</div>',
        '<p class="muted clamp-2 mt-3">' + UI.escape(project.description) + '</p>',
        '<div class="tags mt-3">' + UI.skillTags(project.skills, user.skills) + '</div>',
        '<p class="faint tiny mt-2">' + UI.escape(UI.coveredText(user.skills, project.skills)) + '</p>',
        '<div class="tags mt-3">' + (open.length ? open.map((role) => '<span class="role-chip">' + UI.escape(role.name) + '</span>').join('') : '<span class="faint tiny">No open roles</span>') + '</div>',
        note,
        '<div class="card-foot">',
        '<button type="button" class="row profile-link" data-view-profile="' + project.ownerId + '">' + UI.avatar(ownerName, 28) + '<div><div class="owner-name">' + UI.escape(ownerName) + '</div><div class="faint tiny row"><i data-lucide="calendar"></i>' + UI.escape(UI.prettyDate(project.deadline)) + '</div></div></button>',
        actionFor(project, db.requests),
        '</div>',
        '</article>'
      ].join('');
    }).join('');
    UI.icons();
  }

  document.getElementById('chips').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-skill]');
    if (!chip) return;
    const skill = chip.getAttribute('data-skill');
    if (selected.has(skill)) selected.delete(skill);
    else selected.add(skill);
    chip.classList.toggle('on');
    render();
  });
  queryInput.addEventListener('input', render);
  statusInput.addEventListener('change', render);
  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-join]');
    if (!button) return;
    openJoin(button.getAttribute('data-join'));
  });

  function openJoin(projectId) {
    const project = SkillSync.getDB().projects.find((item) => item.id === projectId);
    if (!project) return;
    const roles = (project.roles || []).filter((role) => role.open);
    UI.openModal({
      title: 'Request to join ' + project.title,
      html: [
        '<p class="modal-copy">Choose an open role and tell ' + UI.escape((SkillSync.userById(project.ownerId) || {}).name || 'the lead') + ' why you fit.</p>',
        '<label class="field mt-3"><span class="label">Open role</span><select class="control" id="role-select">' + roles.map((role) => '<option>' + UI.escape(role.name) + '</option>').join('') + '</select></label>',
        '<label class="field mt-3"><span class="label">Short pitch</span><textarea class="control" id="pitch" maxlength="280" placeholder="I can own the API and the college-email check."></textarea><span class="counter"><span id="pitch-count">0</span>/280</span></label>',
        '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-close="true">Cancel</button><button type="button" class="btn btn-primary" id="send-request">Send request</button></div>'
      ].join(''),
      onMount(root) {
        const pitch = root.querySelector('#pitch');
        const counter = root.querySelector('#pitch-count');
        pitch.addEventListener('input', () => { counter.textContent = String(pitch.value.length); });
        root.querySelector('#send-request').addEventListener('click', async () => {
          const result = SkillSync.createRequest({
            type: 'join',
            projectId: project.id,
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
          UI.toast('Request sent to ' + ((SkillSync.userById(project.ownerId) || {}).name || 'the project lead') + '.', 'success');
          UI.syncChrome();
          render();
        });
      }
    });
  }

  stats();
  chips();
  render();

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    stats();
    chips();
    render();
    UI.syncChrome();
  });
})();
