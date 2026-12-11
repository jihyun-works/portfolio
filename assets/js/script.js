const siteHeader = document.getElementById('siteHeader');
    const modal = document.getElementById('portfolioModal');
    const modalDialog = modal.querySelector('.modal-dialog');
    const modalHeroMedia = document.getElementById('modalHeroMedia');
    const modalThumbs = document.getElementById('modalThumbs');
    const modalDynamicBody = document.getElementById('modalDynamicBody');
    const modalClose = modal.querySelector('.modal-close');
    const modalPrev = document.getElementById('modalPrev');
    const modalNext = document.getElementById('modalNext');
    const modalPageIndicator = document.getElementById('modalPageIndicator');

    const modalTemplate = document.getElementById('modalTemplateDefault');
    const detailTypesWithInfo = new Set(['cardnews', 'poster', 'banner']);

    let lastFocusedElement = null;
    let activeReelPreview = null;
    let currentModalImages = [];
    let currentModalAlts = [];
    let currentModalTitle = '';
    let currentModalIndex = 0;
    let modalTouchStart = null;

    function getCardPrimaryMedia(source) {
      const imageEl = source.querySelector(':scope > img, :scope > a > img, :scope > button > img');
      if (imageEl?.getAttribute('src')) {
        return imageEl.getAttribute('src');
      }

      const sourceEl = source.querySelector('video source');
      if (sourceEl?.getAttribute('src')) {
        return sourceEl.getAttribute('src');
      }

      const videoEl = source.querySelector('video');
      return videoEl?.getAttribute('src') || '';
    }

    function isVideoFile(src) {
      return /\.(mp4|webm|ogg)(\?.*)?$/i.test(src || '');
    }

    function createMediaMarkup(src, alt) {
      if (!src) return '';

      const label = alt.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
      if (isVideoFile(src)) {
        return `
          <video autoplay muted loop playsinline preload="metadata" aria-label="${label}">
            <source src="${src}">
          </video>
        `;
      }

      return `<img src="${src}" alt="${label}">`;
    }

    function getCardData(source) {
      return {
        type: source.dataset.modalType || 'default',
        title: source.dataset.modalTitle || '',
        description: source.dataset.modalDescription || '',
        images: (source.dataset.modalImages || '').split('|').map(item => item.trim()).filter(Boolean),
        alts: (source.dataset.modalAlts || '').split('|').map(alt => alt.trim()),
        modalMedia: source.dataset.modalMedia || '',
        primaryMedia: getCardPrimaryMedia(source)
      };
    }

    function fillTemplateFields(container, data) {
      container.querySelectorAll('[data-field]').forEach((node) => {
        node.textContent = data[node.dataset.field] || '';
      });
    }

    function setModalGalleryMode(type, totalImages) {
      const showThumbnails = detailTypesWithInfo.has(type) && totalImages > 1;
      modalTouchStart = null;
      modalHeroMedia.classList.toggle('is-swipe-ready', showThumbnails);
      modalThumbs.classList.toggle('is-hidden', !showThumbnails);
      modalPrev.classList.toggle('is-hidden', !showThumbnails);
      modalNext.classList.toggle('is-hidden', !showThumbnails);
      modalPageIndicator.classList.toggle('is-hidden', !showThumbnails);
      return showThumbnails;
    }

    function renderModalBody(data) {
      const template = modalTemplate;
      const fragment = template.content.cloneNode(true);
      const wrapper = document.createElement('div');
      wrapper.className = 'modal-dynamic-body';
      wrapper.appendChild(fragment);
      fillTemplateFields(wrapper, data);
      modalDynamicBody.replaceChildren(wrapper);
    }

    function updateModalThumbActiveState() {
      modalThumbs.querySelectorAll('.modal-thumb').forEach((thumb, index) => {
        thumb.classList.toggle('is-active', index === currentModalIndex);
      });
    }

    function updateModalControls() {
      const total = currentModalImages.length;

      if (!total) {
        modalPrev.disabled = true;
        modalNext.disabled = true;
        modalPageIndicator.textContent = '0 / 0';
        return;
      }

      modalPrev.disabled = currentModalIndex <= 0;
      modalNext.disabled = currentModalIndex >= total - 1;
      modalPageIndicator.textContent = `${currentModalIndex + 1} / ${total}`;
    }

    function renderModalHeroByIndex(index) {
      if (!currentModalImages.length) {
        modalHeroMedia.textContent = currentModalTitle;
        updateModalControls();
        return;
      }

      currentModalIndex = Math.max(0, Math.min(index, currentModalImages.length - 1));
      modalHeroMedia.innerHTML = createMediaMarkup(
        currentModalImages[currentModalIndex],
        currentModalAlts[currentModalIndex] || `${currentModalTitle} ${currentModalIndex + 1}`
      );
      updateModalThumbActiveState();
      updateModalControls();
    }

    function goToModalSlide(index) {
      renderModalHeroByIndex(index);
    }

    function stepModalSlide(direction) {
      const nextIndex = currentModalIndex + direction;
      if (nextIndex < 0 || nextIndex >= currentModalImages.length) return;
      goToModalSlide(nextIndex);
    }

    function renderModalThumbs(images, title) {
      modalThumbs.innerHTML = '';

      if (!images.length) {
        modalThumbs.innerHTML = '';
        updateModalControls();
        return;
      }

      images.forEach((imageSrc, index) => {
        const button = document.createElement('button');
        const alt = currentModalAlts[index];
        button.type = 'button';
        button.className = 'modal-thumb';
        button.setAttribute('aria-label', alt || `${title} ${index + 1}번 이미지`);
        button.innerHTML = createMediaMarkup(imageSrc, alt || `${title} ${index + 1}`);
        button.addEventListener('click', () => {
          goToModalSlide(index);
        });
        modalThumbs.appendChild(button);
      });

      updateModalThumbActiveState();
      updateModalControls();
    }

    function openModal(source) {
      const parentTrack = source.closest('.slider-track');
      if (parentTrack && parentTrack._dragState?.suppressClick) return;

      const data = getCardData(source);

      currentModalTitle = data.title;
      currentModalImages = [...data.images];
      currentModalAlts = data.alts;

      if (!currentModalImages.length && data.primaryMedia) currentModalImages = [data.primaryMedia];
      currentModalIndex = 0;
      lastFocusedElement = source;
      renderModalBody(data);
      const showThumbnails = setModalGalleryMode(data.type, currentModalImages.length);
      renderModalThumbs(showThumbnails ? currentModalImages : [], data.title);
      renderModalHeroByIndex(0);

      showArchiveModal();
      modalClose.focus();
    }

    function showArchiveModal() {
      modal.inert = false;
      setBackgroundInert(true);
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
    }

    function closeModal() {
      busanReelVisibility.disconnect();
      modal.querySelectorAll('video').forEach((video) => video.pause());
      modalHeroMedia.querySelector('video')?.remove();
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      setBackgroundInert(false);
      lastFocusedElement?.focus();
      modal.inert = true;
    }

