/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
/* SkillSync local data engine. Shared by every page via classic scripts. */
const SkillSync = (() => {
  const KEY = 'skillsync.v1';
  let memory = null;

  function uid(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  }

  function hoursAgo(hours) {
    return new Date(Date.now() - hours * 3600000).toISOString();
  }

  function uniqueClean(list, max) {
    const out = [];
    const seen = new Set();
    (list || []).forEach((item) => {
      const value = String(item || '').trim().replace(/\s+/g, ' ').slice(0, 32);
      const key = value.toLowerCase();
      if (!value || seen.has(key) || out.length >= (max || 12)) return;
      seen.add(key);
      out.push(value);
    });
    return out;
  }

  function uniqueLower(list) {
    const out = [];
    const seen = new Set();
    (list || []).forEach((item) => {
      const value = String(item || '').trim().toLowerCase();
      if (!value || seen.has(value)) return;
      seen.add(value);
      out.push(value);
    });
    return out;
  }

  // Match = the share of required project skills the student already has.
  function calculateSkillMatch(userSkills, projectSkills) {
    const needed = uniqueLower(projectSkills);
    if (!needed.length) return 100;
    const have = new Set(uniqueLower(userSkills));
    const hit = needed.filter((skill) => have.has(skill)).length;
    return Math.round((hit / needed.length) * 100);
  }

  function buildSeed() {
    const users = [
      {
        id: 'u1',
        name: 'Aarav Mehta',
        email: 'aarav@college.edu',
        password: '',
        branch: 'Computer Science',
        year: '3rd Year',
        college: 'IIT Delhi',
        bio: 'Full-stack builder who would rather ship a thin prototype tonight than a slide deck. I care about fast APIs and interfaces people trust.',
        github: 'https://github.com/aaravmehta',
        linkedin: 'https://www.linkedin.com/in/aaravmehta',
        interests: ['Hackathons', 'Open Source', 'Product Design'],
        skills: ['React', 'Node.js', 'TypeScript', 'UI/UX']
      },
      {
        id: 'u2',
        name: 'Priya Sharma',
        email: 'priya@college.edu',
        password: '',
        branch: 'Information Technology',
        year: '2nd Year',
        college: 'NIT Trichy',
        bio: 'I train small models on messy campus data and stay for the error analysis. Looking for builders who want ML that ships, not just a notebook.',
        github: 'https://github.com/priyasharma',
        linkedin: 'https://www.linkedin.com/in/priyasharma',
        interests: ['AI Research', 'Data Science', 'Hackathons'],
        skills: ['Python', 'AI/ML', 'SQL', 'Node.js']
      },
      {
        id: 'u3',
        name: 'Kabir Nair',
        email: 'kabir@college.edu',
        password: '',
        branch: 'Electronics',
        year: '4th Year',
        college: 'BITS Pilani',
        bio: 'Mobile-first engineer. If the demo does not feel obvious on a phone in thirty seconds, it is not finished.',
        github: 'https://github.com/kabirnair',
        linkedin: 'https://www.linkedin.com/in/kabirnair',
        interests: ['Mobile', 'IoT', 'Startups'],
        skills: ['Flutter', 'Firebase', 'Dart', 'UI/UX']
      },
      {
        id: 'u4',
        name: 'Ananya Iyer',
        email: 'ananya@college.edu',
        password: '',
        branch: 'Computer Science',
        year: '3rd Year',
        college: 'COEP Pune',
        bio: 'Designer who writes the CSS. I join teams when the product needs a point of view, not another component library.',
        github: 'https://github.com/ananyaiyer',
        linkedin: 'https://www.linkedin.com/in/ananyaiyer',
        interests: ['Design Systems', 'Hackathons', 'Startups'],
        skills: ['UI/UX', 'Figma', 'React', 'CSS']
      },
      {
        id: 'u5',
        name: 'Rohan Das',
        email: 'rohan@college.edu',
        password: '',
        branch: 'Computer Science',
        year: '2nd Year',
        college: 'VIT Vellore',
        bio: 'I like the unglamorous parts: schemas, auth, and the deploy that still works after everyone goes home.',
        github: 'https://github.com/rohandas',
        linkedin: 'https://www.linkedin.com/in/rohandas',
        interests: ['Open Source', 'Systems', 'DevOps'],
        skills: ['Python', 'Node.js', 'SQL', 'Docker']
      },
      {
        id: 'u6',
        name: 'Meera Kapoor',
        email: 'meera@college.edu',
        password: '',
        branch: 'Design',
        year: '3rd Year',
        college: 'NID Ahmedabad',
        bio: 'Brand and motion designer. I help technical teams look as sharp as their architecture when demo day arrives.',
        github: 'https://github.com/meerakapoor',
        linkedin: 'https://www.linkedin.com/in/meerakapoor',
        interests: ['Branding', 'Motion', 'Startups'],
        skills: ['UI/UX', 'Figma', 'Illustrator', 'Motion']
      }
    ];

    const projects = [
      {
        id: 'p1',
        ownerId: 'u1',
        title: 'CampusRide',
        category: 'Hackathon',
        description: 'Real-time campus carpool that matches students by route, departure window, and verified college email. Built for late-night exits from the lab.',
        skills: ['React', 'Node.js', 'SQL', 'UI/UX'],
        roles: [
          { id: 'r1', name: 'Frontend Dev', open: true },
          { id: 'r2', name: 'Backend Dev', open: true },
          { id: 'r3', name: 'UI Designer', open: true }
        ],
        status: 'In Progress',
        deadline: '2026-12-20',
        createdAt: hoursAgo(240),
        team: [{ userId: 'u1', role: 'Project Lead' }],
        tasks: [
          { id: 't1', text: 'Map the late-night route clusters', done: true },
          { id: 't2', text: 'College email verification', done: false },
          { id: 't3', text: 'Driver safety checklist', done: false }
        ]
      },
      {
        id: 'p2',
        ownerId: 'u2',
        title: 'SkillGraph',
        category: 'Academic',
        description: 'A graph of campus skills that recommends collaborators by complementary gaps, not just shared keywords.',
        skills: ['React', 'Python', 'AI/ML', 'Node.js'],
        roles: [
          { id: 'r4', name: 'ML Engineer', open: true },
          { id: 'r5', name: 'Data Viz', open: true },
          { id: 'r6', name: 'Frontend Dev', open: true }
        ],
        status: 'Ideation',
        deadline: '2027-01-18',
        createdAt: hoursAgo(140),
        team: [{ userId: 'u2', role: 'Project Lead' }],
        tasks: [
          { id: 't4', text: 'Draft the skill ontology', done: true },
          { id: 't5', text: 'Collect an anonymized course sample', done: false }
        ]
      },
      {
        id: 'p3',
        ownerId: 'u4',
        title: 'NightOwl Notes',
        category: 'Startup',
        description: 'Shared study notes with live cursors, citation chips, and a calm reading mode for 2 a.m. revision.',
        skills: ['React', 'Node.js', 'UI/UX'],
        roles: [
          { id: 'r7', name: 'Frontend Dev', open: true },
          { id: 'r8', name: 'Backend Dev', open: true }
        ],
        status: 'In Progress',
        deadline: '2026-12-28',
        createdAt: hoursAgo(96),
        team: [{ userId: 'u4', role: 'Project Lead' }],
        tasks: [
          { id: 't6', text: 'Lock reading-mode typography', done: true },
          { id: 't7', text: 'Prototype realtime presence', done: false }
        ]
      },
      {
        id: 'p4',
        ownerId: 'u5',
        title: 'OpenLab Kit',
        category: 'Open Source',
        description: 'A starter kit for student labs: auth, a Postgres schema, and a CLI that scaffolds hackathon backends in one command.',
        skills: ['Node.js', 'SQL', 'Docker', 'UI/UX'],
        roles: [
          { id: 'r9', name: 'Docs Writer', open: false },
          { id: 'r10', name: 'DevOps', open: true }
        ],
        status: 'In Progress',
        deadline: '2027-02-02',
        createdAt: hoursAgo(300),
        team: [
          { userId: 'u5', role: 'Project Lead' },
          { userId: 'u1', role: 'Docs Writer' }
        ],
        tasks: [
          { id: 't8', text: 'Docker compose for Postgres', done: true },
          { id: 't9', text: 'Quickstart for first-time contributors', done: false }
        ]
      },
      {
        id: 'p5',
        ownerId: 'u3',
        title: 'PulseFit',
        category: 'Hackathon',
        description: 'Hostel gym companion for logging sets, finding a spotter with a matching schedule, and keeping streaks without another subscription.',
        skills: ['Flutter', 'Firebase', 'UI/UX'],
        roles: [
          { id: 'r11', name: 'UI Designer', open: true },
          { id: 'r12', name: 'Motion Designer', open: true }
        ],
        status: 'Ideation',
        deadline: '2026-12-18',
        createdAt: hoursAgo(48),
        team: [{ userId: 'u3', role: 'Project Lead' }],
        tasks: [
          { id: 't10', text: 'Workout log schema', done: false },
          { id: 't11', text: 'Spotter match screen', done: false }
        ]
      },
      {
        id: 'p6',
        ownerId: 'u1',
        title: 'NovaMatch',
        category: 'Startup',
        description: 'A calmer way for college clubs to staff events. Post a role, see skill fit, and lock a crew before the poster goes up.',
        skills: ['React', 'Node.js', 'AI/ML', 'UI/UX'],
        roles: [
          { id: 'r13', name: 'ML Engineer', open: true },
          { id: 'r14', name: 'Frontend Dev', open: true }
        ],
        status: 'Ideation',
        deadline: '2027-03-04',
        createdAt: hoursAgo(26),
        team: [{ userId: 'u1', role: 'Project Lead' }],
        tasks: [
          { id: 't12', text: 'Interview two campus clubs', done: true },
          { id: 't13', text: 'Sketch the match score', done: false }
        ]
      }
    ];

    const requests = [
      {
        id: 'req1',
        type: 'join',
        fromUserId: 'u2',
        toUserId: 'u1',
        projectId: 'p1',
        role: 'Backend Dev',
        pitch: 'I have shipped two department APIs on Postgres. I can own ride matching and college-email auth for CampusRide.',
        status: 'pending',
        createdAt: hoursAgo(3)
      },
      {
        id: 'req2',
        type: 'invite',
        fromUserId: 'u4',
        toUserId: 'u1',
        projectId: 'p3',
        role: 'Frontend Dev',
        pitch: 'Your React work is the craft we need for live cursors. I would love you on NightOwl Notes as our frontend dev.',
        status: 'pending',
        createdAt: hoursAgo(8)
      },
      {
        id: 'req3',
        type: 'join',
        fromUserId: 'u1',
        toUserId: 'u2',
        projectId: 'p2',
        role: 'Frontend Dev',
        pitch: 'I can build the graph explorer in React while you own the model. We overlap on product sense more than on Python.',
        status: 'pending',
        createdAt: hoursAgo(26)
      }
    ];

    return { version: 1, currentUserId: null, users, projects, requests };
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1 || !Array.isArray(data.users) || !Array.isArray(data.projects) || !Array.isArray(data.requests)) {
        return null;
      }
      return data;
    } catch (err) {
      return null;
    }
  }

  function persist() {
    localStorage.setItem(KEY, JSON.stringify(memory));
  }

  function getDB() {
    if (!memory) {
      memory = read() || buildSeed();
      persist();
    }
    return memory;
  }

  function getCurrentUser() {
    const db = getDB();
    return db.users.find((user) => user.id === db.currentUserId) || null;
  }

  function userById(id) {
    return getDB().users.find((user) => user.id === id) || null;
  }

  function requireAuth() {
    if (!getCurrentUser()) {
      window.location.href = 'login.html';
      return false;
    }
    return true;
  }

  function login(email, password) {
    const db = getDB();
    const user = db.users.find((item) => item.email.toLowerCase() === String(email || '').trim().toLowerCase());
    if (!user || user.password !== password) {
      return { ok: false, message: 'Those credentials do not match a student account.' };
    }
    db.currentUserId = user.id;
    persist();
    return { ok: true, user: { id: user.id, name: user.name, email: user.email } };
  }

  function signup(input) {
    const name = String(input.name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    const email = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');
    if (name.length < 2) return { ok: false, message: 'Add your name to create the account.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Enter a valid college email.' };
    if (password.length < 6) return { ok: false, message: 'Use at least 6 characters for the password.' };
    const db = getDB();
    if (db.users.some((user) => user.email === email)) {
      return { ok: false, message: 'An account with that email already exists. Sign in instead.' };
    }
    const user = {
      id: uid('u'),
      name,
      email,
      password,
      branch: '',
      year: '',
      college: '',
      status: 'Available for Hackathons',
      bio: '',
      github: '',
      linkedin: '',
      interests: [],
      skills: []
    };
    db.users.push(user);
    db.currentUserId = user.id;
    persist();
    return { ok: true, user: { id: user.id, name: user.name, email: user.email } };
  }

  function logout() {
    const db = getDB();
    db.currentUserId = null;
    persist();
  }

  function updateCurrentUser(patch) {
    const db = getDB();
    const me = db.users.find((user) => user.id === db.currentUserId);
    if (!me) return { ok: false, message: 'You are signed out.' };
    const name = String(patch.name == null ? me.name : patch.name).trim().replace(/\s+/g, ' ').slice(0, 60);
    if (name.length < 2) return { ok: false, message: 'Please add your name.' };
    me.name = name;
    me.branch = String(patch.branch == null ? me.branch : patch.branch).trim().slice(0, 48);
    me.year = String(patch.year == null ? me.year : patch.year).trim().slice(0, 24);
    me.college = String(patch.college == null ? (me.college || '') : patch.college).trim().slice(0, 80);
    me.status = String(patch.status == null ? (me.status || 'Available for Hackathons') : patch.status).trim().slice(0, 40);
    me.bio = String(patch.bio == null ? me.bio : patch.bio).trim().slice(0, 320);
    me.github = String(patch.github == null ? me.github : patch.github).trim().slice(0, 160);
    me.linkedin = String(patch.linkedin == null ? me.linkedin : patch.linkedin).trim().slice(0, 160);
    me.skills = uniqueClean(patch.skills == null ? me.skills : patch.skills);
    me.interests = uniqueClean(patch.interests == null ? me.interests : patch.interests);
    persist();
    return { ok: true, user: me };
  }

  function createProject(input, ownerId) {
    const title = String(input.title || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    const description = String(input.description || '').trim().slice(0, 600);
    const kind = input.kind === 'room' ? 'room' : 'project';
    const eventName = String(input.eventName || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    const categories = ['Hackathon', 'Academic', 'Startup', 'Open Source'];
    const category = kind === 'room' ? 'Hackathon' : (categories.indexOf(input.category) >= 0 ? input.category : 'Hackathon');
    const skills = uniqueClean(input.skills);
    const roleNames = uniqueClean(input.roles);
    if (kind === 'room' && eventName.length < 2) return { ok: false, message: 'Enter the Event or Hackathon name.' };
    if (title.length < 3) return { ok: false, message: kind === 'room' ? 'Give the room a clear team name.' : 'Give the project a clear title.' };
    if (description.length < 10) return { ok: false, message: 'Add a short description.' };
    if (!skills.length) return { ok: false, message: 'Add at least one required skill.' };
    if (!roleNames.length) return { ok: false, message: 'Add at least one open role.' };
    const project = {
      id: uid(kind === 'room' ? 'rm' : 'p'),
      ownerId,
      kind,
      eventName,
      title,
      category,
      description,
      skills,
      roles: roleNames.map((name) => ({ id: uid('r'), name, open: true })),
      status: 'Ideation',
      deadline: String(input.deadline || ''),
      startsAt: String(input.startsAt || ''),
      endsAt: String(input.endsAt || ''),
      createdAt: new Date().toISOString(),
      team: [{ userId: ownerId, role: 'Project Lead' }],
      tasks: []
    };
    const db = getDB();
    db.projects.unshift(project);
    persist();
    return { ok: true, project };
  }

  function createRequest(input) {
    const db = getDB();
    const me = db.currentUserId;
    const project = db.projects.find((item) => item.id === input.projectId);
    if (!project) return { ok: false, message: 'That project is no longer available.' };
    const type = input.type === 'invite' ? 'invite' : 'join';
    const pitch = String(input.pitch || '').trim().slice(0, 280);
    const role = String(input.role || '').trim();
    if (pitch.length < 8) return { ok: false, message: 'Add a short pitch so they know why you fit.' };
    if (type === 'join' && project.ownerId === me) return { ok: false, message: 'You already lead this project.' };
    if (type === 'join' && project.team.some((member) => member.userId === me)) {
      return { ok: false, message: 'You are already on this team.' };
    }
    if (type === 'invite' && project.ownerId !== me) return { ok: false, message: 'Only the project lead can invite teammates.' };
    if (type === 'invite' && input.toUserId === me) return { ok: false, message: 'You cannot invite yourself.' };
    if (type === 'invite' && project.team.some((member) => member.userId === input.toUserId)) {
      return { ok: false, message: 'They are already on the team.' };
    }
    const slot = (project.roles || []).find((item) => item.open && item.name === role);
    if (!slot) return { ok: false, message: 'Pick an open role.' };
    const toUserId = type === 'join' ? project.ownerId : input.toUserId;
    const duplicate = db.requests.some((item) => {
      if (item.status !== 'pending' || item.projectId !== project.id) return false;
      if (type === 'join') return item.type === 'join' && item.fromUserId === me;
      return item.type === 'invite' && item.fromUserId === me && item.toUserId === toUserId;
    });
    if (duplicate) return { ok: false, message: 'A request for this project is already pending.' };
    const request = {
      id: uid('req'),
      type,
      fromUserId: me,
      toUserId,
      projectId: project.id,
      role: slot.name,
      pitch,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    db.requests.unshift(request);
    persist();
    pushRequest(request);
    const sender = userById(me);
    const senderName = sender ? sender.name : 'A student';
    pushNotification({
      userId: toUserId,
      kind: 'request',
      title: type === 'invite' ? 'New project invite' : 'New join request',
      body: senderName + (type === 'invite' ? ' invited you to ' : ' wants to join ') + project.title + ' (' + slot.name + ')',
      link: 'requests.html'
    });
    return { ok: true, request };
  }

  function respondRequest(id, decision) {
    const db = getDB();
    const request = db.requests.find((item) => item.id === id);
    if (!request || request.status !== 'pending') return { ok: false, message: 'This request is no longer pending.' };
    if (request.toUserId !== db.currentUserId) return { ok: false, message: 'You cannot respond to this request.' };
    const project = db.projects.find((item) => item.id === request.projectId);
    const actor = userById(db.currentUserId);
    const actorName = actor ? actor.name : 'Project lead';
    if (decision === 'rejected') {
      request.status = 'rejected';
      persist();
      pushRequest(request);
      pushNotification({
        userId: request.fromUserId,
        kind: 'rejected',
        title: 'Request declined',
        body: actorName + ' declined the request for ' + (project ? project.title : 'a project') + '.',
        link: 'requests.html'
      });
      return { ok: true, message: 'Request rejected.' };
    }
    if (!project) return { ok: false, message: 'That project no longer exists.' };
    const memberId = request.type === 'invite' ? request.toUserId : request.fromUserId;
    if (project.team.some((member) => member.userId === memberId)) {
      request.status = 'accepted';
      persist();
      pushRequest(request);
      return { ok: true, message: 'They are already on the team. Marked as accepted.' };
    }
    const slot = (project.roles || []).find((item) => item.open && item.name.toLowerCase() === request.role.toLowerCase());
    if (!slot) return { ok: false, message: 'That role is no longer open.' };
    slot.open = false;
    project.team.push({ userId: memberId, role: slot.name });
    request.status = 'accepted';
    persist();
    pushProject(project);
    pushRequest(request);
    pushNotification({
      userId: request.fromUserId,
      kind: 'accepted',
      title: 'Request accepted!',
      body: (request.type === 'invite' ? actorName + ' accepted your invite to ' : 'You joined ') + project.title + ' as ' + slot.name + '.',
      link: 'chat.html#' + project.id
    });
    const person = userById(memberId);
    const name = person ? person.name : 'Student';
    return { ok: true, message: name + ' joined ' + project.title + ' as ' + slot.name + '.' };
  }

  function removeRequest(id) {
    const db = getDB();
    const request = db.requests.find((item) => item.id === id);
    if (!request) return { ok: false, message: 'Request not found.' };
    if (request.fromUserId !== db.currentUserId || request.status !== 'pending') {
      return { ok: false, message: 'Only a pending request you sent can be withdrawn.' };
    }
    db.requests = db.requests.filter((item) => item.id !== id);
    persist();
    deleteRequestFromCloud(id);
    return { ok: true, message: 'Request withdrawn.' };
  }

  async function deleteProjectFromCloud(id) {
    if (typeof sb === 'undefined' || !id) return;
    try {
      await Promise.all([
        sb.from('requests').delete().eq('project_id', id),
        sb.from('projects').delete().eq('id', id)
      ]);
    } catch (err) { /* ignore network errors */ }
  }

  function deleteProject(projectId, actorId) {
    const db = getDB();
    const project = db.projects.find((item) => item.id === projectId);
    if (!project) return { ok: false, message: 'Project not found.' };
    if (project.ownerId !== actorId) return { ok: false, message: 'Only the project lead can delete this project.' };
    db.projects = db.projects.filter((item) => item.id !== projectId);
    db.requests = db.requests.filter((item) => item.projectId !== projectId);
    persist();
    deleteProjectFromCloud(projectId);
    return { ok: true, message: 'Project deleted.' };
  }

  function setProjectStatus(projectId, status, actorId) {
    const allowed = ['Ideation', 'In Progress', 'Completed'];
    if (allowed.indexOf(status) < 0) return { ok: false, message: 'Unknown status.' };
    const db = getDB();
    const project = db.projects.find((item) => item.id === projectId);
    if (!project) return { ok: false, message: 'Project not found.' };
    if (project.ownerId !== actorId) return { ok: false, message: 'Only the project lead can change status.' };
    project.status = status;
    persist();
    pushProject(project);
    return { ok: true };
  }

  function setMemberRole(projectId, memberId, role, actorId) {
    const clean = String(role || '').trim().replace(/\s+/g, ' ').slice(0, 32);
    if (!clean) return { ok: false, message: 'Role cannot be empty.' };
    const db = getDB();
    const project = db.projects.find((item) => item.id === projectId);
    if (!project) return { ok: false, message: 'Project not found.' };
    if (project.ownerId !== actorId) return { ok: false, message: 'Only the project lead can assign roles.' };
    const member = project.team.find((item) => item.userId === memberId);
    if (!member) return { ok: false, message: 'Teammate not found.' };
    member.role = clean;
    const slot = (project.roles || []).find((item) => item.open && item.name.toLowerCase() === clean.toLowerCase());
    if (slot) slot.open = false;
    persist();
    pushProject(project);
    return { ok: true };
  }

  function memberOf(project, actorId) {
    return project.ownerId === actorId || (project.team || []).some((member) => member.userId === actorId);
  }

  function addTask(projectId, text, actorId) {
    const clean = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 120);
    if (!clean) return { ok: false, message: 'Write a milestone first.' };
    const db = getDB();
    const project = db.projects.find((item) => item.id === projectId);
    if (!project) return { ok: false, message: 'Project not found.' };
    if (!memberOf(project, actorId)) return { ok: false, message: 'Join the team to add milestones.' };
    project.tasks = project.tasks || [];
    project.tasks.push({ id: uid('t'), text: clean, done: false });
    persist();
    pushProject(project);
    return { ok: true };
  }

  function toggleTask(projectId, taskId, actorId) {
    const db = getDB();
    const project = db.projects.find((item) => item.id === projectId);
    if (!project) return { ok: false, message: 'Project not found.' };
    if (!memberOf(project, actorId)) return { ok: false, message: 'Join the team to update milestones.' };
    const task = (project.tasks || []).find((item) => item.id === taskId);
    if (!task) return { ok: false, message: 'Milestone not found.' };
    task.done = !task.done;
    persist();
    pushProject(project);
    return { ok: true };
  }

  function pendingIncomingCount(userId) {
    const db = getDB();
    const id = userId || db.currentUserId;
    return db.requests.filter((item) => item.toUserId === id && item.status === 'pending').length;
  }

  function feedStats(user) {
    const projects = getDB().projects.filter((project) => project.kind !== 'room');
    const openProjects = projects.filter((project) => project.status !== 'Completed' && (project.roles || []).some((role) => role.open));
    const recruiting = projects.reduce((sum, project) => sum + (project.roles || []).filter((role) => role.open).length, 0);
    const avg = projects.length
      ? Math.round(projects.reduce((sum, project) => sum + calculateSkillMatch(user.skills, project.skills), 0) / projects.length)
      : 0;
    return { openProjects: openProjects.length, recruiting, avg };
  }

  function syncExternalUser(user) {
    const db = getDB();
    const email = String(user.email || '').trim().toLowerCase();
    let existing = db.users.find((u) => u.email.toLowerCase() === email);
    if (!existing) {
      existing = {
        id: user.id,
        name: user.name || 'Student',
        email,
        password: '',
        branch: '',
        year: '',
        college: '',
        status: 'Available for Hackathons',
        bio: '',
        github: '',
        linkedin: '',
        interests: [],
        skills: []
      };
      db.users.push(existing);
    }
    db.currentUserId = existing.id;
    persist();
    return existing;
  }

  async function pushProject(project) {
    if (typeof sb === 'undefined' || !project) return { ok: true };
    try {
      const { error } = await sb.from('projects').upsert({
        id: project.id,
        owner_id: project.ownerId,
        kind: project.kind || 'project',
        event_name: project.eventName || '',
        title: project.title,
        category: project.category,
        description: project.description,
        skills: project.skills || [],
        roles: project.roles || [],
        status: project.status || 'Ideation',
        deadline: project.deadline || '',
        starts_at: project.startsAt || '',
        ends_at: project.endsAt || '',
        created_at: project.createdAt || new Date().toISOString(),
        team: project.team || [],
        tasks: project.tasks || []
      });
      if (error) return { ok: false, message: error.message };
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err.message };
    }
  }

  async function pushRequest(request) {
    if (typeof sb === 'undefined' || !request) return { ok: true };
    try {
      const { error } = await sb.from('requests').upsert({
        id: request.id,
        type: request.type,
        from_user_id: request.fromUserId,
        to_user_id: request.toUserId,
        project_id: request.projectId,
        role: request.role,
        pitch: request.pitch,
        status: request.status || 'pending',
        created_at: request.createdAt || new Date().toISOString()
      });
      if (error) return { ok: false, message: error.message };
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err.message };
    }
  }

  async function deleteRequestFromCloud(id) {
    if (typeof sb === 'undefined' || !id) return;
    try {
      await sb.from('requests').delete().eq('id', id);
    } catch (err) { /* ignore network errors */ }
  }

  async function syncProfiles() {
    if (typeof sb === 'undefined') return false;
    try {
      const [
        { data: profiles, error: pErr },
        { data: cloudProjects, error: projErr },
        { data: cloudRequests, error: reqErr },
        { data: cloudMessages, error: msgErr },
        { data: cloudLikes, error: likeErr },
        { data: cloudFollows, error: followErr },
        { data: cloudPosts, error: postErr },
        { data: authData }
      ] = await Promise.all([
        sb.from('profiles').select('*'),
        sb.from('projects').select('*').order('created_at', { ascending: false }),
        sb.from('requests').select('*').order('created_at', { ascending: false }),
        sb.from('messages').select('*').order('created_at', { ascending: true }),
        sb.from('profile_likes').select('*'),
        sb.from('follows').select('*'),
        sb.from('posts').select('*').order('created_at', { ascending: false }).limit(50),
        sb.auth.getSession()
      ]);
      const db = getDB();
      db.messages = Array.isArray(db.messages) ? db.messages : [];
      db.notifications = Array.isArray(db.notifications) ? db.notifications : [];
      db.likes = Array.isArray(db.likes) ? db.likes : [];
      db.follows = Array.isArray(db.follows) ? db.follows : [];
      db.posts = Array.isArray(db.posts) ? db.posts : [];
      if (!pErr && Array.isArray(profiles)) {
        profiles.forEach((p) => {
          const email = String(p.email || '').trim().toLowerCase();
          let existing = db.users.find((u) => u.id === p.id || (email && u.email.toLowerCase() === email));
          if (!existing) {
            existing = {
              id: p.id,
              name: p.name || 'Student',
              email,
              password: '',
              branch: p.branch || '',
              year: p.year || '',
              college: p.college || '',
              status: p.status || 'Available for Hackathons',
              bio: p.bio || '',
              github: p.github || '',
              linkedin: p.linkedin || '',
              interests: Array.isArray(p.interests) ? p.interests : [],
              skills: Array.isArray(p.skills) ? p.skills : []
            };
            db.users.push(existing);
          } else {
            existing.name = p.name || existing.name;
            existing.branch = p.branch || '';
            existing.year = p.year || '';
            existing.college = p.college || existing.college || '';
            existing.status = p.status || existing.status || 'Available for Hackathons';
            existing.bio = p.bio || '';
            existing.github = p.github || '';
            existing.linkedin = p.linkedin || '';
            existing.interests = Array.isArray(p.interests) ? p.interests : [];
            existing.skills = Array.isArray(p.skills) ? p.skills : [];
          }
        });
      }
      if (!likeErr && Array.isArray(cloudLikes)) {
        db.likes = cloudLikes.map((l) => ({
          fromUserId: l.from_user_id,
          toUserId: l.to_user_id,
          createdAt: l.created_at
        }));
      }
      if (!followErr && Array.isArray(cloudFollows)) {
        db.follows = cloudFollows.map((f) => ({
          followerId: f.follower_id,
          followingId: f.following_id,
          createdAt: f.created_at
        }));
      }
      if (!projErr && Array.isArray(cloudProjects)) {
        cloudProjects.forEach((cp) => {
          const mapped = {
            id: cp.id,
            ownerId: cp.owner_id,
            kind: cp.kind || 'project',
            eventName: cp.event_name || '',
            title: cp.title,
            category: cp.category,
            description: cp.description,
            skills: Array.isArray(cp.skills) ? cp.skills : [],
            roles: Array.isArray(cp.roles) ? cp.roles : [],
            status: cp.status || 'Ideation',
            deadline: cp.deadline || '',
            startsAt: cp.starts_at || '',
            endsAt: cp.ends_at || '',
            createdAt: cp.created_at,
            team: Array.isArray(cp.team) ? cp.team : [],
            tasks: Array.isArray(cp.tasks) ? cp.tasks : []
          };
          const idx = db.projects.findIndex((item) => item.id === cp.id);
          if (idx >= 0) db.projects[idx] = mapped;
          else db.projects.unshift(mapped);
        });
      }
      if (!reqErr && Array.isArray(cloudRequests)) {
        cloudRequests.forEach((cr) => {
          const mapped = {
            id: cr.id,
            type: cr.type,
            fromUserId: cr.from_user_id,
            toUserId: cr.to_user_id,
            projectId: cr.project_id,
            role: cr.role,
            pitch: cr.pitch,
            status: cr.status || 'pending',
            createdAt: cr.created_at
          };
          const idx = db.requests.findIndex((item) => item.id === cr.id);
          if (idx >= 0) db.requests[idx] = mapped;
          else db.requests.unshift(mapped);
        });
      }
      if (!msgErr && Array.isArray(cloudMessages)) {
        cloudMessages.forEach((cm) => {
          const mapped = {
            id: cm.id,
            projectId: cm.project_id,
            userId: cm.user_id,
            userName: cm.user_name,
            text: cm.text,
            fileName: cm.file_name || '',
            fileType: cm.file_type || '',
            fileSize: cm.file_size || 0,
            fileUrl: cm.file_url || '',
            createdAt: cm.created_at
          };
          const idx = db.messages.findIndex((m) => m.id === cm.id);
          if (idx >= 0) db.messages[idx] = mapped;
          else db.messages.push(mapped);
        });
      }
      if (!postErr && Array.isArray(cloudPosts)) {
        cloudPosts.forEach((cp) => {
          const mapped = {
            id: cp.id,
            userId: cp.user_id,
            userName: cp.user_name,
            userCollege: cp.user_college || '',
            caption: cp.caption || '',
            imageUrl: cp.image_url || '',
            tag: cp.tag || '',
            likedBy: Array.isArray(cp.liked_by) ? cp.liked_by : [],
            createdAt: cp.created_at
          };
          const idx = db.posts.findIndex((p) => p.id === cp.id);
          if (idx >= 0) db.posts[idx] = mapped;
          else db.posts.unshift(mapped);
        });
      }
      if (authData && authData.session && authData.session.user) {
        const u = authData.session.user;
        const name = u.user_metadata?.name || (u.email || '').split('@')[0];
        syncExternalUser({ id: u.id, name, email: u.email });
        const { data: cloudNotifs, error: nErr } = await sb
          .from('notifications')
          .select('*')
          .eq('user_id', u.id)
          .order('created_at', { ascending: false })
          .limit(30);
        if (!nErr && Array.isArray(cloudNotifs)) {
          cloudNotifs.forEach((cn) => {
            const mapped = {
              id: cn.id,
              userId: cn.user_id,
              kind: cn.kind,
              title: cn.title,
              body: cn.body,
              link: cn.link,
              read: !!cn.read,
              createdAt: cn.created_at
            };
            const idx = db.notifications.findIndex((n) => n.id === cn.id);
            if (idx >= 0) db.notifications[idx] = mapped;
            else db.notifications.push(mapped);
          });
        }
      } else {
        logout();
        window.location.href = 'login.html';
        return false;
      }
      persist();
      return true;
    } catch (err) {
      return false;
    }
  }

  function getMessages(projectId) {
    const db = getDB();
    return (db.messages || [])
      .filter((m) => m.projectId === projectId)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }

  async function sendMessage(projectId, text, user, fileMeta) {
    const clean = String(text || '').trim().slice(0, 400);
    const hasFile = fileMeta && fileMeta.fileUrl;
    if (!clean && !hasFile) return { ok: false, message: 'Write a message or attach a file first.' };
    const db = getDB();
    const project = db.projects.find((p) => p.id === projectId);
    if (!project || !memberOf(project, user.id)) {
      return { ok: false, message: 'Join this team to post in chat.' };
    }
    const msg = {
      id: uid('msg'),
      projectId,
      userId: user.id,
      userName: user.name || 'Teammate',
      text: clean,
      fileName: hasFile ? String(fileMeta.fileName || 'attachment').slice(0, 120) : '',
      fileType: hasFile ? String(fileMeta.fileType || '') : '',
      fileSize: hasFile ? Number(fileMeta.fileSize || 0) : 0,
      fileUrl: hasFile ? String(fileMeta.fileUrl) : '',
      createdAt: new Date().toISOString()
    };
    db.messages = db.messages || [];
    db.messages.push(msg);
    persist();

    if (typeof sb !== 'undefined') {
      try {
        const { error } = await sb.from('messages').insert({
          id: msg.id,
          project_id: msg.projectId,
          user_id: msg.userId,
          user_name: msg.userName,
          text: msg.text,
          file_name: msg.fileName,
          file_type: msg.fileType,
          file_size: msg.fileSize,
          file_url: msg.fileUrl,
          created_at: msg.createdAt
        });
        if (error) return { ok: false, message: error.message };
      } catch (err) {
        return { ok: false, message: err.message };
      }
    }
    const recipients = new Set([project.ownerId, ...(project.team || []).map((m) => m.userId)]);
    recipients.delete(user.id);
    const previewBody = (user.name || 'Teammate') + ': ' + (clean || ('Shared file ' + msg.fileName));
    recipients.forEach((recipientId) => {
      pushNotification({
        userId: recipientId,
        kind: 'chat',
        title: project.title,
        body: previewBody,
        link: 'chat.html#' + project.id
      });
    });
    return { ok: true, msg };
  }

  async function pushNotification(input) {
    if (!input || !input.userId) return;
    const db = getDB();
    const ntf = {
      id: uid('ntf'),
      userId: input.userId,
      kind: input.kind || 'request',
      title: String(input.title || 'Notification').slice(0, 80),
      body: String(input.body || '').slice(0, 180),
      link: String(input.link || 'requests.html'),
      read: false,
      createdAt: new Date().toISOString()
    };
    if (ntf.userId === db.currentUserId) {
      db.notifications = db.notifications || [];
      db.notifications.unshift(ntf);
      persist();
    }
    if (typeof sb !== 'undefined') {
      try {
        await sb.from('notifications').insert({
          id: ntf.id,
          user_id: ntf.userId,
          kind: ntf.kind,
          title: ntf.title,
          body: ntf.body,
          link: ntf.link,
          read: false,
          created_at: ntf.createdAt
        });
      } catch (err) { /* ignore network errors */ }
    }
  }

  function getNotifications(userId) {
    const db = getDB();
    const id = userId || db.currentUserId;
    return (db.notifications || [])
      .filter((n) => n.userId === id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function unreadNotificationCount(userId) {
    return getNotifications(userId).filter((n) => !n.read).length;
  }

  function unreadChatCount(userId) {
    return getNotifications(userId).filter((n) => !n.read && n.kind === 'chat').length;
  }

  function markNotificationRead(id) {
    const db = getDB();
    const item = (db.notifications || []).find((n) => n.id === id);
    if (!item || item.read) return;
    item.read = true;
    persist();
    if (typeof sb !== 'undefined') {
      sb.from('notifications').update({ read: true }).eq('id', id).then(() => {}).catch(() => {});
    }
  }

  function markAllNotificationsRead(userId) {
    const db = getDB();
    const id = userId || db.currentUserId;
    let changed = false;
    (db.notifications || []).forEach((n) => {
      if (n.userId === id && !n.read) {
        n.read = true;
        changed = true;
      }
    });
    if (changed) {
      persist();
      if (typeof sb !== 'undefined') {
        sb.from('notifications').update({ read: true }).eq('user_id', id).eq('read', false).then(() => {}).catch(() => {});
      }
    }
  }

  function markChatNotificationsRead(projectId, userId) {
    const db = getDB();
    const id = userId || db.currentUserId;
    const targetLink = 'chat.html#' + projectId;
    const ids = [];
    (db.notifications || []).forEach((n) => {
      if (n.userId === id && !n.read && n.kind === 'chat' && n.link === targetLink) {
        n.read = true;
        ids.push(n.id);
      }
    });
    if (ids.length) {
      persist();
      if (typeof sb !== 'undefined') {
        sb.from('notifications').update({ read: true }).in('id', ids).then(() => {}).catch(() => {});
      }
    }
  }

  function subscribeNotifications(onNotify) {
    if (typeof sb === 'undefined') return null;
    try {
      const me = getCurrentUser();
      if (!me) return null;
      const channel = sb
        .channel('skillsync-live-notifs')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
          const cn = payload.new;
          if (!cn) return;
          const current = getCurrentUser();
          if (!current || cn.user_id !== current.id) return;
          const db = getDB();
          db.notifications = db.notifications || [];
          if (!db.notifications.some((n) => n.id === cn.id)) {
            const mapped = {
              id: cn.id,
              userId: cn.user_id,
              kind: cn.kind,
              title: cn.title,
              body: cn.body,
              link: cn.link,
              read: !!cn.read,
              createdAt: cn.created_at
            };
            db.notifications.unshift(mapped);
            persist();
            if (typeof onNotify === 'function') onNotify(mapped);
          }
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, (payload) => {
          const cr = payload.new;
          const db = getDB();
          if (payload.eventType === 'DELETE' && payload.old) {
            db.requests = db.requests.filter((r) => r.id !== payload.old.id);
            persist();
            if (typeof onNotify === 'function') onNotify(null);
            return;
          }
          if (!cr) return;
          const mapped = {
            id: cr.id,
            type: cr.type,
            fromUserId: cr.from_user_id,
            toUserId: cr.to_user_id,
            projectId: cr.project_id,
            role: cr.role,
            pitch: cr.pitch,
            status: cr.status || 'pending',
            createdAt: cr.created_at
          };
          const idx = db.requests.findIndex((r) => r.id === cr.id);
          if (idx >= 0) db.requests[idx] = mapped;
          else db.requests.unshift(mapped);
          persist();
          if (typeof onNotify === 'function') onNotify(null);
        })
        .subscribe();
      return channel;
    } catch (err) {
      return null;
    }
  }

  function subscribeMessages(onNewMessage) {
    if (typeof sb === 'undefined') return null;
    try {
      const channel = sb
        .channel('skillsync-chat')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
          const cm = payload.new;
          if (!cm) return;
          const db = getDB();
          db.messages = db.messages || [];
          if (!db.messages.some((m) => m.id === cm.id)) {
            const mapped = {
              id: cm.id,
              projectId: cm.project_id,
              userId: cm.user_id,
              userName: cm.user_name,
              text: cm.text,
              fileName: cm.file_name || '',
              fileType: cm.file_type || '',
              fileSize: cm.file_size || 0,
              fileUrl: cm.file_url || '',
              createdAt: cm.created_at
            };
            db.messages.push(mapped);
            persist();
            if (typeof onNewMessage === 'function') onNewMessage(mapped);
          }
        })
        .subscribe();
      return channel;
    } catch (err) {
      return null;
    }
  }

  function getLikeStats(userId) {
    const db = getDB();
    const likes = Array.isArray(db.likes) ? db.likes : [];
    const me = db.currentUserId;
    const count = likes.filter((l) => l.toUserId === userId).length;
    const likedByMe = !!me && likes.some((l) => l.fromUserId === me && l.toUserId === userId);
    return { count, likedByMe };
  }

  async function toggleLike(toUserId) {
    const db = getDB();
    const me = getCurrentUser();
    if (!me) return { ok: false, message: 'Sign in first.' };
    if (!toUserId || toUserId === me.id) return { ok: false, message: 'You cannot like your own profile.' };
    db.likes = Array.isArray(db.likes) ? db.likes : [];
    const idx = db.likes.findIndex((l) => l.fromUserId === me.id && l.toUserId === toUserId);
    let liked = false;
    if (idx >= 0) {
      db.likes.splice(idx, 1);
      persist();
      if (typeof sb !== 'undefined') {
        try {
          await sb.from('profile_likes').delete().match({ from_user_id: me.id, to_user_id: toUserId });
        } catch (err) { /* ignore */ }
      }
    } else {
      liked = true;
      const entry = { fromUserId: me.id, toUserId, createdAt: new Date().toISOString() };
      db.likes.push(entry);
      persist();
      if (typeof sb !== 'undefined') {
        try {
          const { error } = await sb.from('profile_likes').insert({
            from_user_id: me.id,
            to_user_id: toUserId,
            created_at: entry.createdAt
          });
          if (error) return { ok: false, message: error.message };
        } catch (err) {
          return { ok: false, message: err.message };
        }
      }
      pushNotification({
        userId: toUserId,
        kind: 'like',
        title: 'Profile appreciated!',
        body: me.name + ' liked your profile.',
        link: 'leaderboard.html'
      });
    }
    return { ok: true, liked, stats: getLikeStats(toUserId) };
  }

  function getLeaderboard() {
    const db = getDB();
    return (db.users || []).map((user) => {
      const userProjects = (db.projects || []).filter((p) => memberOf(p, user.id));
      const completedProjects = userProjects.filter((p) => p.status === 'Completed').length;
      const activeProjects = userProjects.filter((p) => p.status !== 'Completed').length;
      const completedTasks = userProjects.reduce((sum, p) => {
        return sum + (p.tasks || []).filter((t) => t.done).length;
      }, 0);
      const likes = getLikeStats(user.id).count;
      const score = (completedProjects * 50) + (activeProjects * 20) + (completedTasks * 10) + (likes * 5);
      return { user, completedProjects, activeProjects, completedTasks, likes, score };
    }).sort((a, b) => b.score - a.score || b.completedTasks - a.completedTasks || b.likes - a.likes);
  }

  function getPosts() {
    const db = getDB();
    return (Array.isArray(db.posts) ? db.posts : [])
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async function createPost(input, user) {
    const caption = String(input.caption || '').trim().slice(0, 600);
    const imageUrl = String(input.imageUrl || '');
    const tag = String(input.tag || '').trim().slice(0, 60);
    if (caption.length < 4 && !imageUrl) {
      return { ok: false, message: 'Write a short update or attach a photo first.' };
    }
    const post = {
      id: uid('post'),
      userId: user.id,
      userName: user.name || 'Student',
      userCollege: user.college || '',
      caption,
      imageUrl,
      tag,
      likedBy: [],
      createdAt: new Date().toISOString()
    };
    const db = getDB();
    db.posts = Array.isArray(db.posts) ? db.posts : [];
    db.posts.unshift(post);
    persist();
    if (typeof sb !== 'undefined') {
      try {
        const { error } = await sb.from('posts').insert({
          id: post.id,
          user_id: post.userId,
          user_name: post.userName,
          user_college: post.userCollege,
          caption: post.caption,
          image_url: post.imageUrl,
          tag: post.tag,
          liked_by: [],
          created_at: post.createdAt
        });
        if (error) return { ok: false, message: error.message };
      } catch (err) {
        return { ok: false, message: err.message };
      }
    }
    return { ok: true, post };
  }

  async function togglePostLike(postId, userId) {
    const db = getDB();
    const post = (db.posts || []).find((p) => p.id === postId);
    if (!post) return { ok: false };
    post.likedBy = Array.isArray(post.likedBy) ? post.likedBy : [];
    const idx = post.likedBy.indexOf(userId);
    if (idx >= 0) post.likedBy.splice(idx, 1);
    else post.likedBy.push(userId);
    persist();
    if (typeof sb !== 'undefined') {
      try {
        await sb.from('posts').update({ liked_by: post.likedBy }).eq('id', postId);
      } catch (err) { /* ignore */ }
    }
    return { ok: true, post };
  }

  async function uploadAttachment(file, bucket) {
    if (!file) return { ok: false, message: 'No file selected.' };
    if (typeof sb !== 'undefined') {
      try {
        const safeName = Date.now() + '_' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const { error } = await sb.storage.from(bucket).upload(safeName, file, { upsert: true });
        if (!error) {
          const { data } = sb.storage.from(bucket).getPublicUrl(safeName);
          if (data && data.publicUrl) return { ok: true, url: data.publicUrl };
        }
      } catch (err) { /* fall back to inline encoding */ }
    }
    if (file.size > 1500000) {
      return { ok: false, message: 'File exceeds 1.5 MB inline limit (create Supabase Storage bucket "' + bucket + '" for larger files).' };
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ ok: true, url: String(reader.result || '') });
      reader.onerror = () => resolve({ ok: false, message: 'Could not read file.' });
      reader.readAsDataURL(file);
    });
  }

  function getActiveHackathonTimers(userId) {
    const db = getDB();
    const id = userId || db.currentUserId;
    if (!id) return [];
    const now = Date.now();
    return (db.projects || []).filter((p) => {
      if (p.kind !== 'room' || p.status === 'Completed' || !memberOf(p, id)) return false;
      if (!p.startsAt && !p.endsAt) return false;
      const endMs = p.endsAt ? new Date(p.endsAt).getTime() : 0;
      if (endMs && endMs + 3600000 < now) return false; // Hide >1h after ending
      return true;
    }).sort((a, b) => {
      const aT = new Date(a.endsAt || a.startsAt).getTime();
      const bT = new Date(b.endsAt || b.startsAt).getTime();
      return aT - bT;
    });
  }

  function getUserActivity(userId) {
    const db = getDB();
    const enrolled = (db.projects || []).filter((p) => memberOf(p, userId));
    const rooms = enrolled.filter((p) => p.kind === 'room');
    const projects = enrolled.filter((p) => p.kind !== 'room');
    const posts = getPosts().filter((post) => post.userId === userId);
    return { rooms, projects, posts };
  }

  function getFollowStats(userId) {
    const db = getDB();
    const follows = Array.isArray(db.follows) ? db.follows : [];
    const me = db.currentUserId;
    const followersCount = follows.filter((f) => f.followingId === userId).length;
    const followingCount = follows.filter((f) => f.followerId === userId).length;
    const followedByMe = !!me && follows.some((f) => f.followerId === me && f.followingId === userId);
    const followsMe = !!me && follows.some((f) => f.followerId === userId && f.followingId === me);
    return { followersCount, followingCount, followedByMe, followsMe, isMutual: followedByMe && followsMe };
  }

  function getConnections(userId) {
    const db = getDB();
    const id = userId || db.currentUserId;
    const follows = Array.isArray(db.follows) ? db.follows : [];
    const followers = follows
      .filter((f) => f.followingId === id)
      .map((f) => userById(f.followerId))
      .filter(Boolean);
    const following = follows
      .filter((f) => f.followerId === id)
      .map((f) => userById(f.followingId))
      .filter(Boolean);
    return { followers, following };
  }

  async function toggleFollow(targetUserId) {
    const db = getDB();
    const me = getCurrentUser();
    if (!me) return { ok: false, message: 'Sign in first.' };
    if (!targetUserId || targetUserId === me.id) return { ok: false, message: 'You cannot follow yourself.' };
    db.follows = Array.isArray(db.follows) ? db.follows : [];
    const idx = db.follows.findIndex((f) => f.followerId === me.id && f.followingId === targetUserId);
    let following = false;
    if (idx >= 0) {
      db.follows.splice(idx, 1);
      persist();
      if (typeof sb !== 'undefined') {
        try {
          await sb.from('follows').delete().match({ follower_id: me.id, following_id: targetUserId });
        } catch (err) { /* ignore */ }
      }
    } else {
      following = true;
      const entry = { followerId: me.id, followingId: targetUserId, createdAt: new Date().toISOString() };
      db.follows.push(entry);
      persist();
      if (typeof sb !== 'undefined') {
        try {
          const { error } = await sb.from('follows').insert({
            follower_id: me.id,
            following_id: targetUserId,
            created_at: entry.createdAt
          });
          if (error) return { ok: false, message: error.message };
        } catch (err) {
          return { ok: false, message: err.message };
        }
      }
      const stats = getFollowStats(targetUserId);
      pushNotification({
        userId: targetUserId,
        kind: 'follow',
        title: stats.isMutual ? 'Mutual connection!' : 'New follower',
        body: me.name + (stats.isMutual ? ' followed you back — Mutual squad!' : ' started following you.'),
        link: 'find-teammates.html'
      });
    }
    return { ok: true, following, stats: getFollowStats(targetUserId) };
  }

  async function saveProfileToSupabase(user) {
    if (typeof sb === 'undefined') return { ok: true };
    const { data: authData } = await sb.auth.getSession();
    if (!authData || !authData.session || !authData.session.user) return { ok: true };
    const { error } = await sb.from('profiles').upsert({
      id: authData.session.user.id,
      name: user.name,
      email: user.email,
      branch: user.branch || '',
      year: user.year || '',
      college: user.college || '',
      status: user.status || 'Available for Hackathons',
      bio: user.bio || '',
      github: user.github || '',
      linkedin: user.linkedin || '',
      skills: user.skills || [],
      interests: user.interests || []
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  return {
    getDB,
    getCurrentUser,
    userById,
    requireAuth,
    login,
    signup,
    logout,
    syncExternalUser,
    syncProfiles,
    saveProfileToSupabase,
    pushProject,
    pushRequest,
    updateCurrentUser,
    calculateSkillMatch,
    createProject,
    createRequest,
    respondRequest,
    removeRequest,
    setProjectStatus,
    deleteProject,
    setMemberRole,
    addTask,
    toggleTask,
    getMessages,
    sendMessage,
    subscribeMessages,
    getNotifications,
    unreadNotificationCount,
    unreadChatCount,
    markNotificationRead,
    markAllNotificationsRead,
    markChatNotificationsRead,
    subscribeNotifications,
    getLikeStats,
    toggleLike,
    getFollowStats,
    getConnections,
    toggleFollow,
    getLeaderboard,
    getPosts,
    createPost,
    togglePostLike,
    uploadAttachment,
    getActiveHackathonTimers,
    getUserActivity,
    pushNotification,
    pendingIncomingCount,
    feedStats
  };
})();
