/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const skillsOn = new Set();
  const interestsOn = new Set();
  const grid = document.getElementById('grid');
  const queryInput = document.getElementById('q');
  const collegeFilter = document.getElementById('college-filter');
  let mode = 'recommended';

  const TRACKS = {
    Frontend: ['react', 'react.js', 'reactjs', 'vue', 'angular', 'html', 'css', 'typescript', 'javascript', 'next.js', 'tailwind', 'flutter', 'dart'],
    Backend: ['node.js', 'nodejs', 'express', 'python', 'django', 'flask', 'java', 'spring', 'sql', 'postgres', 'postgresql', 'mongodb', 'firebase', 'supabase', 'docker', 'go'],
    'AI / ML': ['ai/ml', 'ml', 'machine learning', 'pytorch', 'tensorflow', 'data science', 'nlp'],
    Design: ['ui/ux', 'figma', 'illustrator', 'motion', 'photoshop']
  };

  function userTracks(skills) {
    const low = (skills || []).map((s) => String(s).toLowerCase());
    const out = new Set();
    Object.keys(TRACKS).forEach((track) => {
      if (low.some((s) => TRACKS[track].includes(s))) out.add(track);
    });
    return out;
  }

  function evaluateMatch(user, person) {
    const mySkillsLow = new Set((user.skills || []).map((s) => String(s).toLowerCase()));
    const theirSkills = person.skills || [];
    const theirLow = theirSkills.map((s) => String(s).toLowerCase());
    const reasons = [];
    let score = 0;

    // 1. Check missing skills on projects the current user leads
    const myProjects = SkillSync.getDB().projects.filter((p) => p.ownerId === user.id && p.status !== 'Completed');
    myProjects.forEach((project) => {
      const missing = (project.skills || []).filter((s) => !mySkillsLow.has(String(s).toLowerCase()));
      const hits = missing.filter((s) => theirLow.includes(String(s).toLowerCase()));
      if (hits.length) {
        score += hits.length * 30;
        reasons.push('Fills ' + project.title + ' gap: ' + hits.join(', '));
      }
    });

    // 2. Check complementary tech-stack gaps (e.g., React/Frontend user -> needs Backend/Design/AI)
    const myTracks = userTracks(user.skills);
    const missingTracks = Object.keys(TRACKS).filter((t) => !myTracks.has(t));
    missingTracks.forEach((track) => {
      const hits = theirSkills.filter((s) => TRACKS[track].includes(String(s).toLowerCase()));
      if (hits.length) {
        score += hits.length * 20;
        reasons.push('Complements with ' + track + ': ' + hits.join(', '));
      }
    });

    // 3. Shared interests bonus
    const myInterests = new Set((user.interests || []).map((i) => String(i).toLowerCase()));
    const sharedInterests = (person.interests || []).filter((i) => myInterests.has(String(i).toLowerCase()));
    if (sharedInterests.length) {
      score += sharedInterests.length * 8;
    }

    return {
      score: Math.min(99, score),
      reason: reasons[0] || (sharedInterests.length ? 'Shared interest: ' + sharedInterests.join(', ') : '')
    };
  }

  function unique(list, pick) {
    const seen = new Set();
    const out = [];
    list.forEach((user) => {
      pick(user).forEach((value) => {
        const key = String(value).toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        out.push(value);
      });
    });
    return out;
  }

  function paintChips(id, values, selected) {
    document.getElementById(id).innerHTML = values.map((value) => {
      const on = selected.has(value) ? ' on' : '';
      return '<button type="button" class="chip' + on + '" data-value="' + UI.escape(value) + '">' + UI.escape(value) + '</button>';
    }).join('');
  }

  function bindChips(id, selected) {
    document.getElementById(id).addEventListener('click', (event) => {
      const chip = event.target.closest('[data-value]');
      if (!chip) return;
      const value = chip.getAttribute('data-value');
      if (selected.has(value)) selected.delete(value);
      else selected.add(value);
      chip.classList.toggle('on');
      render();
    });
  }

  function render() {
    const user = SkillSync.getCurrentUser();
    const query = queryInput.value.trim().toLowerCase();
    const collegeChoice = collegeFilter ? collegeFilter.value : 'all';
    const skillNeed = Array.from(skillsOn).map((item) => item.toLowerCase());
    const interestNeed = Array.from(interestsOn).map((item) => item.toLowerCase());
    let people = SkillSync.getDB().users.filter((person) => person.id !== user.id).filter((person) => {
      const skills = (person.skills || []).map((item) => item.toLowerCase());
      const interests = (person.interests || []).map((item) => item.toLowerCase());
      const personCollege = String(person.college || '').trim();
      if (collegeChoice === 'mine') {
        if (!user.college || personCollege.toLowerCase() !== user.college.trim().toLowerCase()) return false;
      } else if (collegeChoice === 'inter') {
        if (user.college && personCollege.toLowerCase() === user.college.trim().toLowerCase()) return false;
      } else if (collegeChoice !== 'all') {
        if (personCollege.toLowerCase() !== collegeChoice.toLowerCase()) return false;
      }
      if (skillNeed.length && !skillNeed.some((item) => skills.indexOf(item) >= 0)) return false;
      if (interestNeed.length && !interestNeed.some((item) => interests.indexOf(item) >= 0)) return false;
      if (!query) return true;
      const hay = [person.name, person.college || '', person.branch, person.year, person.status || '', person.bio, ...(person.skills || []), ...(person.interests || [])].join(' ').toLowerCase();
      return hay.indexOf(query) >= 0;
    });
    const ranked = people.map((person) => ({ person, rec: evaluateMatch(user, person) }));
    if (mode === 'recommended') {
      ranked.sort((a, b) => b.rec.score - a.rec.score);
    }
    document.getElementById('count').textContent = ranked.length + (ranked.length === 1 ? ' student' : ' students') + (mode === 'recommended' ? ' · sorted by best complementary fit' : '');
    if (!ranked.length) {
      grid.innerHTML = UI.emptyState({ icon: 'users', title: 'No students match', text: 'Clear a chip or search for a different skill or college.' });
      UI.icons();
      return;
    }
    grid.innerHTML = ranked.map(({ person, rec }) => {
      const shared = (person.skills || []).filter((skill) => (user.skills || []).some((mine) => mine.toLowerCase() === skill.toLowerCase())).length;
      const line = [person.college, person.branch, person.year].filter(Boolean).join(' · ');
      const recBadge = rec.reason
        ? '<p class="hint mt-2"><span class="badge badge-indigo">Recommended</span> ' + UI.escape(rec.reason) + '</p>'
        : '';
      return [
        '<article class="card student-card spotlight">',
        '<div class="between start"><button type="button" class="row start profile-link" data-view-profile="' + person.id + '">', UI.avatar(person.name, 52),
        '<div><h2>' + UI.escape(person.name) + '</h2><div class="faint tiny mt-2">' + UI.escape(line || 'Student') + '</div><div class="row wrap mt-2">' + UI.statusBadge(person.status) + UI.mutualBadge(person.id) + '</div></div>',
        '</button>', mode === 'recommended' && rec.score > 0 ? UI.matchRing(rec.score) : '', '</div>',
        recBadge,
        '<p class="muted clamp-3 mt-3">' + UI.escape(person.bio || 'No bio yet.') + '</p>',
        '<div class="tags mt-3">' + (UI.skillTags(person.skills, user.skills) || '<span class="faint tiny">No skills listed</span>') + '</div>',
        '<p class="faint tiny mt-2">' + shared + ' skill' + (shared === 1 ? '' : 's') + ' in common</p>',
        '<div class="tags mt-3">' + (person.interests || []).map((item) => '<span class="interest">' + UI.escape(item) + '</span>').join('') + '</div>',
        '<div class="card-foot"><div class="row wrap">' + UI.likeButton(person.id) + UI.followButton(person.id) + '<div class="socials">' + UI.socialLinks(person) + '</div></div>',
        '<div class="row wrap"><button type="button" class="btn btn-ghost btn-sm" data-view-profile="' + person.id + '">Profile</button><button type="button" class="btn btn-primary btn-sm" data-invite="' + person.id + '">Invite to Project</button></div></div>',
        '</article>'
      ].join('');
    }).join('');
    UI.icons();
  }

  function openInvite(userId) {
    const person = SkillSync.userById(userId);
    const mine = SkillSync.getCurrentUser();
    const projects = SkillSync.getDB().projects.filter((project) => project.ownerId === mine.id);
    if (!person) return;
    if (!projects.length) {
      UI.openModal({
        title: 'Publish a project first',
        html: '<p class="modal-copy">Invites come from a project you lead. Create one, then ask ' + UI.escape(person.name) + ' to join a role.</p><div class="modal-actions"><a class="btn btn-primary" href="create-project.html">Create Project</a></div>'
      });
      return;
    }
    const options = projects.map((project) => {
      const open = (project.roles || []).filter((role) => role.open);
      const disabled = open.length ? '' : ' disabled';
      return '<option value="' + project.id + '"' + disabled + '>' + UI.escape(project.title) + (open.length ? '' : ' · no open roles') + '</option>';
    }).join('');
    UI.openModal({
      title: 'Invite ' + person.name,
      html: [
        '<label class="field"><span class="label">Your project</span><select class="control" id="invite-project">' + options + '</select></label>',
        '<label class="field mt-3"><span class="label">Open role</span><select class="control" id="invite-role"></select></label>',
        '<label class="field mt-3"><span class="label">Note</span><textarea class="control" id="pitch" maxlength="280" placeholder="Your UI work is the missing piece on this build."></textarea><span class="counter"><span id="pitch-count">0</span>/280</span></label>',
        '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-close="true">Cancel</button><button type="button" class="btn btn-primary" id="send-invite">Send invite</button></div>'
      ].join(''),
      onMount(root) {
        const projectSelect = root.querySelector('#invite-project');
        const roleSelect = root.querySelector('#invite-role');
        const pitch = root.querySelector('#pitch');
        function fillRoles() {
          const project = SkillSync.getDB().projects.find((item) => item.id === projectSelect.value);
          const open = project ? (project.roles || []).filter((role) => role.open) : [];
          roleSelect.innerHTML = open.map((role) => '<option>' + UI.escape(role.name) + '</option>').join('') || '<option value="">No open roles</option>';
        }
        projectSelect.addEventListener('change', fillRoles);
        fillRoles();
        pitch.addEventListener('input', () => { root.querySelector('#pitch-count').textContent = String(pitch.value.length); });
        root.querySelector('#send-invite').addEventListener('click', async () => {
          const result = SkillSync.createRequest({
            type: 'invite',
            toUserId: person.id,
            projectId: projectSelect.value,
            role: roleSelect.value,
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
          UI.toast('Invite sent to ' + person.name + '.', 'success');
          UI.syncChrome();
        });
      }
    });
  }

  function refreshChips() {
    const current = SkillSync.getCurrentUser();
    const others = SkillSync.getDB().users.filter((user) => user.id !== current.id);
    paintChips('skill-chips', unique(others, (user) => user.skills || []), skillsOn);
    paintChips('interest-chips', unique(others, (user) => user.interests || []), interestsOn);
    if (collegeFilter) {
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
        current.college ? '<option value="inter">Other Colleges Only</option>' : '',
        ...colleges.map((c) => '<option value="' + UI.escape(c) + '">' + UI.escape(c) + '</option>')
      ].join('');
      if (Array.from(collegeFilter.options).some((o) => o.value === prev)) collegeFilter.value = prev;
    }
  }

  refreshChips();
  bindChips('skill-chips', skillsOn);
  bindChips('interest-chips', interestsOn);
  if (collegeFilter) collegeFilter.addEventListener('change', render);
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.getAttribute('data-mode');
      document.querySelectorAll('[data-mode]').forEach((tab) => {
        const active = tab === btn;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      render();
    });
  });
  queryInput.addEventListener('input', render);
  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-invite]');
    if (!button) return;
    openInvite(button.getAttribute('data-invite'));
  });
  render();

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    refreshChips();
    render();
  });
})();