// Main card fields are the single source for project title, hero, category and year.
// Detail sections live in index.html > template#projectDetails01 / 02.
const projectRows = [...document.querySelectorAll('.project-card')];
const projectGallery = modal.querySelector('.modal-gallery');
const projectDetailToolbar = modal.querySelector('.project-detail-toolbar');
const projectDetailTitle = document.getElementById('projectDetailTitle');
const projectDetailCategory = document.getElementById('projectDetailCategory');
// Reuse the gallery nodes and their listeners in one foreground detail layer.
const detailLightbox = document.createElement('div');
detailLightbox.className = 'detail-lightbox';
detailLightbox.hidden = true;
const detailViewer = document.createElement('div');
const cardnewsContent = document.createElement('div');
cardnewsContent.className = 'modal-content cardnews-content';
const cardnewsInfo = document.createElement('div');
cardnewsInfo.className = 'modal-body cardnews-info';
const projectToolAssets = {
  illustrator:['Adobe Illustrator','illustrator'], photoshop:['Adobe Photoshop','photoshop'],
  figma:['Figma','figma'], chatgpt:['ChatGPT','chatgpt'], gemini:['Gemini','gemini'],
  firefly:['Adobe Firefly','firefly'], html:['HTML','html_icon'], css:['CSS','css_icon'],
  javascript:['JavaScript','js_icon'], premiere:['Adobe Premiere Pro','premiere'],
  aftereffects:['Adobe After Effects','aftereffects'], canva:['Canva','canva circle logo']
};
function createProjectToolList(value) {
  const list = document.createElement('ul');
  list.className = 'project-tool-list';
  list.setAttribute('aria-label', 'Tools');
  value.split(/\s+/).filter(Boolean).forEach(key => {
    const tool = projectToolAssets[key];
    if (!tool) return;
    const item = document.createElement('li');
    item.className = 'project-tool-icon';
    item.setAttribute('aria-label', tool[0]);
    const img = document.createElement('img');
    img.src = `assets/img/tool_icon/${tool[1]}.svg`; img.alt = '';
    img.title = tool[0];
    img.setAttribute('aria-hidden', 'true'); item.append(img); list.append(item);
  });
  return list;
}
detailViewer.className = 'detail-viewer';
detailViewer.setAttribute('role', 'dialog');
detailViewer.setAttribute('aria-modal', 'true');
detailViewer.setAttribute('aria-labelledby', 'projectDetailTitle');
detailLightbox.append(detailViewer);
modal.append(detailLightbox);
detailLightbox.addEventListener('click', event => {
  if (event.target === detailLightbox) closeDetail(event);
});
const viewerDescription = document.getElementById('viewerDescription');
const projectScope = document.getElementById('projectScope');
const viewerTitle = document.getElementById('viewerTitle');
const viewerCategory = document.getElementById('viewerCategory');
const viewerYear = document.getElementById('viewerYear');
const viewerIndex = document.getElementById('viewerIndex');
const pagination = document.querySelector('.project-pagination');
let activeProject = -1;
let projectDetailOpen = false;
let projectDetailTrigger = null;
let overviewScrollTop = 0;
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let motionPaused = motionPreference.matches;

