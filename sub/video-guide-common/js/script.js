(() => {
  const social = document.querySelector('[data-video-posts]');
  if (!social) return;

  const film = document.body.classList.contains('video-guide--film');
  const channel = social.dataset.linkKind === 'channel';
  const videoId = /^[\w-]{11}$/;
  const posts = [
    {
      value: social.dataset.youtubePost,
      label: channel ? 'YouTube 채널 새 탭에서 보기' : film ? 'YouTube 영상 새 탭에서 보기' : 'YouTube Shorts 게시물 새 탭에서 보기',
      valid: url => {
        if (film && url.hostname === 'youtu.be') return videoId.test(url.pathname.slice(1));
        if (!['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname)) return false;
        if (channel) return /^\/@[\w.-]+\/?$/.test(url.pathname);
        if (film) return url.pathname === '/watch' && videoId.test(url.searchParams.get('v') || '');
        return /^\/shorts\/[\w-]{11}\/?$/.test(url.pathname);
      },
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22.5 7a3 3 0 0 0-2.1-2.1C18.6 4.4 12 4.4 12 4.4s-6.6 0-8.4.5A3 3 0 0 0 1.5 7 30 30 0 0 0 1 12a30 30 0 0 0 .5 5 3 3 0 0 0 2.1 2.1c1.8.5 8.4.5 8.4.5s6.6 0 8.4-.5a3 3 0 0 0 2.1-2.1 30 30 0 0 0 .5-5 30 30 0 0 0-.5-5ZM10 15.5v-7l6 3.5Z"/></svg>',
    },
    {
      value: social.dataset.instagramPost,
      label: channel ? 'Instagram 프로필 새 탭에서 보기' : film ? 'Instagram 게시물 새 탭에서 보기' : 'Instagram Reels 게시물 새 탭에서 보기',
      valid: url => ['www.instagram.com', 'instagram.com'].includes(url.hostname) &&
        (channel ? /^\/[\w.]+\/?$/ : film ? /^\/(?:p|reel)\/[\w-]+\/?$/ : /^\/reel\/[\w-]+\/?$/).test(url.pathname),
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.6" cy="6.4" r="1.2" fill="currentColor"/></svg>',
    },
  ];

  for (const post of posts) {
    if (!post.value) continue;
    let url;
    try {
      url = new URL(post.value);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !post.valid(url)) continue;

    const link = document.createElement('a');
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', post.label);
    link.title = post.label;
    link.innerHTML = post.icon;
    social.append(link);
  }

  social.hidden = social.childElementCount === 0;
})();

(() => {
  const back = document.querySelector('.video-guide-navigation a:not([data-guide-top])');
  const fromArchive = location.hash === '#archive-entry';
  if (!back || (!fromArchive && !history.state?.openedFromArchive)) return;

  // Keep the marker on this history entry without exposing it in the detail URL.
  if (fromArchive) {
    const cleanUrl = new URL(location.href);
    cleanUrl.hash = '';
    history.replaceState({...history.state, openedFromArchive: true}, '', cleanUrl);
  }

  back.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.close();
    // If the browser leaves this tab open, use the link's original destination.
    window.setTimeout(() => location.assign(back.href), 150);
  });
})();


