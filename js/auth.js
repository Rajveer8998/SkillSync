/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const card = document.getElementById('auth-card');
  const formIn = document.getElementById('form-in');
  const formUp = document.getElementById('form-up');
  const sub = document.getElementById('auth-sub');

  function shake() {
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
  }

  function setTab(name) {
    const signIn = name === 'in';
    formIn.hidden = !signIn;
    formUp.hidden = signIn;
    document.getElementById('tab-in').classList.toggle('active', signIn);
    document.getElementById('tab-up').classList.toggle('active', !signIn);
    document.getElementById('tab-in').setAttribute('aria-selected', signIn ? 'true' : 'false');
    document.getElementById('tab-up').setAttribute('aria-selected', signIn ? 'false' : 'true');
    sub.textContent = signIn
      ? 'Sign in to the campus feed, or create an account and set your skills.'
      : 'New accounts go straight to skill setup so match scores can light up.';
  }

  document.querySelectorAll('[data-auth-tab]').forEach((button) => {
    button.addEventListener('click', () => setTab(button.getAttribute('data-auth-tab')));
  });

  card.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-toggle]');
    if (!toggle) return;
    const input = document.getElementById(toggle.getAttribute('data-toggle'));
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.textContent = show ? 'Hide' : 'Show';
  });

  formIn.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = document.getElementById('in-email').value.trim();
    const password = document.getElementById('in-password').value;

    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      shake();
      UI.toast(error.message, 'error');
      return;
    }

    const name = data.user.user_metadata?.name || email.split('@')[0];
    SkillSync.syncExternalUser({ id: data.user.id, name, email: data.user.email });
    await SkillSync.syncProfiles();
    UI.flash('Welcome back, ' + name + '.');
    window.location.href = 'find-projects.html';
  });

  formUp.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = document.getElementById('up-name').value.trim();
    const email = document.getElementById('up-email').value.trim();
    const password = document.getElementById('up-password').value;

    if (name.length < 2) {
      shake();
      UI.toast('Add your name to create the account.', 'error');
      return;
    }

    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { name } }
    });
    if (error) {
      shake();
      UI.toast(error.message, 'error');
      return;
    }

    if (data.user) {
      await sb.from('profiles').upsert({
        id: data.user.id,
        name,
        email: data.user.email
      });
      SkillSync.syncExternalUser({ id: data.user.id, name, email: data.user.email });
    }

    UI.flash('Account created. Add your skills so match scores light up.');
    window.location.href = 'skills.html?edit=1';
  });

  const note = document.getElementById('session-note');
  sb.auth.getSession().then(({ data }) => {
    if (data && data.session && data.session.user) {
      const u = data.session.user;
      const name = u.user_metadata?.name || (u.email || '').split('@')[0];
      const synced = SkillSync.syncExternalUser({ id: u.id, name, email: u.email });
      note.hidden = false;
      document.getElementById('session-copy').textContent = 'You’re signed in as ' + synced.name + '.';
    } else {
      SkillSync.logout();
      note.hidden = true;
    }
  });
  document.getElementById('session-out').addEventListener('click', async () => {
    await sb.auth.signOut();
    SkillSync.logout();
    note.hidden = true;
    UI.toast('Signed out.', 'info');
  });

  UI.icons();
})();