function setBackgroundInert(value) {
  if (value) stopReelPreview();
  document.querySelectorAll('body > header, body > main, body > footer, .skip-link').forEach(el => el.inert = value);
}
function setupPosterMockups(fragment, card, title) {
  const figure = fragment.querySelector('.poster-editorial-mockup');
  const button = figure.querySelector('.poster-editorial-image');
  const image = button.querySelector('img');
  const {editorialMockupWidth, editorialMockupHeight} = card.dataset;
  if (editorialMockupWidth && editorialMockupHeight) {
    image.width = Number(editorialMockupWidth);
    image.height = Number(editorialMockupHeight);
  }
  const sources = [card.querySelector('[data-editorial-mockup]').dataset.editorialMockup, card.dataset.editorialNextMockup].filter(Boolean);
  const mobileSources = card.dataset.editorialMobileMockups?.split('|');
  function createMobileSource(img) {
    if (!mobileSources) return null;
    const picture = document.createElement('picture');
    const source = document.createElement('source');
    source.media = '(max-width: 1023px)';
    img.before(picture);
    picture.append(source, img);
    return source;
  }
  function setMockup(img, mobile, slideIndex) {
    if (mobile) mobile.srcset = mobileSources[slideIndex];
    img.src = sources[slideIndex];
  }
  const activeMobile = createMobileSource(image);
  const controls = figure.querySelector('.poster-mockup-controls');
  const page = controls.querySelector('[data-mockup-page]');
  const mediaType = card.dataset.modalType === 'banner' ? '배너' : '포스터';
  let index = 0;
  function show(step) {
    index = (index + step + sources.length) % sources.length;
    setMockup(image, activeMobile, index);
    if (mediaType === '배너') {
      figure.style.setProperty('--banner-slide-ratio', index === 0 ? editorialMockupWidth / editorialMockupHeight : 4);
    }
    image.alt = sources.length > 1 ? `${title} ${mediaType} 목업 ${index + 1}` : `${title} ${mediaType} 목업`;
    page.textContent = `0${index + 1} / 0${sources.length}`;
  }
  show(0);
  if (sources.length < 2) return;

  controls.hidden = false;
  const incoming = image.cloneNode();
  incoming.classList.add('poster-slide-incoming');
  incoming.alt = '';
  incoming.hidden = true;
  button.append(incoming);
  const incomingMobile = createMobileSource(incoming);
  setMockup(incoming, incomingMobile, 1);
  let offset = 0;
  let animating = false;
  const translate = x => `translateX(${x}px)`;
  function position(offset, direction) {
    incoming.hidden = false;
    image.style.transform = translate(offset);
    incoming.style.transform = translate(offset + direction * button.clientWidth);
  }
  function slide(direction, advance = true) {
    if (animating) return;
    const finish = () => {
      if (advance) {
        show(direction);
        setMockup(incoming, incomingMobile, (index + 1) % sources.length);
      }
      incoming.hidden = true;
      image.style.transform = '';
      incoming.style.transform = '';
      offset = 0;
      animating = false;
    };
    if (motionPreference.matches || (!advance && !offset)) {
      finish();
      return;
    }
    animating = true;
    position(offset, direction);
    const width = button.clientWidth;
    const end = advance ? -direction * width : 0;
    const options = {duration: 400, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'forwards'};
    const outgoing = image.animate([{transform: translate(offset)}, {transform: translate(end)}], options);
    const next = incoming.animate([{transform: translate(offset + direction * width)}, {transform: translate(end + direction * width)}], options);
    next.onfinish = () => {
      finish();
      outgoing.cancel();
      next.cancel();
    };
  }
  figure.querySelectorAll('[data-mockup-step]').forEach(control => {
    control.addEventListener('click', () => slide(Number(control.dataset.mockupStep)));
  });
  figure.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    slide(event.key === 'ArrowLeft' ? -1 : 1);
  });

  let start = null;
  let suppressClick = false;
  button.addEventListener('pointerdown', event => {
    if (animating || !event.isPrimary || event.button !== 0) return;
    start = event;
    suppressClick = false;
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointermove', event => {
    if (start?.pointerId !== event.pointerId || motionPreference.matches) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    if (!offset && (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy))) return;
    offset = Math.max(-button.clientWidth, Math.min(button.clientWidth, dx));
    position(offset, offset < 0 ? 1 : -1);
  });
  button.addEventListener('pointerup', event => {
    if (start?.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    start = null;
    suppressClick = Math.hypot(dx, dy) > 8;
    const completed = Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy);
    slide((completed ? dx : offset) < 0 ? 1 : -1, completed);
  });
  button.addEventListener('pointercancel', () => {
    start = null;
    slide(offset < 0 ? 1 : -1, false);
  });
  button.addEventListener('click', event => {
    if (!animating && (!event.detail || !suppressClick)) return;
    event.stopImmediatePropagation();
  }, true);
}

function renderPosterEditorial(template, info, original, trigger) {
  const fragment = template.content.cloneNode(true);
  const {editorialDescriptionEnd, editorialSubtitle, editorialTechniques, editorialOriginalWidth, editorialOriginalHeight} = trigger.dataset;
  fillTemplateFields(fragment, {...info, descriptionEnd: editorialDescriptionEnd, subtitle: editorialSubtitle});
  const originalImage = fragment.querySelector('[data-original-poster] img');
  originalImage.src = original;
  originalImage.alt = info.title + ' 원본 포스터';
  if (trigger.dataset.modalType === 'banner') {
    originalImage.alt = info.title + ' 원본 배너';
    fragment.querySelector('[data-original-poster]').setAttribute('aria-label', '원본 배너 크게 보기');
    fragment.querySelector('.poster-editorial-original figcaption').textContent = 'ORIGINAL BANNER';
    fragment.querySelector('.poster-editorial-mockup button').setAttribute('aria-label', '배너 목업 크게 보기');
    fragment.querySelector('.poster-editorial-mockup figcaption').hidden = true;
    fragment.querySelector('.poster-editorial-zoom').setAttribute('aria-label', '배너 이미지 크게 보기');
  }
  const height = Number(editorialOriginalHeight || originalImage.getAttribute('height'));
  const width = Number(editorialOriginalWidth || originalImage.getAttribute('width'));
  const ratio = width / height;
  originalImage.width = width;
  originalImage.height = height;
  detailViewer.style.setProperty('--poster-original-ratio', ratio);
  detailViewer.style.setProperty('--poster-original-track', ratio + 'fr');
  editorialTechniques.split('|').forEach(technique => {
    const tag = document.createElement('span');
    tag.textContent = technique;
    fragment.querySelector('.poster-technique-list').append(tag);
  });
  const toolList = fragment.querySelector('[data-editorial-tools]');
  toolList.append(createProjectToolList(info.tools));
  if (trigger.dataset.modalType === 'banner') {
    toolList.parentElement.classList.add('banner-editorial-tools');
    fragment.querySelector('.poster-editorial').prepend(fragment.querySelector('.poster-editorial-mockup'));
  }
  setupPosterMockups(fragment, trigger, info.title);

  // Use the guidebook's fit/original-size dialog pattern for one image at a time.
  const dialog = fragment.querySelector('dialog');
  const gallery = dialog.querySelector('.production-gallery');
  const stage = gallery.querySelector('.production-gallery-stage');
  const image = stage.querySelector('img');
  const zoom = dialog.querySelector('[data-zoom]');
  const close = dialog.querySelector('[data-close]');
  let opener;
  function setZoom(enabled) {
    gallery.classList.toggle('is-zoomed', enabled);
    zoom.setAttribute('aria-pressed', String(enabled));
    zoom.textContent = enabled ? '화면에 맞춤' : '원본 크기';
    stage.tabIndex = enabled ? 0 : -1;
    stage.scrollTo(0, 0);
  }
  fragment.querySelectorAll('.poster-editorial-image').forEach(button => {
    button.addEventListener('click', () => {
      const source = button.querySelector('img');
      opener = button;
      image.src = source.closest('picture') ? source.currentSrc || source.src : source.src;
      image.alt = source.alt;
      image.style.setProperty('--poster-original-width', (source.naturalWidth || source.width) + 'px');
      setZoom(false);
      dialog.showModal();
      close.focus();
    });
  });
  zoom.addEventListener('click', () => setZoom(!gallery.classList.contains('is-zoomed')));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener?.focus({preventScroll: true}));
  return fragment;
}

