/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  let tab = 'in';
  const list = document.getElementById('list');

  function setTab(next) {
    tab = next;
    document.querySelectorAll('#tabs .tab').forEach((button) => {
      const on = button.getAttribute('data-tab') === tab;
      button.classList.toggle('active', on);
      button.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    render();
  }

  function render() {
    const user = SkillSync.getCurrentUser();
    const db = SkillSync.getDB();
    const incoming = db.requests.filter((item) => item.toUserId === user.id);
    const outgoing = db.requests.filter((item) => item.fromUserId === user.id);
    const incomingPending = incoming.filter((item) => item.status === 'pending').length;
    const pill = document.getElementById('in-count');
    pill.textContent = String(incomingPending);
    pill.hidden = incomingPending === 0;
    const source = (tab === 'in' ? incoming : outgoing).slice().sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (b.status === 'pending' && a.status !== 'pending') return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    if (!source.length) {
      list.innerHTML = UI.emptyState(tab === 'in'
        ? { icon: 'inbox', title: 'No incoming requests', text: 'When someone wants to join your project, or invites you, they land here.', action: '<a class="btn btn-ghost btn-sm" href="find-projects.html">Browse projects</a>' }
        : { icon: 'send', title: 'No outgoing requests', text: 'Ask to join a project, or invite a student into one you lead.', action: '<a class="btn btn-ghost btn-sm" href="find-teammates.html">Find teammates</a>' });
      UI.icons();
      return;
    }
    list.innerHTML = source.map((request) => {
      const project = db.projects.find((item) => item.id === request.projectId);
      const from = SkillSync.userById(request.fromUserId);
      const to = SkillSync.userById(request.toUserId);
      const person = request.type === 'join' ? from : (tab === 'in' ? from : to);
      const personName = person ? person.name : 'Former student';
      const projectTitle = project ? project.title : 'a removed project';
      const skills = person ? person.skills : [];
      const match = project && person ? SkillSync.calculateSkillMatch(person.skills, project.skills) : 0;
      let sentence = '';
      if (tab === 'in' && request.type === 'join') sentence = personName + ' wants to join ' + projectTitle;
      else if (tab === 'in') sentence = personName + ' invited you to ' + projectTitle;
      else if (request.type === 'join') sentence = 'You asked to join ' + projectTitle;
      else sentence = 'You invited ' + personName + ' to ' + projectTitle;
      const actions = tab === 'in' && request.status === 'pending'
        ? '<div class="row wrap request-actions"><button type="button" class="btn btn-success btn-sm" data-accept="' + request.id + '">Accept</button><button type="button" class="btn btn-danger btn-sm" data-reject="' + request.id + '">Reject</button></div>'
        : tab === 'out' && request.status === 'pending'
          ? '<button type="button" class="btn btn-ghost btn-sm" data-withdraw="' + request.id + '">Withdraw</button>'
          : '';
      return [
        '<article class="glass request-card spotlight">',
        '<div class="between start">',
        '<div class="row start">' + (person ? '<button type="button" class="profile-link" data-view-profile="' + person.id + '">' + UI.avatar(personName, 44) + '</button>' : UI.avatar(personName, 44)) + '<div><h2>' + UI.escape(sentence) + '</h2><div class="row wrap mt-2"><span class="role-chip">' + UI.escape(request.role) + '</span>' + UI.requestBadge(request.status) + '<span class="faint tiny">' + UI.escape(UI.timeAgo(request.createdAt)) + '</span></div></div></div>',
        UI.matchRing(match).replace('match-ring', 'match-ring sm'),
        '</div>',
        '<p class="pitch">' + UI.escape(request.pitch) + '</p>',
        '<div class="between wrap"><div class="tags">' + UI.skillTags(skills, project ? project.skills : []) + '</div>' + actions + '</div>',
        '</article>'
      ].join('');
    }).join('');
    UI.icons();
  }

  document.getElementById('tabs').addEventListener('click', (event) => {
    const button = event.target.closest('[data-tab]');
    if (!button) return;
    setTab(button.getAttribute('data-tab'));
  });

  list.addEventListener('click', (event) => {
    const accept = event.target.closest('[data-accept]');
    const reject = event.target.closest('[data-reject]');
    const withdraw = event.target.closest('[data-withdraw]');
    if (accept) {
      const result = SkillSync.respondRequest(accept.getAttribute('data-accept'), 'accepted');
      UI.toast(result.message, result.ok ? 'success' : 'error');
      if (result.ok) UI.syncChrome();
      render();
    }
    if (reject) {
      const id = reject.getAttribute('data-reject');
      UI.confirmModal({
        title: 'Reject this request?',
        text: 'The sender will see it as rejected. You can still collaborate later with a new request.',
        confirmText: 'Reject request',
        danger: true,
        onConfirm() {
          const result = SkillSync.respondRequest(id, 'rejected');
          UI.closeModal();
          UI.toast(result.message, result.ok ? 'info' : 'error');
          if (result.ok) UI.syncChrome();
          render();
        }
      });
    }
    if (withdraw) {
      const id = withdraw.getAttribute('data-withdraw');
      UI.confirmModal({
        title: 'Withdraw this request?',
        text: 'It disappears from both inboxes. You can send a new one afterward.',
        confirmText: 'Withdraw',
        danger: true,
        onConfirm() {
          const result = SkillSync.removeRequest(id);
          UI.closeModal();
          UI.toast(result.message, result.ok ? 'info' : 'error');
          UI.syncChrome();
          render();
        }
      });
    }
  });

  render();

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    render();
    UI.syncChrome();
  });

  window.addEventListener('skillsync:sync', render);
})();
