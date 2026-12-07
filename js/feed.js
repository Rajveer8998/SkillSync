/* MATRIX--Rajveer8998 | https://github.com/Rajveer8998 */
(() => {
  const me = SkillSync.getCurrentUser();
  if (!me) return;

  const form = document.getElementById('post-form');
  const captionInput = document.getElementById('post-caption');
  const tagInput = document.getElementById('post-tag');
  const photoInput = document.getElementById('post-photo');
  const photoName = document.getElementById('photo-name');
  const previewWrap = document.getElementById('photo-preview-wrap');
  const filterSelect = document.getElementById('feed-filter');
  const listEl = document.getElementById('feed-list');
  let compressedDataUrl = '';
  let selectedFile = null;

  function compressImage(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 1080;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = () => resolve(String(reader.result || ''));
        img.src = String(reader.result || '');
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  }

  document.getElementById('pick-photo').addEventListener('click', () => photoInput.click());

  photoInput.addEventListener('change', async () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) return;
    selectedFile = file;
    photoName.textContent = file.name;
    compressedDataUrl = await compressImage(file);
    previewWrap.hidden = false;
    previewWrap.innerHTML = '<div style="position:relative"><img class="post-photo" src="' + UI.escape(compressedDataUrl) + '" alt="Selected achievement photo" /><button type="button" class="btn btn-ghost btn-sm mt-2" id="remove-photo">Remove photo</button></div>';
  });

  previewWrap.addEventListener('click', (event) => {
    if (event.target.id === 'remove-photo') {
      selectedFile = null;
      compressedDataUrl = '';
      photoInput.value = '';
      photoName.textContent = 'Certificate or demo photo';
      previewWrap.hidden = true;
      previewWrap.innerHTML = '';
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const user = SkillSync.getCurrentUser();
    let imageUrl = compressedDataUrl;
    if (selectedFile && typeof sb !== 'undefined') {
      const safeName = Date.now() + '_' + selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      try {
        const { error } = await sb.storage.from('feed-photos').upload(safeName, selectedFile, { upsert: true });
        if (!error) {
          const { data } = sb.storage.from('feed-photos').getPublicUrl(safeName);
          if (data && data.publicUrl) imageUrl = data.publicUrl;
        }
      } catch (e) { /* use compressed Data URL fallback */ }
    }

    const res = await SkillSync.createPost({
      caption: captionInput.value,
      tag: tagInput.value,
      imageUrl
    }, user);

    if (!res.ok) {
      UI.toast(res.message, 'error');
      return;
    }
    captionInput.value = '';
    tagInput.value = '';
    selectedFile = null;
    compressedDataUrl = '';
    photoInput.value = '';
    photoName.textContent = 'Certificate or demo photo';
    previewWrap.hidden = true;
    previewWrap.innerHTML = '';
    UI.toast('Achievement post published!', 'success');
    render();
  });

  function render() {
    const user = SkillSync.getCurrentUser();
    const filter = filterSelect.value;
    let posts = SkillSync.getPosts();
    if (filter === 'mine-college') {
      posts = posts.filter((p) => user.college && p.userCollege && p.userCollege.toLowerCase() === user.college.toLowerCase());
    } else if (filter === 'my-posts') {
      posts = posts.filter((p) => p.userId === user.id);
    }

    if (!posts.length) {
      listEl.innerHTML = UI.emptyState({
        icon: 'newspaper',
        title: 'No posts in this feed yet',
        text: 'Share your latest hackathon photo, certificate, or prototype demo above to inspire trust!'
      });
      UI.icons();
      return;
    }

    listEl.innerHTML = posts.map((post) => {
      const liked = (post.likedBy || []).includes(user.id);
      const count = (post.likedBy || []).length;
      const author = SkillSync.userById(post.userId);
      const college = (author && author.college) || post.userCollege || '';
      return [
        '<article class="panel glass spotlight post-card">',
        '<div class="between start">',
        '<button type="button" class="row profile-link" data-view-profile="' + UI.escape(post.userId) + '">',
        UI.avatar(post.userName, 42),
        '<div><div class="row wrap"><strong>' + UI.escape(post.userName) + '</strong>' + UI.mutualBadge(post.userId) + '</div><div class="faint tiny">' + UI.escape([college, UI.timeAgo(post.createdAt)].filter(Boolean).join(' · ')) + '</div></div>',
        '</button>',
        post.tag ? '<span class="badge badge-indigo">' + UI.escape(post.tag) + '</span>' : '',
        '</div>',
        post.caption ? '<p class="mt-3" style="white-space:pre-line">' + UI.escape(post.caption) + '</p>' : '',
        post.imageUrl ? '<img class="post-photo" src="' + UI.escape(post.imageUrl) + '" alt="Achievement photo" loading="lazy" />' : '',
        '<div class="between mt-3">',
        '<button type="button" class="like-btn' + (liked ? ' liked' : '') + '" data-post-like="' + UI.escape(post.id) + '"><i data-lucide="heart"></i><span>' + count + ' Applause</span></button>',
        '<button type="button" class="btn btn-ghost btn-sm" data-view-profile="' + UI.escape(post.userId) + '">View Profile</button>',
        '</div>',
        '</article>'
      ].join('');
    }).join('');
    UI.icons();
  }

  listEl.addEventListener('click', async (event) => {
    const likeBtn = event.target.closest('[data-post-like]');
    if (!likeBtn) return;
    await SkillSync.togglePostLike(likeBtn.getAttribute('data-post-like'), SkillSync.getCurrentUser().id);
    render();
  });

  filterSelect.addEventListener('change', render);

  render();

  SkillSync.syncProfiles().then((updated) => {
    if (!updated) return;
    render();
    UI.syncChrome();
  });
})();