function showDetail(trigger, {type, title, images, alts = [], info, headingCategory = '', editorialTemplate}) {
  projectDetailTrigger = trigger;
  overviewScrollTop = modalDialog.scrollTop;
  projectDetailOpen = true;
  currentModalTitle = title;
  currentModalAlts = alts;
  currentModalImages = images;
  currentModalIndex = 0;
  projectDetailTitle.textContent = title;
  projectDetailCategory.textContent = headingCategory;
  projectDetailCategory.hidden = !headingCategory;
  detailViewer.className = `detail-viewer detail-viewer--${type}`;
  detailViewer.classList.toggle('detail-viewer--poster-editorial', Boolean(editorialTemplate));
  detailViewer.classList.toggle('detail-viewer--portrait-cardnews', trigger.dataset.modalLayout === 'portrait-cardnews');
  projectDetailTitle.closest('.project-detail-heading').classList.toggle('sr-only', Boolean(editorialTemplate));
  detailViewer.append(projectDetailToolbar, projectGallery);
  if (editorialTemplate) {
    detailViewer.append(renderPosterEditorial(editorialTemplate, info, images[0], trigger));
  } else if (detailTypesWithInfo.has(type)) {
    cardnewsInfo.replaceChildren(document.getElementById('projectCardnewsInfoTemplate').content.cloneNode(true));
    fillTemplateFields(cardnewsInfo, info);
    if (modal.classList.contains('is-archive-detail')) {
      cardnewsInfo.querySelector('[data-field="title"]').remove();
      if (info.category === headingCategory) cardnewsInfo.querySelector('[data-field="category"]').remove();
      if (!info.description?.trim()) cardnewsInfo.querySelector('.modal-summary-card').remove();
    }
    const tools = cardnewsInfo.querySelector('[data-field="tools"]');
    if (info.tools) tools.replaceChildren(createProjectToolList(info.tools));
    const tags = cardnewsInfo.querySelector('[data-list="keywords"]');
    (info.keywords || '').split('·').map(word => word.trim()).filter(Boolean).forEach(word => {
      const tag = document.createElement('span');
      tag.textContent = word;
      tags.append(tag);
    });
    cardnewsInfo.querySelectorAll('.modal-meta-card').forEach(row => {
      row.hidden = !row.querySelector('[data-field], [data-list]').hasChildNodes();
    });
    cardnewsContent.replaceChildren(projectGallery, cardnewsInfo);
    detailViewer.append(cardnewsContent);
  }
  detailLightbox.hidden = false;
  modalDialog.inert = true;
  modal.setAttribute('role', 'presentation');
  modal.removeAttribute('aria-modal');
  projectDetailToolbar.hidden = false;
  projectGallery.hidden = Boolean(editorialTemplate);
  const showThumbnails = setModalGalleryMode(type, images.length);
  renderModalThumbs(showThumbnails ? images : [], title);
  if (!editorialTemplate) renderModalHeroByIndex(0);
  detailViewer.scrollTop = 0;
  document.getElementById('backToOverview').focus({preventScroll:true});
  applyMediaPreference();
}
function openProjectDetail(trigger) {
  const media = trigger.closest('.overview-item').querySelector('.overview-image');
  const source = media.querySelector('img,video source,video[src]');
  modalDynamicBody.querySelectorAll('video').forEach(video => video.pause());
  let images = (trigger.dataset.detailImages || source.getAttribute('src')).split('|').map(src => src.trim()).filter(Boolean);
  // Work has separate cover assets, while Archive covers are also its first slides.
  if (trigger.dataset.detailType === 'cardnews') images = images.filter(src => src !== trigger.dataset.detailThumbnail);
  const type = trigger.dataset.detailType || (media.classList.contains('team-cardnews') ? 'cardnews' : media.querySelector('video') ? 'reel' : 'guide');
  showDetail(trigger, {
    type, title: trigger.dataset.projectDetail, images,
    info: {
      category: 'CARD NEWS',
      title: trigger.dataset.detailTitle,
      description: trigger.dataset.detailDescription,
      tools: trigger.closest('[data-project-tools]')?.dataset.projectTools || trigger.dataset.detailTools,
      keywords: trigger.dataset.detailKeywords,
      author: trigger.dataset.detailAuthor
    }
  });
}
function closeDetail(event) {
  modalHeroMedia.querySelectorAll('video').forEach(video => video.pause());
  modalHeroMedia.replaceChildren();
  modalThumbs.replaceChildren();
  projectDetailOpen = false;
  projectGallery.hidden = true;
  projectDetailToolbar.hidden = true;
  modalDialog.insertBefore(projectDetailToolbar, modalDynamicBody);
  modalDialog.insertBefore(projectGallery, modalDynamicBody);
  cardnewsContent.remove();
  detailViewer.querySelector('.poster-editorial')?.remove();
  detailLightbox.hidden = true;
  modalDialog.inert = false;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  if (activeProject < 0) {
    if (lastFocusedElement?.matches('#archive-graphic-track > .archive-item')) {
      lastFocusedElement.classList.toggle('graphic-pointer-return', event?.detail > 0);
    }
    closeModal();
    modalDialog.hidden = false;
    modal.classList.remove('is-archive-detail');
    return;
  }
  modalDialog.scrollTop = overviewScrollTop;
  projectDetailTrigger?.focus({preventScroll:true});
}
document.getElementById('backToOverview').addEventListener('click', closeDetail);
modalDynamicBody.addEventListener('click', event => {
  const play = event.target.closest('[data-busan-reel-play]');
  if (play) {
    play.previousElementSibling.play().catch(() => {});
    return;
  }
  const trigger = event.target.closest('[data-project-detail]');
  if (trigger && activeProject >= 0) openProjectDetail(trigger);
});
const busanReelSelector = 'video[data-busan-reel]';
const busanReelVisibility = new IntersectionObserver(entries => {
  entries.forEach(({ target: video, isIntersecting }) => {
    if (!isIntersecting && document.fullscreenElement !== video && !video.webkitDisplayingFullscreen) video.pause();
  });
}, { root: modalDialog, rootMargin: '-48px 0px 0px' });

