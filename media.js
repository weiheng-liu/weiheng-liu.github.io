(() => {
  const dialog = document.querySelector('.media-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const content = dialog.querySelector('.dialog-content');
  const caption = dialog.querySelector('#media-caption');
  const previews = [...document.querySelectorAll('.publication-media video')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  let opener;

  function syncPreviews() {
    previews.forEach(video => {
      if (reducedMotion.matches || dialog.open || document.hidden || !visible.has(video)) video.pause();
      else video.play().catch(() => {});
    });
  }

  reducedMotion.addEventListener('change', syncPreviews);
  document.addEventListener('visibilitychange', syncPreviews);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
      });
      syncPreviews();
    }, { threshold: 0.1 });
    previews.forEach(video => observer.observe(video));
  } else {
    previews.forEach(video => visible.add(video));
  }
  syncPreviews();

  document.querySelectorAll('[data-media]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      const isVideo = link.dataset.media === 'video';
      const media = document.createElement(isVideo ? 'video' : 'img');
      caption.textContent = link.dataset.caption;
      if (isVideo) {
        media.controls = true;
        media.autoplay = true;
        media.muted = true;
        media.loop = true;
        media.playsInline = true;
        media.setAttribute('aria-label', `${link.dataset.caption} demonstration`);
      } else media.alt = link.querySelector('img').alt;
      media.src = link.href;
      content.replaceChildren(media);
      dialog.showModal();
      syncPreviews();
      if (isVideo) media.play().catch(() => {});
    });
  });

  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  // A drag starting inside the media must not accidentally dismiss the viewer.
  let backdropPress = false;
  function onBackdrop(event) {
    const rect = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom);
  }
  dialog.addEventListener('pointerdown', event => { backdropPress = onBackdrop(event); });
  dialog.addEventListener('click', event => {
    if (backdropPress && onBackdrop(event)) dialog.close();
    backdropPress = false;
  });
  dialog.addEventListener('close', () => {
    content.querySelector('video')?.pause();
    content.replaceChildren();
    syncPreviews();
    opener?.focus({ preventScroll: true });
  });
})();
