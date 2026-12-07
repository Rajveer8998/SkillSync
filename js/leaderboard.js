/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const listEl = document.getElementById('list');
  const queryInput = document.getElementById('q');
  const collegeFilter = document.getElementById('college-filter');

  function populateColleges() {
    const current = SkillSync.getCurrentUser();
    const prev = collegeFilter.value;
    const colleges = [];
    const seen = new Set();
    SkillSync.getDB().users.forEach((u) => {
      const c = String(u.college || '').trim();
      if (c && !seen.has(c.toLowerCase())) {
        seen.add(c.toLowerCase());
        colleges.push(c);
      }
    });
    colleges.sort((a, b) => a.localeCompare(b));
    collegeFilter.innerHTML = [
      '<option value="all">All Colleges (Inter-College)</option>',
      current.college ? '<option value="mine">My College (' + UI.escape(current.college) + ')</option>' : '',
      ...colleges.map((c) => '<option value="' + UI.escape(c) + '">' + UI.escape(c) + '</option>')
    ].join('');
    if (Array.from(collegeFilter.options).some((o) => o.value === prev)) collegeFilter.value = prev;
  }

  function renderStats(rows) {
    const current = SkillSync.getCurrentUser();
    const myRankIdx = rows.findIndex((r) => r.user.id === current.id);
    const myEntry = myRankIdx >= 0 ? rows[myRankIdx] : null;
    const top = rows[0];
    document.getElementById('stats').innerHTML = [
      stat('award', myRankIdx >= 0 ? '#' + (myRankIdx + 1) : '—', 'Your rank'),
      stat('zap', myEntry ? myEntry.score : 0, 'Your builder score', true),
      stat('trophy', top ? top.user.name.split(' ')[0] + ' (' + top.score + ')' : '—', 'Current #1 leader')
    ].join('');
  }

  function stat(icon, value, label, gradient) {
    return '<article class="stat glass spotlight"><div class="stat-icon"><i data-lucide="' + icon + '"></i></div><div><div class="stat-num' + (gradient ? ' grad-text' : '') + '">' + UI.escape(value) + '</div><div class="stat-label">' + label + '</div></div></article>';
  }

  function render() {
    const current = SkillSync.getCurrentUser();
    const allRanked = SkillSync.getLeaderboard();
    renderStats(allRanked);

    const q = queryInput.value.trim().toLowerCase();
    const collegeChoice = collegeFilter.value;

    const filtered = allRanked.map((entry, idx) => ({ ...entry, rank: idx + 1 })).filter(({ user }) => {
      const userCollege = String(user.college || '').trim();
      if (collegeChoice === 'mine') {
        if (!current.college || userCollege.toLowerCase() !== current.college.trim().toLowerCase()) return false;
      } else if (collegeChoice !== 'all') {
        if (userCollege.toLowerCase() !== collegeChoice.toLowerCase()) return false;
      }
      if (!q) return true;
      const hay = [user.name, user.college || '', user.branch || '', ...(user.skills || [])].join(' ').toLowerCase();
      return hay.includes(q);
    });

    document.getElementById('count').textContent = filtered.length + (filtered.length === 1 ? ' builder' : ' builders') + ' ranked by shipped work & community trust';

    if (!filtered.length) {
      listEl.innerHTML = UI.emptyState({ icon: 'award', title: 'No builders match', text: 'Try clearing your college filter or search.' });
      UI.icons();
      return;
    }

    listEl.innerHTML = filtered.map((row) => {
      const { user, completedProjects, activeProjects, completedTasks, likes, score, rank } = row;
      const rankClass = rank <= 3 ? ' lb-rank-' + rank : '';
      const youBadge = user.id === current.id ? '<span class="badge badge-indigo">You</span>' : '';
      const collegeText = user.college ? user.college : 'College not set';
      return [
        '<article class="panel glass spotlight lb-row">',
        '<div class="lb-left">',
        '<div class="lb-rank' + rankClass + '">#' + rank + '</div>',
        '<button type="button" class="row profile-link" data-view-profile="' + user.id + '">',
        UI.avatar(user.name, 46),
        '<div><div class="row wrap"><strong>' + UI.escape(user.name) + '</strong>' + youBadge + UI.mutualBadge(user.id) + UI.statusBadge(user.status) + '</div>',
        '<div class="faint tiny mt-2">' + UI.escape(collegeText) + ' · ' + completedProjects + ' shipped · ' + activeProjects + ' active · ' + completedTasks + ' milestones · ' + likes + ' likes</div>',
        '</div></button></div>',
        '<div class="lb-right">',
        UI.likeButton(user.id),
        UI.followButton(user.id),
        '<div class="lb-score"><strong>' + score + '</strong><span class="faint tiny">pts</span></div>',
        '</div>',
        '</article>'
      ].join('');
    }).join('');
    UI.icons();
  }

  queryInput.addEventListener('input', render);
  collegeFilter.addEventListener('change', render);
  window.addEventListener('skillsync:sync', render);

  populateColleges();
  render();

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    populateColleges();
    render();
    UI.syncChrome();
  });
})();