(() => {
  const topLink = document.querySelector('[data-guide-top]');
  const header = document.querySelector('.site-header');
  const menuToggle = header.querySelector('.menu-toggle');
  const navLinks = document.getElementById('primaryNav');
  const archiveLink = navLinks.querySelector('[aria-current="location"]');
  const mobileNav = matchMedia('(max-width: 760px)');
  const desktopHover = matchMedia('(min-width: 761px) and (hover: hover) and (pointer: fine)');
  const reelProject = document.querySelector('.video-guide--reel .video-guide-project');
  const filmContent = document.querySelector('[data-guide-brand="modlay"] .video-guide-main');
  const filmSocial = filmContent?.querySelector('.video-social-links');
  const filmBack = filmContent && document.querySelector('.video-guide-navigation a:not([data-guide-top])');
  const navIndicator = document.createElement('span');
  navIndicator.className = 'nav-indicator';
  navIndicator.setAttribute('aria-hidden', 'true');
  navLinks.append(navIndicator);
  let hoveredLink = null;

  function updateTopLink() {
    if (filmContent || document.body.dataset.guideBrand === 'strivo') {
      header.classList.toggle('guide-nav-on-content', window.scrollY > 0);
    }
    topLink.hidden = window.scrollY <= 100 && document.activeElement !== topLink;
  }

  window.addEventListener('scroll', updateTopLink, { passive: true });
  topLink.addEventListener('blur', updateTopLink);
  updateTopLink();

  function setMenu(open) {
    if (menuToggle.getAttribute('aria-expanded') === String(open)) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    navLinks.classList.toggle('is-open', open);
    menuToggle.innerHTML = open ? 'CLOSE <span aria-hidden="true">−</span>' : 'MENU <span aria-hidden="true">+</span>';
  }

  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  navLinks.addEventListener('click', event => {
    if (event.target.closest('a[href]')) setMenu(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || menuToggle.getAttribute('aria-expanded') !== 'true') return;
    setMenu(false);
    menuToggle.focus({preventScroll: true});
  });
  mobileNav.addEventListener('change', () => setMenu(false));

  function updateNavIndicator() {
    const visible = desktopHover.matches;
    navIndicator.classList.toggle('is-shown', visible);
    if (!visible) return;
    const link = hoveredLink || archiveLink;
    const width = link.offsetWidth * .7;
    navIndicator.style.setProperty('--indicator-width', `${width}px`);
    navIndicator.style.setProperty('--indicator-x', `${link.offsetLeft + (link.offsetWidth - width) / 2}px`);
  }

  function resetNavIndicator() {
    hoveredLink = null;
    updateNavIndicator();
  }

  navLinks.addEventListener('pointerover', event => {
    const link = event.target.closest('a[href]');
    if (!link || !desktopHover.matches) return;
    hoveredLink = link;
    updateNavIndicator();
  });
  navLinks.addEventListener('pointerleave', resetNavIndicator);
  desktopHover.addEventListener('change', resetNavIndicator);
  document.fonts.ready.then(updateNavIndicator);

  function updateLayout() {
    updateNavIndicator();
    if (filmSocial && filmBack) {
      const left = filmContent.getBoundingClientRect().left;
      const gutter = document.documentElement.clientWidth - filmBack.getBoundingClientRect().left + 12;
      filmSocial.classList.toggle('is-floating', innerWidth >= 1024 && left >= gutter);
    }
    if (!reelProject) return;
    const gap = parseFloat(getComputedStyle(reelProject).getPropertyValue('--reel-top-gap'));
    const top = header.getBoundingClientRect().height + gap;
    reelProject.style.setProperty('--reel-sticky-top', `${top}px`);
    // Let tall project information flow with the page instead of pinning it below the viewport.
    reelProject.classList.toggle('is-taller-than-viewport', reelProject.getBoundingClientRect().height + top > innerHeight);
  }

  const layoutObserver = new ResizeObserver(updateLayout);
  layoutObserver.observe(header);
  layoutObserver.observe(navLinks);
  if (reelProject) layoutObserver.observe(reelProject);
  if (filmContent) layoutObserver.observe(filmContent);
  window.addEventListener('resize', updateLayout);
  updateLayout();
})();