function pauseBusanReels(except) {
  modalDynamicBody.querySelectorAll(busanReelSelector).forEach(video => {
    if (video !== except) video.pause();
  });
}

modalDynamicBody.addEventListener('play', ({ target: video }) => {
  if (!video.matches(busanReelSelector)) return;
  if (document.hidden || modalDialog.inert || !modal.classList.contains('is-open')) {
    video.pause();
    return;
  }
  pauseBusanReels(video);
}, true);

modalDynamicBody.addEventListener('playing', ({ target: video }) => {
  if (!video.matches(busanReelSelector)) return;
  const play = video.nextElementSibling;
  if (document.activeElement === play) video.focus({ preventScroll: true });
  play.hidden = true;
}, true);

function openProject(index, trigger) {
  activeProject = (index + projectRows.length) % projectRows.length;
  const row = projectRows[activeProject];
  modal.classList.toggle('theme-seamood', activeProject === 0);
  modal.classList.toggle('theme-select-busan', activeProject === 1);
  if (trigger) lastFocusedElement = trigger;
  viewerTitle.textContent = row.querySelector('.project-name').textContent;
  if (activeProject === 1) {
    const selectWord = document.createElement('span');
    selectWord.className = 'select-word';
    selectWord.textContent = 'SELECT';
    const busanWord = document.createElement('span');
    busanWord.className = 'busan-word';
    ['navy', 'coral', 'yellow', 'teal', 'navy'].forEach((color, index) => {
      const letter = document.createElement('span');
      letter.className = `busan-letter ${color}`;
      letter.textContent = 'BUSAN'[index];
      busanWord.append(letter);
    });
    viewerTitle.replaceChildren(selectWord, document.createTextNode(' '), busanWord);
  }
  const template = document.getElementById(row.dataset.details);
  viewerDescription.textContent = row.querySelector('.project-description').textContent;
  viewerDescription.hidden = false;
  viewerCategory.textContent = `${row.querySelector('.project-year').textContent} · ${template.dataset.meta}`;
  viewerYear.textContent = '';
  viewerYear.hidden = true;
  projectScope.textContent = activeProject === 1
    ? '01 PROJECT OVERVIEW  /  02 MY WORK  /  03 PROJECT GUIDES  /  04 TEAM ARCHIVE'
    : '01 BRAND IDENTITY  /  02 MOCKUP  /  03 WEB GUIDE  /  04 WEBSITE  /  05 SOCIAL CONTENT';
  projectScope.hidden = false;
  viewerIndex.textContent = activeProject === 0 ? 'PERSONAL PROJECT' : 'TEAM PROJECT';
  document.getElementById('projectCount').textContent = `${activeProject + 1} / ${projectRows.length}`;
  busanReelVisibility.disconnect();
  modal.querySelectorAll('video').forEach(video => video.pause());
  currentModalImages = [];
  currentModalAlts = [];
  currentModalTitle = viewerTitle.textContent;
  currentModalIndex = 0;
  modalHeroMedia.replaceChildren();
  renderModalThumbs([], currentModalTitle);
  setModalGalleryMode('default', 1);
  projectDetailOpen = false;
  projectDetailTrigger = null;
  projectDetailToolbar.hidden = true;
  projectGallery.hidden = true;
  modalDynamicBody.hidden = false;
  pagination.hidden = false;
  modalDynamicBody.replaceChildren(template.content.cloneNode(true));
  modalDynamicBody.querySelectorAll('[data-project-tools]').forEach(item => {
    const list = createProjectToolList(item.dataset.projectTools);
    if (item.matches('.overview-item')) item.querySelector('.overview-item-footer').prepend(list);
    else item.replaceChildren(list);
  });
  // The media and its text action share the same detail data or external URL.
  modalDynamicBody.querySelectorAll('.overview-item').forEach(item => {
    const media = item.querySelector('.overview-image');
    const action = item.querySelector('.overview-action');
    if (!media || !action) return;
    const control = document.createElement(action.matches('a[href]') ? 'a' : 'button');
    control.className = `${media.className} project-media-action`;
    control.setAttribute('aria-label', `${item.querySelector('h3,h4')?.textContent || '작업'} ${action.matches('a') ? '웹사이트 새 탭에서 열기' : '상세 보기'}`);
    if (action.matches('a[href]')) {
      control.href = action.href;
      control.target = '_blank';
      control.rel = 'noopener noreferrer';
    } else {
      control.type = 'button';
      Object.assign(control.dataset, action.dataset);
    }
    control.append(...media.childNodes);
    control.querySelectorAll('video').forEach(video => { video.controls = false; video.tabIndex = -1; });
    media.replaceWith(control);
  });
  modal.classList.add('is-project');
  modal.inert = false;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  modalClose.focus({preventScroll:true});
  setBackgroundInert(true);
  modalDialog.scrollTop = 0;
  modalDynamicBody.querySelectorAll(busanReelSelector).forEach(video => busanReelVisibility.observe(video));
}
function archiveOpen(card, trigger) {
  if (card.closest('.slider-track')?._dragState?.suppressClick) return;
  activeProject = -1;
  modal.classList.remove('is-project', 'theme-seamood', 'theme-select-busan');
  if (detailTypesWithInfo.has(card.dataset.modalType)) {
    const data = getCardData(card);
    const {modalRole: category, detailRole: role, projectTools: tools, detailKeywords: keywords, detailAuthor: author} = card.dataset;
    const images = data.images.length ? data.images : [data.modalMedia || data.primaryMedia].filter(Boolean);
    const alts = images.length === 1 && !data.alts[0] ? [card.querySelector(':scope > img')?.alt] : data.alts;
    lastFocusedElement = trigger;
    modalDynamicBody.replaceChildren();
    modalDialog.hidden = true;
    modal.classList.add('is-archive-detail');
    showArchiveModal();
    showDetail(trigger, {
      ...data,
      images,
      alts,
      editorialTemplate: document.getElementById(card.dataset.editorialTemplate || ''),
      headingCategory: card.dataset.modalHeadingCategory || category,
      info: {category, title: data.title, description: data.description, role, tools, keywords, author}
    });
    return;
  }
  projectDetailOpen = false;
  projectDetailToolbar.hidden = true;
  projectGallery.hidden = false;
  modalDynamicBody.hidden = false;
  viewerDescription.hidden = true;
  projectScope.hidden = true;
  viewerYear.hidden = false;
  pagination.hidden = true;
  viewerTitle.textContent = card.dataset.modalTitle;
  viewerCategory.textContent = card.dataset.modalRole;
  viewerYear.textContent = '2026';
  viewerIndex.textContent = 'VISUAL ARCHIVE';
  openModal(card);
  applyMediaPreference();
  modalDialog.scrollTop = 0;
}
document.querySelectorAll('[data-project-open]').forEach(button => button.addEventListener('click', () => openProject(Number(button.dataset.projectOpen), button)));
document.getElementById('prevProject').addEventListener('click', () => openProject(activeProject - 1));
document.getElementById('nextProject').addEventListener('click', () => openProject(activeProject + 1));
document.querySelectorAll('.archive-item[data-modal-type]').forEach(card => {
  if (card.matches('button')) card.setAttribute('aria-label', `${card.dataset.modalTitle} 상세 보기`);
  if (card.matches('#archive-graphic-track > .archive-item')) {
    const restoreFocusOutline = () => card.classList.remove('graphic-pointer-return');
    card.addEventListener('blur', restoreFocusOutline);
    card.addEventListener('keydown', restoreFocusOutline);
  }
  card.addEventListener('click', event => {
    const trigger = event.target.closest('button');
    if (trigger) archiveOpen(card, trigger);
  });
});
modalClose.addEventListener('click', closeModal);
modalPrev.addEventListener('click', () => {stepModalSlide(-1); applyMediaPreference();});
modalNext.addEventListener('click', () => {stepModalSlide(1); applyMediaPreference();});
modalHeroMedia.addEventListener('touchstart', event => {
  modalTouchStart = modalHeroMedia.classList.contains('is-swipe-ready') && event.touches.length === 1
    ? event.touches[0]
    : null;
}, {passive:true});
modalHeroMedia.addEventListener('touchend', event => {
  const start = modalTouchStart;
  modalTouchStart = null;
  const end = event.changedTouches[0];
  if (!start || !end || start.identifier !== end.identifier) return;
  const deltaX = end.clientX - start.clientX;
  const deltaY = end.clientY - start.clientY;
  if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY)) stepModalSlide(deltaX < 0 ? 1 : -1);
}, {passive:true});
modalHeroMedia.addEventListener('touchcancel', () => { modalTouchStart = null; }, {passive:true});
window.addEventListener('keydown', event => {
  if (!modal.classList.contains('is-open') || document.fullscreenElement?.matches(busanReelSelector)) return;
  if (event.target.closest?.('.poster-editorial-zoom[open]')) return;
  if (event.key === 'Escape') {event.preventDefault(); if (projectDetailOpen) closeDetail(); else closeModal();}
  if ((activeProject < 0 || projectDetailOpen) && event.key === 'ArrowLeft') {stepModalSlide(-1); applyMediaPreference();}
  if ((activeProject < 0 || projectDetailOpen) && event.key === 'ArrowRight') {stepModalSlide(1); applyMediaPreference();}
  if (event.key === 'Tab') {
    const focusable = [...(projectDetailOpen ? detailViewer : modalDialog).querySelectorAll('button,a[href],[tabindex="0"],video[controls]')].filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {event.preventDefault(); last.focus();}
    if (!event.shiftKey && document.activeElement === last) {event.preventDefault(); first.focus();}
  }
});
const ambientVideoButtons = document.querySelectorAll('.ambient-video-toggle, .profile-playback-control');
const pausedAmbientVideos = new WeakSet();
const heroVideo = document.getElementById('heroVideo');
let heroPausedForMotionPreference = false;

