/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const title = document.getElementById('title');
  const category = document.getElementById('category');
  const description = document.getElementById('description');
  const deadline = document.getElementById('deadline');
  const preview = document.getElementById('preview');
  const today = UI.localISODate(new Date());
  const soon = new Date();
  soon.setDate(soon.getDate() + 21);
  deadline.min = today;
  deadline.value = UI.localISODate(soon);

  const skills = UI.tagEditor(document.getElementById('skills-editor'), {
    placeholder: 'Required skill',
    suggestions: ['React', 'Python', 'AI/ML', 'UI/UX', 'Node.js', 'Flutter', 'SQL'],
    onChange: renderPreview
  });
  const roles = UI.tagEditor(document.getElementById('roles-editor'), {
    placeholder: 'Open role',
    suggestions: ['Frontend Dev', 'Backend Dev', 'ML Engineer', 'UI Designer', 'Mobile Dev', 'DevOps'],
    onChange: renderPreview
  });

  function renderPreview() {
    const user = SkillSync.getCurrentUser();
    const skillList = skills.get();
    const roleList = roles.get();
    const match = SkillSync.calculateSkillMatch(user.skills, skillList);
    const name = title.value.trim() || 'Untitled project';
    const copy = description.value.trim() || 'Your description will appear on the project card.';
    document.getElementById('desc-count').textContent = String(description.value.length);
    preview.innerHTML = [
      '<article class="card project-card spotlight">',
      '<div class="between start"><div><div class="row wrap">' + UI.projectBadge('Ideation') + '<span class="cat-ico"><i data-lucide="' + UI.categoryIcon(category.value) + '"></i>' + UI.escape(category.value) + '</span></div>',
      '<h2 class="mt-3">' + UI.escape(name) + '</h2></div>',
      UI.matchRing(match),
      '</div>',
      '<p class="muted mt-3">' + UI.escape(copy) + '</p>',
      '<div class="tags mt-3">' + (UI.skillTags(skillList, user.skills) || '<span class="faint tiny">Skills you require</span>') + '</div>',
      '<p class="faint tiny mt-2">Your profile covers ' + UI.escape(UI.coveredText(user.skills, skillList).replace(' skills covered', '')) + '</p>',
      '<div class="tags mt-3">' + (roleList.map((role) => '<span class="role-chip">' + UI.escape(role) + '</span>').join('') || '<span class="faint tiny">Open roles</span>') + '</div>',
      '<div class="card-foot"><div class="row">' + UI.avatar(user.name, 28) + '<div><div class="owner-name">' + UI.escape(user.name) + '</div><div class="faint tiny">' + UI.escape(UI.prettyDate(deadline.value)) + '</div></div></div><span class="badge badge-indigo">Preview</span></div>',
      '</article>'
    ].join('');
    UI.icons();
  }

  [title, category, description, deadline].forEach((input) => input.addEventListener('input', renderPreview));
  category.addEventListener('change', renderPreview);
  renderPreview();

  document.getElementById('project-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const result = SkillSync.createProject({
      title: title.value,
      category: category.value,
      description: description.value,
      skills: skills.get(),
      roles: roles.get(),
      deadline: deadline.value
    }, me.id);
    if (!result.ok) {
      UI.toast(result.message, 'error');
      return;
    }
    const cloud = await SkillSync.pushProject(result.project);
    if (!cloud.ok) {
      UI.toast('Project saved locally, but Supabase sync failed: ' + cloud.message, 'error');
      return;
    }
    UI.flash('Project published to cloud. It is on your collaboration desk.');
    window.location.href = 'dashboard.html#' + result.project.id;
  });
})();
