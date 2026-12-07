/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const PROGRESS = { Ideation: 28, 'In Progress': 64, Completed: 100 };
  const boards = document.getElementById('boards');

  function render() {
    const user = SkillSync.getCurrentUser();
    const db = SkillSync.getDB();
    const projects = db.projects.filter((project) => project.ownerId === user.id || (project.team || []).some((member) => member.userId === user.id));
    projects.sort((a, b) => {
      if (a.ownerId === user.id && b.ownerId !== user.id) return -1;
      if (b.ownerId === user.id && a.ownerId !== user.id) return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    const active = projects.filter((project) => project.status !== 'Completed').length;
    const owned = projects.filter((project) => project.ownerId === user.id).length;
    const pending = SkillSync.pendingIncomingCount(user.id);
    document.getElementById('stats').innerHTML = [
      card('users', active, 'Active teams'),
      card('folder-kanban', owned, 'Projects owned'),
      '<a class="stat glass spotlight" href="requests.html"><div class="stat-icon"><i data-lucide="inbox"></i></div><div><div class="stat-num">' + pending + '</div><div class="stat-label">Pending requests</div></div></a>'
    ].join('');

    if (!projects.length) {
      boards.innerHTML = UI.emptyState({
        icon: 'layout-dashboard',
        title: 'Your desk is clear',
        text: 'Join a project or publish one. Teams you belong to will gather here.',
        action: '<span class="row wrap"><a class="btn btn-primary btn-sm" href="create-project.html">Create Project</a><a class="btn btn-ghost btn-sm" href="find-projects.html">Find Projects</a></span>'
      });
      UI.icons();
      return;
    }

    boards.innerHTML = projects.map((project) => {
      const owner = project.ownerId === user.id;
      const mine = (project.team || []).find((member) => member.userId === user.id);
      const progress = PROGRESS[project.status] || 28;
      const barClass = project.status === 'Completed' ? 'done' : project.status === 'In Progress' ? 'amber' : '';
      const roster = (project.team || []).map((member) => {
        const person = SkillSync.userById(member.userId);
        const name = person ? person.name : 'Former student';
        const you = member.userId === user.id ? '<span class="badge badge-indigo">You</span>' : '';
        const edit = owner ? '<button type="button" class="icon-btn" data-edit="' + project.id + '" data-member="' + member.userId + '" aria-label="Edit role for ' + UI.escape(name) + '"><i data-lucide="pencil"></i></button>' : '';
        return '<div class="person"><button type="button" class="row profile-link" style="flex:1" data-view-profile="' + member.userId + '">' + UI.avatar(name, 32) + '<div><strong>' + UI.escape(name) + '</strong><div class="row wrap mt-2"><span class="role-chip">' + UI.escape(member.role) + '</span>' + you + '</div></div></button>' + edit + '</div>';
      }).join('');
      const open = (project.roles || []).filter((role) => role.open).map((role) => {
        return '<div class="person open-slot"><span class="ghost-plus">+</span><div><strong>Open role</strong><div class="mt-2"><span class="role-chip">' + UI.escape(role.name) + '</span></div></div></div>';
      }).join('');
      const tasks = (project.tasks || []).map((task) => {
        return '<div class="task' + (task.done ? ' done' : '') + '"><button type="button" class="check' + (task.done ? ' on' : '') + '" data-task="' + task.id + '" data-project="' + project.id + '" aria-pressed="' + (task.done ? 'true' : 'false') + '" aria-label="Toggle milestone">' + (task.done ? '<i data-lucide="check"></i>' : '') + '</button><span class="task-text">' + UI.escape(task.text) + '</span></div>';
      }).join('') || '<p class="faint tiny">No milestones yet. Add the first one.</p>';
      const switcher = owner
        ? '<div class="switcher mt-3" role="radiogroup" aria-label="Project status">' + ['Ideation', 'In Progress', 'Completed'].map((status) => {
          return '<button type="button" data-set-status="' + status + '" data-project="' + project.id + '" class="' + (project.status === status ? 'on' : '') + '">' + status + '</button>';
        }).join('') + '</div>'
        : '<p class="faint tiny mt-3">Only the project lead updates status. Your role is ' + UI.escape(mine ? mine.role : 'teammate') + '.</p>';
      const delBtn = owner
        ? '<button type="button" class="icon-btn" data-delete-project="' + project.id + '" aria-label="Delete ' + UI.escape(project.title) + '" title="Delete project"><i data-lucide="trash-2"></i></button>'
        : '';
      const kindBadge = project.kind === 'room'
        ? '<span class="badge badge-indigo"><i data-lucide="trophy" style="width:12px;height:12px;margin-right:4px"></i>' + UI.escape(project.eventName || 'Event Room') + '</span>'
        : '<span class="cat-ico"><i data-lucide="' + UI.categoryIcon(project.category) + '"></i>' + UI.escape(project.category) + '</span>';
      const timer = project.kind === 'room' ? UI.formatRoomCountdown(project) : null;
      const timerBadge = timer
        ? '<span class="badge ' + (timer.urgent ? 'badge-rose' : timer.state === 'live' ? 'badge-emerald' : 'badge-amber') + '"><i data-lucide="alarm-clock" style="width:12px;height:12px;margin-right:4px"></i>' + UI.escape(timer.label) + '</span>'
        : '';
      const chatLink = '<a class="btn btn-ghost btn-sm" href="chat.html#' + project.id + '"><i data-lucide="message-square"></i> Chat</a>';
      return [
        '<article class="panel glass spotlight" id="' + project.id + '">',
        '<div class="between start"><div><div class="row wrap">' + UI.projectBadge(project.status) + kindBadge + timerBadge + '</div><h2 class="mt-3">' + UI.escape(project.title) + '</h2><p class="muted mt-2 clamp-2">' + UI.escape(project.description) + '</p></div><div class="row wrap"><span class="mono tiny faint">' + UI.escape(UI.prettyDate(project.deadline)) + '</span>' + chatLink + delBtn + '</div></div>',
        '<div class="mt-4"><div class="between"><span class="faint tiny">Progress</span><span class="mono tiny">' + progress + '%</span></div><div class="bar ' + barClass + ' mt-2"><span data-bar="' + progress + '"></span></div></div>',
        switcher,
        '<div class="split-2 mt-4">',
        '<section><h3>Team roster</h3><div class="person-list mt-3">' + roster + open + '</div></section>',
        '<section><h3>Milestones</h3><div class="mt-2">' + tasks + '</div><div class="task-add mt-3"><input class="control" data-new-task="' + project.id + '" maxlength="120" placeholder="Add a milestone" aria-label="New milestone for ' + UI.escape(project.title) + '" /><button type="button" class="btn btn-ghost" data-add-task="' + project.id + '">Add</button></div></section>',
        '</div></article>'
      ].join('');
    }).join('');
    requestAnimationFrame(() => {
      document.querySelectorAll('[data-bar]').forEach((bar) => {
        bar.style.width = bar.getAttribute('data-bar') + '%';
      });
    });
    UI.icons();
    const hash = (window.location.hash || '').replace('#', '');
    if (hash) {
      const target = document.getElementById(hash);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function card(icon, value, label) {
    return '<article class="stat glass spotlight"><div class="stat-icon"><i data-lucide="' + icon + '"></i></div><div><div class="stat-num">' + value + '</div><div class="stat-label">' + label + '</div></div></article>';
  }

  boards.addEventListener('click', (event) => {
    const user = SkillSync.getCurrentUser();
    const statusBtn = event.target.closest('[data-set-status]');
    const taskBtn = event.target.closest('[data-task]');
    const addBtn = event.target.closest('[data-add-task]');
    const editBtn = event.target.closest('[data-edit]');
    const deleteBtn = event.target.closest('[data-delete-project]');
    if (statusBtn) {
      const result = SkillSync.setProjectStatus(statusBtn.getAttribute('data-project'), statusBtn.getAttribute('data-set-status'), user.id);
      if (!result.ok) UI.toast(result.message, 'error');
      render();
    }
    if (taskBtn) {
      const result = SkillSync.toggleTask(taskBtn.getAttribute('data-project'), taskBtn.getAttribute('data-task'), user.id);
      if (!result.ok) UI.toast(result.message, 'error');
      render();
    }
    if (addBtn) addTask(addBtn.getAttribute('data-add-task'));
    if (editBtn) openRole(editBtn.getAttribute('data-project'), editBtn.getAttribute('data-member'));
    if (deleteBtn) {
      const projectId = deleteBtn.getAttribute('data-delete-project');
      UI.confirmModal({
        title: 'Delete this project?',
        text: 'This permanently removes the project and its requests for everyone.',
        confirmText: 'Delete Project',
        danger: true,
        onConfirm() {
          const result = SkillSync.deleteProject(projectId, user.id);
          UI.closeModal();
          UI.toast(result.message, result.ok ? 'info' : 'error');
          UI.syncChrome();
          render();
        }
      });
    }
  });

  boards.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    const input = event.target.closest('[data-new-task]');
    if (!input) return;
    event.preventDefault();
    addTask(input.getAttribute('data-new-task'));
  });

  function addTask(projectId) {
    const input = boards.querySelector('[data-new-task="' + projectId + '"]');
    const result = SkillSync.addTask(projectId, input ? input.value : '', SkillSync.getCurrentUser().id);
    if (!result.ok) {
      UI.toast(result.message, 'error');
      return;
    }
    render();
  }

  function openRole(projectId, memberId) {
    const project = SkillSync.getDB().projects.find((item) => item.id === projectId);
    const member = project && project.team.find((item) => item.userId === memberId);
    const person = SkillSync.userById(memberId);
    if (!project || !member) return;
    UI.openModal({
      title: 'Assign role',
      html: [
        '<p class="modal-copy">Update the role badge for ' + UI.escape(person ? person.name : 'this teammate') + ' on ' + UI.escape(project.title) + '. If the name matches an open role, that slot closes.</p>',
        '<label class="field mt-3"><span class="label">Role</span><input class="control" id="role-name" maxlength="32" value="' + UI.escape(member.role) + '" /></label>',
        '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-close="true">Cancel</button><button type="button" class="btn btn-primary" id="save-role">Save role</button></div>'
      ].join(''),
      onMount(root) {
        root.querySelector('#save-role').addEventListener('click', () => {
          const result = SkillSync.setMemberRole(projectId, memberId, root.querySelector('#role-name').value, SkillSync.getCurrentUser().id);
          if (!result.ok) {
            UI.toast(result.message, 'error');
            return;
          }
          UI.closeModal();
          UI.toast('Role updated.', 'success');
          render();
        });
      }
    });
  }

  render();

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    render();
    UI.syncChrome();
  });
})();