// Reduced motion exposes native controls, which also need to preserve a user's pause.
heroVideo.addEventListener('pause', () => {
  if (heroVideo.controls && !heroPausedForMotionPreference) pausedAmbientVideos.add(heroVideo);
  heroPausedForMotionPreference = false;
});
heroVideo.addEventListener('play', () => {
  if (heroVideo.controls) pausedAmbientVideos.delete(heroVideo);
});

ambientVideoButtons.forEach(button => {
  const video = document.getElementById(button.getAttribute('aria-controls'));
  if (video === heroVideo) {
    video.addEventListener('click', () => {
      if (!video.controls) button.focus({ preventScroll: true });
    });
  }
  if (video.id === 'profileVideo') {
    video.addEventListener('click', () => {
      if (!video.controls) button.click();
    });
  }
  const updateLabel = () => button.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video');
  ['play', 'pause', 'ended'].forEach(event => video.addEventListener(event, updateLabel));
  button.addEventListener('click', () => {
    if (video.paused) {
      pausedAmbientVideos.delete(video);
      video.play().catch(updateLabel);
    } else {
      pausedAmbientVideos.add(video);
      video.autoplay = false;
      video.pause();
    }
    updateLabel();
  });
  updateLabel();
});

// One motion preference for both ambient films and optional archive hover playback.
function applyMediaPreference() {
  ambientVideoButtons.forEach(button => {button.hidden = motionPaused;});
  if (motionPaused) stopReelPreview();
  document.querySelectorAll('video').forEach(video => {
    if (video.closest('.video-archive-film')) return;
    if (video.closest('.project-team-archive,.overview-image')) {
      video.autoplay = false;
      video.controls = !video.closest('.project-media-action');
      if (motionPaused) video.pause();
      return;
    }
    if (motionPaused) {
      if (video === heroVideo && !video.paused) heroPausedForMotionPreference = true;
      video.pause();
      video.autoplay = false;
      video.controls = !video.closest('.archive-item');
    }
    else {
      video.controls = !!video.closest('.modal');
      if (video.closest('.hero,.profile-film,.modal.is-open') && !pausedAmbientVideos.has(video)) {
        video.autoplay = true;
        video.play().catch(() => {});
      }
    }
  });
}
motionPreference.addEventListener('change', event => {motionPaused = event.matches; applyMediaPreference();});
applyMediaPreference();

