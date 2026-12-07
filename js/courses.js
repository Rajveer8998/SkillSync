/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const CATALOG = [
    { id: 'c1', title: 'Node.js, Express & PostgreSQL Bootcamp', provider: 'freeCodeCamp / Partner Slot', track: 'Backend', skills: ['Node.js', 'SQL'], tier: 'Free', duration: '8 hrs', url: 'https://www.freecodecamp.org/learn/back-end-development-and-apis/', partnerNote: 'Partner link customizable' },
    { id: 'c2', title: 'React & TypeScript Crash Course', provider: 'Scrimba / Partner Slot', track: 'Frontend', skills: ['React', 'TypeScript'], tier: 'Free', duration: '6 hrs', url: 'https://scrimba.com/learn/learnreact', partnerNote: 'Affiliate ready' },
    { id: 'c3', title: 'Practical Machine Learning & Python', provider: 'Fast.ai / Partner Slot', track: 'AI/ML', skills: ['Python', 'AI/ML'], tier: 'Free', duration: '12 hrs', url: 'https://course.fast.ai/', partnerNote: 'Partner link customizable' },
    { id: 'c4', title: 'Figma UI/UX Design Systems for Builders', provider: 'Coursera / Partner Slot', track: 'Design', skills: ['UI/UX', 'Figma', 'CSS'], tier: 'Partner Pro', duration: '10 hrs', url: 'https://www.coursera.org/', partnerNote: 'Affiliate commission slot' },
    { id: 'c5', title: 'Docker & Cloud Deployment in 1 Weekend', provider: 'Udemy / Partner Slot', track: 'DevOps', skills: ['Docker', 'Node.js'], tier: 'Partner Pro', duration: '5 hrs', url: 'https://www.udemy.com/', partnerNote: 'Affiliate commission slot' },
    { id: 'c6', title: 'Flutter & Firebase Mobile Hackathon Track', provider: 'Flutter Dev / Partner Slot', track: 'Mobile', skills: ['Flutter', 'Firebase', 'Dart'], tier: 'Free', duration: '7 hrs', url: 'https://docs.flutter.dev/', partnerNote: 'Partner link customizable' },
    { id: 'c7', title: 'SQL & Realtime Database Architecture', provider: 'Supabase Learn / Partner Slot', track: 'Backend', skills: ['SQL', 'Python'], tier: 'Free', duration: '4 hrs', url: 'https://supabase.com/docs', partnerNote: 'Partner link customizable' }
  ];

  const grid = document.getElementById('grid');
  const queryInput = document.getElementById('q');
  const filterSelect = document.getElementById('course-filter');
  const gapSummary = document.getElementById('gap-summary');

  function projectDemandMap(mySkillsLow) {
    const counts = new Map();
    SkillSync.getDB().projects.forEach((project) => {
      if (project.status === 'Completed') return;
      (project.skills || []).forEach((s) => {
        const low = String(s).toLowerCase();
        if (mySkillsLow.has(low)) return;
        counts.set(low, { name: s, count: (counts.get(low)?.count || 0) + 1 });
      });
    });
    return counts;
  }

  function render() {
    const user = SkillSync.getCurrentUser();
    const mySkillsLow = new Set((user.skills || []).map((s) => String(s).toLowerCase()));
    const demand = projectDemandMap(mySkillsLow);
    const topGaps = Array.from(demand.values()).sort((a, b) => b.count - a.count).slice(0, 6);

    gapSummary.innerHTML = topGaps.length
      ? '<div class="banner"><span><strong>Top skill gaps on open projects you don’t have yet:</strong> ' + topGaps.map((g) => UI.escape(g.name) + ' (' + g.count + ')').join(' · ') + '</span><a href="skills.html">Update my skills</a></div>'
      : '<div class="banner"><span>Your skills already cover active project requirements! Explore courses below to expand your stack.</span><a href="find-projects.html">Find projects</a></div>';

    const q = queryInput.value.trim().toLowerCase();
    const filter = filterSelect.value;

    const scored = CATALOG.map((course) => {
      const missingCovered = course.skills.filter((s) => !mySkillsLow.has(s.toLowerCase()));
      let demandPts = 0;
      missingCovered.forEach((s) => { demandPts += (demand.get(s.toLowerCase())?.count || 0) * 15; });
      const relevance = missingCovered.length * 25 + demandPts;
      return { course, missingCovered, relevance };
    }).filter(({ course, missingCovered }) => {
      if (filter === 'free' && course.tier !== 'Free') return false;
      if (filter === 'partner' && course.tier === 'Free') return false;
      if (filter === 'recommended' && mySkillsLow.size > 0 && !missingCovered.length) return false;
      if (!q) return true;
      const hay = [course.title, course.provider, course.track, ...course.skills].join(' ').toLowerCase();
      return hay.includes(q);
    }).sort((a, b) => b.relevance - a.relevance);

    document.getElementById('count').textContent = scored.length + (scored.length === 1 ? ' course' : ' courses') + ' matched to your skill profile';

    if (!scored.length) {
      grid.innerHTML = UI.emptyState({ icon: 'book-open', title: 'No courses match', text: 'Switch filter to All Courses or clear your search.' });
      UI.icons();
      return;
    }

    grid.innerHTML = scored.map(({ course, missingCovered }) => {
      const gapBadge = missingCovered.length
        ? '<span class="badge badge-indigo">Fills gap: ' + UI.escape(missingCovered.join(', ')) + '</span>'
        : '<span class="badge badge-emerald">Already in your stack</span>';
      const tierBadge = course.tier === 'Free'
        ? '<span class="badge badge-emerald">Free</span>'
        : '<span class="badge badge-amber">' + UI.escape(course.tier) + '</span>';
      return [
        '<article class="card spotlight">',
        '<div class="between start"><div class="row wrap">' + tierBadge + gapBadge + '</div><span class="faint tiny mono">' + UI.escape(course.duration) + '</span></div>',
        '<div><h2>' + UI.escape(course.title) + '</h2><p class="faint tiny mt-2">' + UI.escape(course.provider) + ' · ' + UI.escape(course.partnerNote) + '</p></div>',
        '<div class="tags">' + UI.skillTags(course.skills, user.skills) + '</div>',
        '<div class="card-foot"><span class="faint tiny">' + UI.escape(course.track) + ' track</span><a class="btn btn-primary btn-sm" href="' + UI.escape(course.url) + '" target="_blank" rel="noopener noreferrer">Start Learning <i data-lucide="external-link"></i></a></div>',
        '</article>'
      ].join('');
    }).join('');
    UI.icons();
  }

  queryInput.addEventListener('input', render);
  filterSelect.addEventListener('change', render);
  render();

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    render();
    UI.syncChrome();
  });
})();
