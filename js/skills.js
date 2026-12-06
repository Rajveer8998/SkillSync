(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const nameInput = document.getElementById('name');
  const branchInput = document.getElementById('branch');
  const yearInput = document.getElementById('year');
  const collegeInput = document.getElementById('college');
  const statusInput = document.getElementById('status');
  const bioInput = document.getElementById('bio');
  const githubInput = document.getElementById('github');
  const linkedinInput = document.getElementById('linkedin');
  const preview = document.getElementById('preview');

  nameInput.value = me.name || '';
  branchInput.value = me.branch || '';
  yearInput.value = me.year || '';
  collegeInput.value = me.college || '';
  statusInput.value = me.status || 'Available for Hackathons';
  bioInput.value = me.bio || '';
  githubInput.value = me.github || '';
  linkedinInput.value = me.linkedin || '';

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

  function draft() {
    return {
      name: nameInput.value.trim() || 'Your name',
      email: me.email,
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

  ['input', 'change'].forEach((type) => {
    [nameInput, branchInput, yearInput, collegeInput, statusInput, bioInput, githubInput, linkedinInput].forEach((input) => {
      input.addEventListener(type, renderPreview);
    });
  });
  renderPreview();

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
    githubInput.value = result.user.github || '';
    linkedinInput.value = result.user.linkedin || '';
    UI.syncChrome();
    renderPreview();
    UI.toast('Profile saved to cloud. Match scores updated.', 'success');
  });
})();