function stopReelPreview(video = activeReelPreview) {
  if (!video || video !== activeReelPreview) return;
  activeReelPreview = null;
  video.pause();
  video.removeAttribute('src');
  video.load();
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  stopReelPreview();
  pauseBusanReels();
});

document.querySelectorAll('.archive-item video[data-preview-src]').forEach(video => {
  const card = video.closest('.archive-item');
  const playPreview = () => {
    if (document.hidden || motionPaused || activeReelPreview === video || modal.classList.contains('is-open')) return;
    stopReelPreview();
    activeReelPreview = video;
    video.src = video.dataset.previewSrc;
    video.play().catch(() => {});
  };
  card.addEventListener('focus', () => {
    if (card.matches(':focus-visible')) playPreview();
  });
  card.addEventListener('blur', () => stopReelPreview(video));
  card.addEventListener('click', () => stopReelPreview(video));
});
// Compact mobile menu; closed links are removed from the keyboard sequence by CSS.
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.getElementById('primaryNav');
// A single decorative bar follows the existing aria-current state.
const navIndicator = document.createElement('span');
navIndicator.className = 'nav-indicator';
navIndicator.setAttribute('aria-hidden', 'true');
navLinks.append(navIndicator);
const desktopHover = matchMedia('(min-width: 761px) and (hover: hover) and (pointer: fine)');
let previewNavLink = null;
const heroSection = document.getElementById('hero');
const navSections = [...document.querySelectorAll('#hero,#about,#branding,#works,#contact')];
function getNavFragment() {
  const section = navSections.find(section => section !== heroSection && location.hash === `#${section.id}`);
  return section ? {section, visible: false} : null;
}
let navFragment = getNavFragment();
function syncNavFragment() {
  navFragment = getNavFragment();
  updateNavIndicator();
}
function updateNavIndicator() {
  const root = document.documentElement;
  const scrollTop = window.scrollY;
  const scrollEnd = (root.scrollHeight - root.clientHeight) || Infinity;
  const scrollPadding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const headerBottom = siteHeader.getBoundingClientRect().bottom;
  // Match native anchor placement, including sections that reach the end of the page.
  const navigationLineFor = section => {
    const scrollMargin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    return Math.max(headerBottom, scrollPadding + scrollMargin);
  };
  let currentSection = navSections.findLast(section => {
    const sectionStart = scrollTop + section.getBoundingClientRect().top - navigationLineFor(section);
    return Math.min(sectionStart, scrollEnd) <= scrollTop + 1;
  });
  if (navFragment) {
    const {section} = navFragment;
    const {top, bottom} = section.getBoundingClientRect();
    const pageTop = scrollTop + top;
    const visible = top < root.clientHeight && bottom > headerBottom;
    const belowLine = top > navigationLineFor(section) + 1;
    const scrolledWithoutLayoutShift = Math.abs(pageTop - navFragment.pageTop) <= 1
      && Math.abs(scrollTop - navFragment.scrollTop) > 1;
    // A fragment can stay in view below the navigation line after earlier content expands.
    if (navFragment.visible && scrolledWithoutLayoutShift && (!visible || (belowLine && scrollTop < navFragment.scrollTop))) {
      navFragment = null;
    } else {
      if (visible && belowLine) currentSection = section;
      Object.assign(navFragment, {visible, pageTop, scrollTop});
    }
  }
  navLinks.querySelectorAll('a').forEach(link => {
    if (link.hash === `#${currentSection?.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const active = navLinks.querySelector('a[aria-current="location"]');
  const state = !desktopHover.matches ? 'hidden' : previewNavLink ? 'hover-preview' : active ? 'active-section' : 'hidden';
  navIndicator.dataset.state = state;
  navIndicator.classList.toggle('is-shown', state !== 'hidden');
  if (state === 'hidden') return;
  const link = state === 'hover-preview' ? previewNavLink : active;
  const width = link.offsetWidth * .7;
  navIndicator.style.setProperty('--indicator-width', `${width}px`);
  navIndicator.style.setProperty('--indicator-x', `${link.offsetLeft + (link.offsetWidth - width) / 2}px`);
}
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('mouseenter', () => {
    if (desktopHover.matches) { previewNavLink = link; updateNavIndicator(); }
  });
  link.addEventListener('focus', updateNavIndicator);
});
navLinks.addEventListener('mouseleave', () => { previewNavLink = null; updateNavIndicator(); });
navLinks.addEventListener('focusout', () => requestAnimationFrame(updateNavIndicator));
desktopHover.addEventListener('change', () => { previewNavLink = null; updateNavIndicator(); });
const navResizeObserver = new ResizeObserver(updateHeader);
[siteHeader, navLinks, ...navSections].forEach(element => navResizeObserver.observe(element));
window.addEventListener('resize', updateHeader);
document.fonts.ready.then(updateNavIndicator);
window.addEventListener('hashchange', syncNavFragment);
function setMenu(open) {
  navLinks.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.innerHTML = open ? 'CLOSE <span aria-hidden="true">−</span>' : 'MENU <span aria-hidden="true">+</span>';
}
menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', event => {
  if (link.hash === location.hash && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    syncNavFragment();
  }
  if (matchMedia('(max-width: 760px)').matches) {
    setMenu(false);
    const target = document.querySelector(link.hash);
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  }
}));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {setMenu(false); menuToggle.focus();}
});
document.addEventListener('click', event => {if (!siteHeader.contains(event.target)) setMenu(false);});
matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));

// Keep the fixed background until the header has passed the Hero.
function updateHeader() {
  siteHeader.classList.toggle('is-scrolled', heroSection.getBoundingClientRect().bottom <= 0);
  updateNavIndicator();
}
window.addEventListener('pageshow', updateHeader);
window.addEventListener('scroll', updateHeader, {passive:true});
updateHeader();
modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });

// Native touch/trackpad scrolling; mouse drag and keyboard-accessible arrows.
const RAIL_START_EPSILON = 5;
document.querySelectorAll('.slider-track').forEach(track => {
  const state = track._dragState = {suppressClick:false, down:false};
  const controls = track.closest('.archive-row').querySelectorAll('[data-rail-step]');
  function updateArrows() {
    controls[0].disabled = track.scrollLeft <= RAIL_START_EPSILON;
    controls[1].disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
  }
  controls.forEach(button => button.addEventListener('click', () => {
    track.scrollBy({left:Number(button.dataset.railStep) * (track.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(track).gap)), behavior:motionPreference.matches?'instant':'smooth'});
  }));
  track.addEventListener('scroll', updateArrows, {passive:true});
  new ResizeObserver(updateArrows).observe(track);
  track.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    state.down = true; state.suppressClick = false;
    state.x = event.clientX; state.left = track.scrollLeft;
  });
  track.addEventListener('pointermove', event => {
    if (!state.down) return;
    const delta = event.clientX - state.x;
    if (Math.abs(delta) > 5) {
      state.suppressClick = true; track.classList.add('is-dragging');
      track.setPointerCapture(event.pointerId); track.scrollLeft = state.left - delta;
    }
  });
  function stopDrag() {
    state.down = false; track.classList.remove('is-dragging');
    setTimeout(() => { state.suppressClick = false; }, 0);
  }
  track.addEventListener('pointerup', stopDrag);
  track.addEventListener('pointercancel', stopDrag);
  track.addEventListener('lostpointercapture', stopDrag);
  window.addEventListener('pointerup', () => { if (state.down) stopDrag(); });
  updateArrows();
});

// Wrap only existing text nodes so text, media paths and semantic structures stay intact.
function wrapMotionText(element, className) {
  [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()).forEach(node => {
    const span = document.createElement('span');
    span.className = className;
    node.replaceWith(span);
    span.append(node);
  });
}
document.querySelectorAll('.project-open,.contact-links a').forEach(el => wrapMotionText(el, 'motion-link-text'));

const contactEmail = document.querySelector('#contact .contact-email');
if (contactEmail) {
  const link = contactEmail.querySelector('a[href^="mailto:"]');
  const button = contactEmail.querySelector('.contact-email-copy');
  const status = contactEmail.querySelector('.contact-email-status');
  let resetFeedback;
  button.addEventListener('click', async () => {
    const address = decodeURIComponent(link.getAttribute('href').slice('mailto:'.length).split('?')[0]);
    let copied = false;
    try {
      await navigator.clipboard.writeText(address);
      copied = true;
    } catch {
      // Clipboard access can be unavailable or denied.
    }
    clearTimeout(resetFeedback);
    button.classList.toggle('is-copied', copied);
    status.textContent = copied ? '복사되었습니다!' : `복사하지 못했습니다. 이메일 주소: ${address}`;
    resetFeedback = setTimeout(() => {
      button.classList.remove('is-copied');
      status.textContent = '';
    }, copied ? 2000 : 5000);
  });
}
document.querySelectorAll('[data-rail-step]').forEach(el => wrapMotionText(el, 'rail-arrow'));
const contactLabel = document.getElementById('contactLabel');
// Match the other numbered labels without changing its visible text.
const contactNumber = document.createElement('span');
contactNumber.textContent = contactLabel.firstChild.textContent.slice(0, 2);
contactLabel.firstChild.textContent = contactLabel.firstChild.textContent.slice(2);
contactLabel.prepend(contactNumber);

// Progressive enhancement: content is visible without JS and in reduced motion.
// Each target is observed independently, so tall mobile sections never reveal off-screen groups early.
const revealTargets = new Set();
function addReveal(selector, delay = 0) {
  document.querySelectorAll(selector).forEach(el => {
    el.classList.add('reveal');
    el.style.setProperty('--reveal-delay', `${delay}ms`);
    revealTargets.add(el);
  });
}
addReveal('.section-label');
addReveal('.about-subtitle', 60);
addReveal('.profile-film,.profile-intro', 120);
addReveal('.profile-history', 180);
addReveal('.tools-list', 240);
['.project-category','.project-title','.project-description','.project-open','.project-image'].forEach((selector, i) => addReveal(selector, i * 60));
addReveal('.archive-intro', 60);
addReveal('.archive-category', 60);
addReveal('.slider-track', 120);
addReveal('.contact-title');
addReveal('.contact-copy', 60);
addReveal('.contact-links', 120);
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    revealObserver.unobserve(entry.target);
  });
}, {threshold:0, rootMargin:'0px 0px -24px 0px'});
function settleReducedMotion() {
  if (!motionPreference.matches) return;
  revealTargets.forEach(el => el.classList.add('is-visible'));
  revealObserver.disconnect();
}
revealTargets.forEach(el => revealObserver.observe(el));
settleReducedMotion();
motionPreference.addEventListener('change', settleReducedMotion);
// Keyboard navigation must never land on an invisible control.
document.addEventListener('focusin', event => {
  for (let el = event.target; el; el = el.parentElement) {
    if (revealTargets.has(el)) { el.classList.add('is-visible'); revealObserver.unobserve(el); }
  }
});
