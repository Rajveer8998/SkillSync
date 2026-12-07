/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const viewSection = document.getElementById('profile-view');
  const editSection = document.getElementById('profile-edit');
  const nameInput = document.getElementById('name');
  const branchInput = document.getElementById('branch');
  const yearInput = document.getElementById('year');
  const collegeInput = document.getElementById('college');
  const statusInput = document.getElementById('status');
  const bioInput = document.getElementById('bio');
  const githubInput = document.getElementById('github');
  const linkedinInput = document.getElementById('linkedin');
  const preview = document.getElementById('preview');

  let activeTab = 'overview';

  function syncFormFromUser() {
    const u = SkillSync.getCurrentUser() || me;
    nameInput.value = u.name || '';
    branchInput.value = u.branch || '';
    yearInput.value = u.year || '';
    collegeInput.value = u.college || '';
    statusInput.value = u.status || 'Available for Hackathons';
    bioInput.value = u.bio || '';
    githubInput.value = u.github || '';
    linkedinInput.value = u.linkedin || '';
    if (typeof skillEditor !== 'undefined' && skillEditor) skillEditor.set(u.skills || []);
    if (typeof interestEditor !== 'undefined' && interestEditor) interestEditor.set(u.interests || []);
  }
  const skillEditor = UI.tagEditor(document.getElementById('skills-editor'), {
    initial: me.skills,
    placeholder: 'Add a skill',
    suggestions: ['React', 'Python', 'AI/ML', 'UI/UX', 'Node.js', 'Flutter', 'SQL', 'TypeScript', 'Figma', 'Docker', 'Firebase'],
    onChange: renderPreview
  });
  const interestEditor = UI.tagEditor(document.getElementById('interests-editor'), {
    initial: me.interests,
    placeholder: 'Add an interest',
    suggestions: ['Hackathons', 'Open Source', 'AI Research', 'Startups', 'Mobile', 'Design Systems', 'IoT', 'Product Design'],
    onChange: renderPreview
  });
  syncFormFromUser();

  function draft() {
    const u = SkillSync.getCurrentUser() || me;
    return {
      name: nameInput.value.trim() || 'Your name',
      email: u.email,
      branch: branchInput.value.trim(),
      year: yearInput.value,
      college: collegeInput.value.trim(),
      status: statusInput.value,
      bio: bioInput.value.trim(),
      github: githubInput.value.trim(),
      linkedin: linkedinInput.value.trim(),
      skills: skillEditor.get(),
      interests: interestEditor.get()
    };
  }

  function bestFit(skills) {
    let best = null;
    SkillSync.getDB().projects.forEach((project) => {
      const pct = SkillSync.calculateSkillMatch(skills, project.skills);
      if (!best || pct > best.pct) best = { pct, project };
    });
    return best;
  }

  function statCard(icon, value, label, grad) {
    return '<article class="stat glass spotlight"><div class="stat-icon"><i data-lucide="' + icon + '"></i></div><div><div class="stat-num' + (grad ? ' grad-text' : '') + '">' + UI.escape(value) + '</div><div class="stat-label">' + UI.escape(label) + '</div></div></article>';
  }

  function renderProfileView() {
    const user = SkillSync.getCurrentUser();
    if (!user) return;
    const followStats = SkillSync.getFollowStats(user.id);
    const likeStats = SkillSync.getLikeStats(user.id);
    const conns = SkillSync.getConnections(user.id);
    const lb = SkillSync.getLeaderboard();
    const myRankIdx = lb.findIndex((r) => r.user.id === user.id);
    const myEntry = myRankIdx >= 0 ? lb[myRankIdx] : { score: 0 };
    const activity = SkillSync.getUserActivity(user.id);
    const fit = bestFit(user.skills);

    const line = [user.college, user.branch, user.year].filter(Boolean).join(' · ') || 'Add your college, branch, and year';
    const skillsHtml = (user.skills && user.skills.length)
      ? UI.skillTags(user.skills, user.skills)
      : '<span class="faint tiny">No skills added yet — click Edit Profile to add your stack.</span>';
    const interestsHtml = (user.interests && user.interests.length)
      ? user.interests.map((item) => '<span class="interest">' + UI.escape(item) + '</span>').join('')
      : '<span class="faint tiny">No interests listed yet.</span>';
    const socialsHtml = UI.socialLinks(user) || '<span class="faint tiny">Add GitHub &amp; LinkedIn in Edit Profile</span>';

    const overviewHtml = [
      '<div class="split-2 mt-4">',
      '<section class="panel glass" style="padding:18px">',
      '<h3>About &amp; Bio</h3>',
      '<p class="muted mt-3" style="line-height:1.65">' + UI.escape(user.bio || 'Tell teammates what you enjoy building and shipping.') + '</p>',
      '<h3 class="mt-4">Skills</h3>',
      '<div class="tags mt-2">' + skillsHtml + '</div>',
      '<h3 class="mt-4">Interests</h3>',
      '<div class="tags mt-2">' + interestsHtml + '</div>',
      '</section>',
      '<section class="panel glass" style="padding:18px">',
      '<h3>Best Project Fit</h3>',
      fit
        ? '<div class="between mt-3"><div><strong>' + UI.escape(fit.project.title) + '</strong><div class="faint tiny mt-2">' + UI.escape(UI.coveredText(user.skills, fit.project.skills)) + '</div><div class="mt-3"><a class="btn btn-ghost btn-sm" href="find-projects.html">Explore Projects</a></div></div>' + UI.matchRing(fit.pct) + '</div>'
        : '<p class="faint tiny mt-3">No projects available yet.</p>',
      '<h3 class="mt-4">Score Breakdown</h3>',
      '<p class="faint tiny mt-2">' + (myEntry.completedProjects || 0) + ' shipped projects · ' + (myEntry.activeProjects || 0) + ' active builds · ' + (myEntry.completedTasks || 0) + ' milestones done · ' + likeStats.count + ' likes</p>',
      '</section>',
      '</div>'
    ].join('');

    const roomItems = activity.rooms.map((r) => '<div class="activity-item"><div class="between wrap"><strong>' + UI.escape(r.title) + '</strong><div class="row wrap">' + UI.projectBadge(r.status) + '<a class="btn btn-ghost btn-sm" href="chat.html#' + r.id + '">Chat</a></div></div><div class="faint tiny mt-2"><span class="badge badge-indigo">' + UI.escape(r.eventName || 'Hackathon') + '</span> · Role: ' + UI.escape((r.team || []).find((m) => m.userId === user.id)?.role || 'Member') + '</div></div>').join('');
    const projItems = activity.projects.map((p) => '<div class="activity-item"><div class="between wrap"><strong>' + UI.escape(p.title) + '</strong><div class="row wrap">' + UI.projectBadge(p.status) + '<a class="btn btn-ghost btn-sm" href="dashboard.html#' + p.id + '">Board</a></div></div><div class="faint tiny mt-2">' + UI.escape(p.category) + ' · Role: ' + UI.escape((p.team || []).find((m) => m.userId === user.id)?.role || 'Member') + '</div></div>').join('');
    const postItems = activity.posts.map((post) => '<div class="activity-item"><div class="between"><strong>' + UI.escape(post.tag || 'Achievement Post') + '</strong><span class="faint tiny">' + UI.escape(UI.timeAgo(post.createdAt)) + '</span></div><p class="muted tiny mt-2">' + UI.escape(post.caption || 'Shared a photo') + '</p></div>').join('');

    const activityHtml = [
      '<div class="panel glass mt-4" style="padding:18px">',
      (roomItems || projItems || postItems)
        ? [
          roomItems ? '<h3>Hackathons &amp; Event Rooms</h3><div class="stack mt-2" style="gap:8px">' + roomItems + '</div>' : '',
          projItems ? '<h3 class="mt-4">Projects</h3><div class="stack mt-2" style="gap:8px">' + projItems + '</div>' : '',
          postItems ? '<h3 class="mt-4">Your Feed Posts</h3><div class="stack mt-2" style="gap:8px">' + postItems + '</div>' : ''
        ].join('')
        : UI.emptyState({ icon: 'activity', title: 'No recent activity yet', text: 'Join a project, enter a hackathon room, or share a win on the Feed.', action: '<span class="row wrap"><a class="btn btn-primary btn-sm" href="events.html">Explore Events</a><a class="btn btn-ghost btn-sm" href="feed.html">Open Feed</a></span>' }),
      '</div>'
    ].join('');

    function personRow(p) {
      return '<div class="person"><button type="button" class="row profile-link" style="flex:1" data-view-profile="' + p.id + '">' + UI.avatar(p.name, 36) + '<div><div class="row wrap"><strong>' + UI.escape(p.name) + '</strong>' + UI.mutualBadge(p.id) + '</div><div class="faint tiny">' + UI.escape([p.college, p.branch].filter(Boolean).join(' · ') || 'Campus student') + '</div></div></button>' + UI.followButton(p.id) + '</div>';
    }

    const connectionsHtml = [
      '<div class="split-2 mt-4">',
      '<section class="panel glass" style="padding:18px"><h3>Followers (' + conns.followers.length + ')</h3><div class="person-list mt-3">' + (conns.followers.map(personRow).join('') || '<p class="faint tiny">No followers yet. Share wins on the Feed or join Hackathon Rooms!</p>') + '</div></section>',
      '<section class="panel glass" style="padding:18px"><h3>Following (' + conns.following.length + ')</h3><div class="person-list mt-3">' + (conns.following.map(personRow).join('') || '<p class="faint tiny">You are not following anyone yet. Browse Find Teammates to connect!</p>') + '</div></section>',
      '</div>'
    ].join('');

    const paneHtml = activeTab === 'activity' ? activityHtml : activeTab === 'connections' ? connectionsHtml : overviewHtml;

    viewSection.innerHTML = [
      '<header class="page-head"><div class="between wrap"><div><p class="kicker">My Profile</p><h1>Your builder <span class="grad-text">portfolio.</span></h1></div><button type="button" class="btn btn-primary" id="open-edit-btn"><i data-lucide="pencil"></i> Edit Profile</button></div></header>',
      '<article class="panel glass spotlight profile-hero">',
      '<div class="between start wrap">',
      '<div class="row start" style="gap:16px">',
      UI.avatar(user.name, 74),
      '<div><div class="row wrap"><h2 style="font-size:24px">' + UI.escape(user.name) + '</h2>' + UI.statusBadge(user.status) + '</div>',
      '<div class="muted mt-2">' + UI.escape(line) + '</div>',
      '<div class="faint tiny mt-2">' + UI.escape(user.email) + '</div>',
      '<div class="socials mt-3">' + socialsHtml + '</div>',
      '</div></div>',
      '</div>',
      '</article>',
      '<section class="stats-4 mt-4">',
      statCard('users', followStats.followersCount, 'Followers'),
      statCard('user-plus', followStats.followingCount, 'Following'),
      statCard('heart', likeStats.count, 'Profile Likes'),
      statCard('award', myEntry.score + (myRankIdx >= 0 ? ' (#' + (myRankIdx + 1) + ')' : ''), 'Builder Score', true),
      '</section>',
      '<div class="tabs mt-4" style="max-width:520px" role="tablist">',
      '<button type="button" class="tab' + (activeTab === 'overview' ? ' active' : '') + '" data-my-tab="overview">Overview</button>',
      '<button type="button" class="tab' + (activeTab === 'activity' ? ' active' : '') + '" data-my-tab="activity">Recent Activity (' + (activity.rooms.length + activity.projects.length + activity.posts.length) + ')</button>',
      '<button type="button" class="tab' + (activeTab === 'connections' ? ' active' : '') + '" data-my-tab="connections">Followers &amp; Following</button>',
      '</div>',
      paneHtml
    ].join('');

    UI.icons();
  }

  function renderPreview() {
    const user = draft();
    const line = [user.college, user.branch, user.year].filter(Boolean).join(' · ') || 'College, branch, and year show up here';
    const fit = bestFit(user.skills);
    const fitHtml = fit
      ? '<div class="between mt-4"><div><div class="kicker">Best live fit</div><strong>' + UI.escape(fit.project.title) + '</strong><div class="faint tiny mt-2">' + UI.escape(UI.coveredText(user.skills, fit.project.skills)) + '</div></div>' + UI.matchRing(fit.pct) + '</div>'
      : '';
    preview.innerHTML = [
      '<article class="card preview-card spotlight">',
      '<div class="row">', UI.avatar(user.name, 64),
      '<div><h2>' + UI.escape(user.name) + '</h2><div class="faint tiny">' + UI.escape(user.email) + '</div><div class="row wrap mt-2">' + UI.statusBadge(user.status) + '</div><div class="muted tiny mt-2">' + UI.escape(line) + '</div></div>',
      '</div>',
      '<p class="bio mt-3">' + UI.escape(user.bio || 'Your bio will show up here.') + '</p>',
      '<div class="tags mt-3">' + (UI.skillTags(user.skills, user.skills) || '<span class="faint tiny">No skills yet</span>') + '</div>',
      '<div class="tags mt-3">' + (user.interests.map((item) => '<span class="interest">' + UI.escape(item) + '</span>').join('') || '') + '</div>',
      '<div class="socials mt-3">' + UI.socialLinks(user) + '</div>',
      fitHtml,
      '</article>'
    ].join('');
    document.getElementById('bio-count').textContent = String(bioInput.value.length);
    UI.icons();
  }

  function setMode(editing) {
    viewSection.hidden = editing;
    editSection.hidden = !editing;
    if (editing) {
      syncFormFromUser();
      renderPreview();
    } else {
      renderProfileView();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  viewSection.addEventListener('click', (event) => {
    if (event.target.closest('#open-edit-btn')) {
      setMode(true);
      return;
    }
    const tabBtn = event.target.closest('[data-my-tab]');
    if (tabBtn) {
      activeTab = tabBtn.getAttribute('data-my-tab');
      renderProfileView();
    }
  });

  document.getElementById('cancel-edit').addEventListener('click', () => setMode(false));
  document.getElementById('cancel-edit-bottom').addEventListener('click', () => setMode(false));

  ['input', 'change'].forEach((type) => {
    [nameInput, branchInput, yearInput, collegeInput, statusInput, bioInput, githubInput, linkedinInput].forEach((input) => {
      input.addEventListener(type, renderPreview);
    });
  });

  document.getElementById('profile-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    nameInput.classList.remove('invalid');
    const result = SkillSync.updateCurrentUser({
      name: nameInput.value,
      branch: branchInput.value,
      year: yearInput.value,
      college: collegeInput.value,
      status: statusInput.value,
      bio: bioInput.value,
      github: UI.normalizeUrl(githubInput.value),
      linkedin: UI.normalizeUrl(linkedinInput.value),
      skills: skillEditor.get(),
      interests: interestEditor.get()
    });
    if (!result.ok) {
      nameInput.classList.add('invalid');
      nameInput.focus();
      UI.toast(result.message, 'error');
      return;
    }
    const cloud = await SkillSync.saveProfileToSupabase(result.user);
    if (!cloud.ok) {
      UI.toast('Saved locally, but Supabase sync failed: ' + cloud.message, 'error');
      return;
    }
    UI.syncChrome();
    setMode(false);
    UI.toast('Profile saved to cloud. Match scores updated.', 'success');
  });

  window.addEventListener('skillsync:sync', () => {
    if (!viewSection.hidden) renderProfileView();
  });

  const wantsEdit = new URLSearchParams(window.location.search).get('edit') === '1';
  setMode(wantsEdit);

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    syncFormFromUser();
    if (!viewSection.hidden) renderProfileView();
    else renderPreview();
    UI.syncChrome();
  });
})();