(() => {
  const root = document.querySelector('[data-production-guide]');
  if (!root) return;

  const sheets = root.querySelector('.guidebook-pages');
  const thumbs = sheets.cloneNode(true);
  const pages = [...thumbs.querySelectorAll('a[href]')];
  if (!pages.length) return;

  const gallery = document.createElement('div');
  gallery.className = 'production-gallery modal-gallery';
  gallery.innerHTML = [
    '<div class="guide-gallery-view">',
    '  <button class="modal-nav" type="button" data-step="-1" aria-label="이전 페이지">←</button>',
    '  <div class="production-gallery-stage modal-hero-media" aria-label="가이드북 이미지 탐색">',
    '    <a class="production-gallery-image" aria-label="현재 페이지 크게 보기"><img width="1920" height="1358" alt="" draggable="false"></a>',
    '  </div>',
    '  <button class="modal-nav" type="button" data-step="1" aria-label="다음 페이지">→</button>',
    '</div>',
    '<span class="modal-page-indicator" aria-live="polite"></span>',
  ].join('\n');
  const stage = gallery.querySelector('.production-gallery-stage');
  const opener = gallery.querySelector('.production-gallery-image');
  const image = opener.querySelector('img');
  const count = gallery.querySelector('.modal-page-indicator');
  const previous = gallery.querySelector('[data-step="-1"]');
  const next = gallery.querySelector('[data-step="1"]');
  thumbs.classList.add('modal-thumbs');
  gallery.append(thumbs);

  const dialog = document.createElement('dialog');
  dialog.className = 'production-gallery-dialog detail-viewer video-guide-gallery-dialog';
  dialog.setAttribute('aria-label', '제작 가이드북 크게 보기');
  dialog.innerHTML = [
    '<div class="production-gallery-toolbar">',
    '  <button type="button" class="text-link" data-zoom aria-label="이미지 확대" aria-pressed="false">+</button>',
    '  <button type="button" class="text-link" data-close aria-label="가이드북 크게 보기 닫기">×</button>',
    '</div>',
  ].join('\n');
  dialog.append(gallery);
  document.body.append(dialog);
  const zoom = dialog.querySelector('[data-zoom]');
  const close = dialog.querySelector('[data-close]');
  let current = 0;
  let openedFrom;
  let press;
  let dragged = false;
  const pageRatio = Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
  function fitDialog(height) {
    dialog.style.setProperty('--guide-fit-width', Math.ceil(height * pageRatio) + 'px');
  }
  const fitObserver = new ResizeObserver(([entry]) => {
    if (dialog.open) fitDialog(entry.contentRect.height);
  });

  function setZoom(enabled) {
    gallery.classList.toggle('is-zoomed', enabled);
    zoom.setAttribute('aria-pressed', String(enabled));
    if (enabled) stage.tabIndex = 0;
    else stage.removeAttribute('tabindex');
    zoom.textContent = enabled ? '−' : '+';
    zoom.setAttribute('aria-label', enabled ? '이미지 축소' : '이미지 확대');
    opener.setAttribute('aria-label', enabled ? '현재 페이지 화면에 맞춤' : '현재 페이지 크게 보기');
    if (enabled) stage.style.setProperty('--guide-zoom-width', Math.max(image.naturalWidth || 1920, stage.clientWidth * 1.5) + 'px');
    stage.scrollTop = 0;
    stage.scrollLeft = 0;
  }

  function show(index) {
    current = Math.max(0, Math.min(index, pages.length - 1));
    const page = pages[current];
    opener.href = page.href;
    image.src = page.href;
    image.alt = page.getAttribute('aria-label');
    count.textContent = current + 1 + ' / ' + pages.length;
    previous.disabled = current === 0;
    next.disabled = current === pages.length - 1;
    pages.forEach((thumb, position) => {
      const selected = position === current;
      thumb.classList.toggle('is-active', selected);
      if (selected) thumb.setAttribute('aria-current', 'page');
      else thumb.removeAttribute('aria-current');
    });
    const bounds = thumbs.getBoundingClientRect();
    const active = page.getBoundingClientRect();
    if (active.left < bounds.left || active.right > bounds.right) {
      thumbs.scrollLeft += active.left - bounds.left - (bounds.width - active.width) / 2;
    }
    setZoom(false);
  }

  pages.forEach((page, index) => page.addEventListener('click', event => {
    event.preventDefault();
    show(index);
  }));
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));

  sheets.querySelectorAll('a[href]').forEach((sheet, index) => {
    sheet.querySelector('img').alt = sheet.getAttribute('aria-label');
    sheet.addEventListener('click', event => {
      if (typeof dialog.showModal !== 'function') return;
      event.preventDefault();
      openedFrom = sheet;
      dialog.showModal();
      thumbs.querySelectorAll('img[loading="lazy"]').forEach(thumb => { thumb.loading = 'eager'; });
      show(index);
      fitDialog(stage.clientHeight + 1);
      fitObserver.observe(stage);
      close.focus();
    });
  });
  opener.addEventListener('click', event => {
    event.preventDefault();
    if (event.detail && dragged) return;
    setZoom(!gallery.classList.contains('is-zoomed'));
  });
  opener.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    press = {id: event.pointerId, x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop};
    if (event.pointerType === 'mouse' && gallery.classList.contains('is-zoomed')) opener.setPointerCapture(event.pointerId);
  });
  opener.addEventListener('pointermove', event => {
    if (press?.id !== event.pointerId || event.pointerType !== 'mouse' || !gallery.classList.contains('is-zoomed')) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    opener.classList.add('is-dragging');
    stage.scrollTo(press.left - dx, press.top - dy);
  });
  function endPointer(event) {
    if (press?.id !== event.pointerId) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    press = null;
    opener.classList.remove('is-dragging');
    if (event.type === 'pointerup' && event.pointerType === 'touch' && !gallery.classList.contains('is-zoomed') &&
      Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
      dragged = true;
      show(current + (dx < 0 ? 1 : -1));
    }
  }
  opener.addEventListener('pointerup', endPointer);
  opener.addEventListener('pointercancel', endPointer);
  zoom.addEventListener('click', () => setZoom(!gallery.classList.contains('is-zoomed')));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    fitObserver.disconnect();
    setZoom(false);
    openedFrom?.focus({preventScroll: true});
  });

  gallery.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || gallery.classList.contains('is-zoomed')) return;
    event.preventDefault();
    show(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
})();

