(() => {
  'use strict';

  const work = document.getElementById('selected-work');
  const index = document.getElementById('paid-ads-cases');
  const filters = work.querySelector('.case-filters');
  const status = document.getElementById('filter-status');
  const cards = [...index.querySelectorAll('.selected-card')];
  const studies = [...work.querySelectorAll('.case-study')];
  let currentStudy = null;
  let returnLink = null;

  function track(event, data) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...data });
  }

  filters.addEventListener('click', event => {
    const choice = event.target.closest('button[data-filter]');
    if (!choice || choice.getAttribute('aria-pressed') === 'true') return;
    const category = choice.dataset.filter;
    filters.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button === choice));
    });
    cards.forEach(card => {
      card.hidden = category !== 'all' && !card.dataset.categories.split(' ').includes(category);
    });
    status.textContent = cards.filter(card => !card.hidden).length + ' case studies shown';
    track('case_study_filter', { category });
  });
  filters.hidden = false;

  // Keep real fragment links usable on first load, in history and without JavaScript.
  function showDestination(destination) {
    const next = destination?.closest('.case-study') || null;
    index.hidden = Boolean(next);
    studies.forEach(study => { study.hidden = study !== next; });
    if (next && next !== currentStudy) {
      const card = index.querySelector('a[href="#' + next.id + '"]').closest('.selected-card');
      track('case_study_view', { case_id: next.id, categories: card.dataset.categories });
    }
    currentStudy = next;
  }

  work.addEventListener('click', event => {
    if (!currentStudy || !event.target.closest('.evidence-trigger')) return;
    track('case_evidence_open', { case_id: currentStudy.id });
  });
  const initial = document.getElementById(location.hash.slice(1));
  showDestination(initial);
  if (initial) initial.scrollIntoView({ block: 'start' });

  try {
    const nav = document.getElementById('nav');
    const button = document.getElementById('hamburger');
    const links = document.getElementById('nav-links');
    if (!nav || !button || !links) return;

    const mobile = window.matchMedia('(max-width: 860px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const menuLinks = Array.from(links.querySelectorAll('a[href^="#"]'));
    const sections = Array.from(document.querySelectorAll('main > section[id]'));
    const sectionLinks = {
      'hive-experience': '#nahdi-role', 'independent-projects': '#nahdi-role', services: '#nahdi-role',
      'clients-managed': '#platforms', 'paid-ads-cases': '#selected-work',
      process: '#selected-work',
    };
    let currentHash;
    const markCurrent = (destination) => {
      const section = destination?.closest('main > section[id]');
      const hash = section && (sectionLinks[section.id] || `#${section.id}`);
      if (hash === currentHash) return;
      currentHash = hash;
      menuLinks.forEach((link) => {
        if (link.hash === hash) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    const focusDestination = (destination) => {
      if (!destination.hasAttribute('tabindex') && destination.tabIndex < 0) {
        destination.setAttribute('tabindex', '-1');
        destination.addEventListener('blur', () => {
          if (destination.getAttribute('tabindex') === '-1') destination.removeAttribute('tabindex');
        }, { once: true });
      }
      destination.focus({ preventScroll: true });
    };
    function restoreCard() {
      if (!returnLink || returnLink.closest('[hidden]')) return false;
      returnLink.closest('.selected-card').scrollIntoView({ block: 'center' });
      returnLink.focus({ preventScroll: true });
      markCurrent(work);
      return true;
    }
    const setOpen = (open) => {
      links.classList.toggle('open', open);
      button.setAttribute('aria-expanded', String(open));
    };
    const close = (restoreFocus = false) => {
      const wasOpen = links.classList.contains('open');
      setOpen(false);
      if (wasOpen && restoreFocus) button.focus({ preventScroll: true });
    };

    button.addEventListener('click', () => {
      setOpen(mobile.matches && !links.classList.contains('open'));
    });
    // Long page jumps should not keep visitors waiting through a full-page scroll.
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.altKey || link.hasAttribute('download') ||
          (link.target && link.target !== '_self')) return;
      let destination;
      try { destination = document.getElementById(decodeURIComponent(link.hash.slice(1))); }
      catch (_) { return; }
      if (!destination) return;
      event.preventDefault();
      close();
      const fromStudy = Boolean(currentStudy);
      if (destination.matches('.case-study')) {
        returnLink = link.closest('.selected-card') ? link : null;
        if (returnLink && location.hash !== '#selected-work') {
          window.history.replaceState(null, '', '#selected-work');
        }
      }
      if (window.location.hash !== link.hash) window.history.pushState(null, '', link.hash);
      showDestination(destination);
      if (fromStudy && link.closest('.case-study') && destination === work && restoreCard()) return;
      const shortJump = Math.abs(destination.getBoundingClientRect().top) < window.innerHeight * 1.5;
      destination.scrollIntoView({ behavior: shortJump && !reduced.matches ? 'smooth' : 'instant', block: 'start' });
      focusDestination(destination);
      markCurrent(destination);
    });
    document.addEventListener('click', (event) => {
      if (!nav.contains(event.target)) close();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && links.classList.contains('open')) {
        close(links.contains(document.activeElement) || document.activeElement === button);
      }
    });
    nav.addEventListener('focusout', (event) => {
      if (!nav.contains(event.relatedTarget)) close();
    });
    const onBreakpointChange = () => { if (!mobile.matches) close(); };
    if (mobile.addEventListener) mobile.addEventListener('change', onBreakpointChange);
    else mobile.addListener(onBreakpointChange);
    window.addEventListener('hashchange', () => {
      let id;
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch (_) {
        return;
      }
      const destination = document.getElementById(id || 'hero');
      if (!destination) return;
      close();
      const fromStudy = Boolean(currentStudy);
      showDestination(destination);
      if (fromStudy && destination === work && restoreCard()) return;
      destination.scrollIntoView({ block: 'start' });
      focusDestination(destination);
      markCurrent(destination);
    });

    button.setAttribute('aria-controls', links.id);
    setOpen(false);
    nav.classList.add('js-nav');
    if ('ResizeObserver' in window) {
      new ResizeObserver(([entry]) => {
        const height = entry.borderBoxSize?.[0]?.blockSize || nav.getBoundingClientRect().height;
        document.documentElement.style.setProperty('--nav-height', `${height}px`);
      }).observe(nav);
    }
    const updateLocation = () => {
      const line = Math.max(window.innerHeight * 0.2, nav.getBoundingClientRect().bottom + 16);
      let active;
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        active = sections[sections.length - 1];
      } else {
        for (let index = sections.length - 1; index >= 0; index--) {
          if (sections[index].getBoundingClientRect().top <= line) {
            active = sections[index];
            break;
          }
        }
      }
      markCurrent(active || sections[0]);
    };
    let locationFrame = null;
    const scheduleLocation = () => {
      if (locationFrame !== null) return;
      locationFrame = window.requestAnimationFrame(() => {
        locationFrame = null;
        updateLocation();
      });
    };
    window.addEventListener('scroll', scheduleLocation, { passive: true });
    window.addEventListener('resize', scheduleLocation);
    updateLocation();
  } catch (error) {
    console.warn('Preview navigation could not initialize.', error);
  }
})();

(() => {
  'use strict';

  try {
    if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const elements = Array.from(document.querySelectorAll('.reveal'));
    const seen = new WeakSet();
    const running = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting || reduced.matches || seen.has(target)) return;
        seen.add(target);
        observer.unobserve(target);
        try {
          const animation = target.animate([
            { opacity: 0.4, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'none' },
          ], { duration: 480, easing: 'cubic-bezier(0.22,1,0.36,1)' });
          running.add(animation);
          const forget = () => running.delete(animation);
          animation.addEventListener('finish', forget, { once: true });
          animation.addEventListener('cancel', forget, { once: true });
        } catch (error) {
          console.warn('An optional preview reveal was skipped.', error);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -32px 0px' });

    const sync = () => {
      observer.disconnect();
      if (reduced.matches) {
        running.forEach((animation) => animation.cancel());
        running.clear();
      } else {
        elements.forEach((element) => {
          if (!seen.has(element)) observer.observe(element);
        });
      }
    };
    if (reduced.addEventListener) reduced.addEventListener('change', sync);
    else reduced.addListener(sync);
    sync();
  } catch (error) {
    console.warn('Optional preview reveals could not initialize.', error);
  }
})();

(() => {
  'use strict';

  try {
    const lightbox = document.getElementById('image-lightbox');
    const panel = lightbox?.querySelector('.image-lightbox-panel');
    const viewport = document.getElementById('image-lightbox-viewport');
    const stage = viewport?.querySelector('.viewer-image-stage');
    const image = document.getElementById('image-lightbox-img');
    const title = document.getElementById('image-lightbox-title');
    const caption = document.getElementById('image-lightbox-caption');
    const percentage = document.getElementById('image-zoom');
    const position = document.getElementById('image-position');
    const actions = ['previous', 'next', 'out', 'in', 'fit', 'actual', 'close'];
    const controls = Object.fromEntries(actions.map((action) => [
      action, lightbox?.querySelector(`[data-viewer-action="${action}"]`),
    ]));
    if (!lightbox || !panel || !viewport || !stage || !image || !title || !caption ||
        !percentage || !position || actions.some((action) => !controls[action])) {
      console.warn('Evidence viewer is waiting for its complete markup contract.');
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const galleries = Array.from(document.querySelectorAll('.case-study'), (caseStudy) => ({
      title: caseStudy.querySelector('.cs-brand-tag')?.textContent.split(' - ')[0].trim() || 'Campaign evidence',
      screenshots: Array.from(caseStudy.querySelectorAll('.screenshot-wrap img, .evidence-card img, .ba-screenshot img')),
    }));
    const background = new Map();
    const epsilon = 0.001;
    let state = 'closed';
    let current = 0;
    let activeGallery;
    let returnFocus = null;
    let exitTimer = null;
    let entranceFrame = null;
    let loadVersion = 0;
    let ready = false;
    let fit = 1;
    let zoom = 1;
    let zoomMode = 'fit';
    let bodyWasLocked = false;
    let backdropPressed = false;

    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', title.id);
    panel.setAttribute('aria-describedby', caption.id);
    panel.tabIndex = -1;
    viewport.tabIndex = 0;
    percentage.setAttribute('aria-live', 'polite');

    function getCaption(source) {
      const container = source.closest('.screenshot-frame,.screenshot-pair-card,.evidence-card,.ba-card,.case-study');
      const label = container?.querySelector('.screenshot-label,.ba-label,.cs-brand-tag')?.textContent.trim();
      return label || source.alt || 'Evidence screenshot';
    }

    function updateControls() {
      controls.previous.disabled = current <= 0;
      controls.next.disabled = current >= activeGallery.screenshots.length - 1;
      controls.out.disabled = !ready || zoom <= fit + epsilon;
      controls.in.disabled = !ready || zoom >= Math.max(4, fit) - epsilon;
      controls.fit.disabled = !ready || Math.abs(zoom - fit) < epsilon;
      controls.actual.disabled = !ready || Math.abs(zoom - 1) < epsilon;
      const zoomLabel = ready ? Math.round(zoom * 100) + '%' : 'Loading…';
      if (percentage.textContent !== zoomLabel) percentage.textContent = zoomLabel;
      const counter = (current + 1) + ' of ' + activeGallery.screenshots.length;
      if (position.textContent !== counter) position.textContent = counter;
    }

    function availableSize() {
      const style = window.getComputedStyle(viewport);
      const number = (value) => Number.parseFloat(value) || 0;
      return {
        width: Math.max(1, viewport.clientWidth - number(style.paddingLeft) - number(style.paddingRight)),
        height: Math.max(1, viewport.clientHeight - number(style.paddingTop) - number(style.paddingBottom)),
      };
    }

    function measureFit() {
      const size = availableSize();
      fit = Math.min(1, size.width / image.naturalWidth, size.height / image.naturalHeight);
      return size;
    }

    function renderZoom(center = null) {
      if (!ready) return;
      const size = availableSize();
      const width = image.naturalWidth * zoom;
      const height = image.naturalHeight * zoom;
      image.style.width = `${width}px`;
      image.style.height = `${height}px`;
      stage.style.width = `${Math.max(size.width, width)}px`;
      stage.style.height = `${Math.max(size.height, height)}px`;
      if (center) {
        viewport.scrollLeft = center.x * Math.max(size.width, width) - viewport.clientWidth / 2;
        viewport.scrollTop = center.y * Math.max(size.height, height) - viewport.clientHeight / 2;
      } else {
        viewport.scrollLeft = 0;
        viewport.scrollTop = 0;
      }
      updateControls();
    }

    function setZoom(value, mode) {
      if (!ready || state !== 'open') return;
      const size = availableSize();
      const center = {
        x: (viewport.scrollLeft + viewport.clientWidth / 2) / Math.max(size.width, image.naturalWidth * zoom),
        y: (viewport.scrollTop + viewport.clientHeight / 2) / Math.max(size.height, image.naturalHeight * zoom),
      };
      zoom = Math.min(Math.max(4, fit), Math.max(fit, value));
      zoomMode = mode;
      renderZoom(mode === 'fit' ? null : center);
    }

    function finishLoading(version) {
      if (version !== loadVersion || state !== 'open' || ready ||
          !image.complete || !image.naturalWidth || !image.naturalHeight) return;
      ready = true;
      image.hidden = false;
      viewport.removeAttribute('aria-busy');
      measureFit();
      zoom = fit;
      zoomMode = 'fit';
      renderZoom();
    }

    function showScreenshot(index) {
      const { screenshots } = activeGallery;
      current = Math.max(0, Math.min(index, screenshots.length - 1));
      const source = screenshots[current];
      const version = ++loadVersion;
      ready = false;
      viewport.setAttribute('aria-busy', 'true');
      title.textContent = activeGallery.title;
      caption.textContent = getCaption(source);
      image.hidden = true;
      image.alt = source.alt || 'Evidence screenshot';
      image.style.removeProperty('width');
      image.style.removeProperty('height');
      stage.style.removeProperty('width');
      stage.style.removeProperty('height');
      viewport.scrollTop = 0;
      viewport.scrollLeft = 0;
      updateControls();
      image.onload = () => finishLoading(version);
      image.onerror = () => {
        if (version !== loadVersion || state !== 'open') return;
        viewport.removeAttribute('aria-busy');
        percentage.textContent = 'Unavailable';
        caption.textContent = 'This screenshot could not load. Try another screenshot, or reopen the viewer to retry.';
      };
      image.src = source.dataset.fullSrc || source.currentSrc || source.src;
      if (image.decode) {
        image.decode().then(() => finishLoading(version)).catch(() => {
          // load/error also covers browsers that reject decode prematurely.
          finishLoading(version);
        });
      }
      finishLoading(version);
    }

    function lockBackground() {
      bodyWasLocked = document.body.classList.contains('lightbox-open');
      Array.from(document.body.children).forEach((sibling) => {
        if (sibling === lightbox || sibling.contains(lightbox)) return;
        background.set(sibling, sibling.inert);
        sibling.inert = true;
      });
      document.body.classList.add('lightbox-open');
    }

    function open(gallery, index, trigger) {
      window.clearTimeout(exitTimer);
      exitTimer = null;
      if (entranceFrame !== null) window.cancelAnimationFrame(entranceFrame);
      if (state === 'closed') lockBackground();
      returnFocus = trigger;
      activeGallery = gallery;
      state = 'open';
      lightbox.hidden = false;
      lightbox.setAttribute('aria-hidden', 'false');
      showScreenshot(index);
      controls.close.focus({ preventScroll: true });
      // Commit the closed style before the next-frame opacity transition.
      void lightbox.offsetWidth;
      entranceFrame = window.requestAnimationFrame(() => {
        entranceFrame = null;
        if (state === 'open') lightbox.classList.add('open');
      });
    }

    function finishClose() {
      if (state !== 'closing') return;
      exitTimer = null;
      state = 'closed';
      lightbox.hidden = true;
      lightbox.setAttribute('aria-hidden', 'true');
      viewport.removeAttribute('aria-busy');
      image.onload = null;
      image.onerror = null;
      image.hidden = true;
      image.removeAttribute('src');
      background.forEach((wasInert, sibling) => { sibling.inert = wasInert; });
      background.clear();
      document.body.classList.toggle('lightbox-open', bodyWasLocked);
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      returnFocus = null;
    }

    function close() {
      if (state !== 'open') return;
      state = 'closing';
      ++loadVersion;
      if (entranceFrame !== null) window.cancelAnimationFrame(entranceFrame);
      entranceFrame = null;
      lightbox.classList.remove('open');
      if (reduced.matches) finishClose();
      else exitTimer = window.setTimeout(finishClose, 200);
    }

    function perform(action) {
      if (state !== 'open' || controls[action]?.disabled) return;
      switch (action) {
        case 'previous': showScreenshot(current - 1); break;
        case 'next': showScreenshot(current + 1); break;
        case 'out': setZoom(zoom / 1.35, 'custom'); break;
        case 'in': setZoom(zoom * 1.35, 'custom'); break;
        case 'fit': setZoom(fit, 'fit'); break;
        case 'actual': setZoom(1, 'actual'); break;
        case 'close': close(); break;
      }
    }

    function focusableElements() {
      return Array.from(panel.querySelectorAll(
        'button,a[href],input,select,textarea,[tabindex]'
      )).filter((element) => !element.disabled && element.tabIndex >= 0 &&
        !element.closest('[hidden],[inert]') && element.getClientRects().length > 0);
    }

    function keepFocusUsable() {
      const active = document.activeElement;
      if (panel.contains(active) && active.disabled) controls.close.focus({ preventScroll: true });
    }

    actions.forEach((action) => {
      controls[action].addEventListener('click', () => {
        perform(action);
        keepFocusUsable();
      });
    });
    galleries.forEach((gallery) => {
      gallery.screenshots.forEach((source, index) => {
        let trigger = source.closest('button');
        if (!trigger) {
          // An image link already provides a way to inspect the evidence.
          if (source.closest('a[href]')) return;
          trigger = document.createElement('button');
          source.before(trigger);
          trigger.append(source);
        }
        const hint = document.createElement('span');
        hint.className = 'evidence-trigger-hint';
        hint.textContent = 'Zoom';
        hint.setAttribute('aria-hidden', 'true');
        trigger.append(hint);
        trigger.classList.add('evidence-trigger');
        trigger.type = 'button';
        trigger.setAttribute('aria-label', 'Inspect ' + (source.alt || getCaption(source)));
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-controls', lightbox.id);
        trigger.addEventListener('click', () => open(gallery, index, trigger));
      });
    });

    lightbox.addEventListener('pointerdown', (event) => {
      backdropPressed = event.target === lightbox;
    });
    lightbox.addEventListener('pointercancel', () => { backdropPressed = false; });
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox && backdropPressed) close();
      backdropPressed = false;
    });
    document.addEventListener('focusin', (event) => {
      if (state !== 'closed' && !panel.contains(event.target)) {
        controls.close.focus({ preventScroll: true });
      }
    });
    document.addEventListener('keydown', (event) => {
      if (state === 'closed') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === 'Tab') {
        const focusable = focusableElements();
        const first = focusable[0] || panel;
        const last = focusable[focusable.length - 1] || panel;
        const active = document.activeElement;
        if (event.shiftKey && (active === first || !focusable.includes(active))) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!event.shiftKey && (active === last || !focusable.includes(active))) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
        return;
      }
      if (state !== 'open' || event.ctrlKey || event.metaKey || event.altKey ||
          event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')) return;
      let action;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        if (event.shiftKey) return;
        if (viewport.contains(event.target) && ready && zoom > fit + epsilon) return;
        action = event.key === 'ArrowLeft' ? 'previous' : 'next';
      } else if (event.key === '+' || event.key === '=') action = 'in';
      else if (event.key === '-') action = 'out';
      else if (event.key === '0') action = 'fit';
      if (action) {
        event.preventDefault();
        perform(action);
        keepFocusUsable();
      }
    });

    const resize = () => {
      if (state !== 'open' || !ready) return;
      measureFit();
      if (zoomMode === 'fit') zoom = fit;
      else zoom = Math.min(Math.max(4, fit), Math.max(fit, zoom));
      renderZoom();
      keepFocusUsable();
    };
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(viewport);
    else window.addEventListener('resize', resize);
    const onPreferenceChange = () => {
      if (state === 'closing' && reduced.matches) {
        window.clearTimeout(exitTimer);
        finishClose();
      }
    };
    if (reduced.addEventListener) reduced.addEventListener('change', onPreferenceChange);
    else reduced.addListener(onPreferenceChange);
  } catch (error) {
    console.warn('Preview evidence viewer could not initialize.', error);
  }
})();

(() => {
  const chatLink = document.querySelector('[data-whatsapp-cta]');
  const dialog = document.getElementById('audit-dialog');
  const emit = (event, ctaLocation) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, cta_location: ctaLocation });
  };

  chatLink.addEventListener('click', () => emit('whatsapp_click', chatLink.dataset.whatsappCta));
  if (typeof dialog.showModal !== 'function') return;

  const form = document.getElementById('audit-form');
  const title = document.getElementById('audit-title');
  const status = form.querySelector('[data-audit-status]');
  const fields = ['full_name', 'business_email', 'website', 'budget', 'audit_type']
    .map(name => form.elements.namedItem(name));
  const [name, email, website, budget, auditType] = fields;
  const auditTypes = new Set(Array.from(auditType.options, option => option.value).filter(Boolean));
  let opener;
  let started = false;
  let pressedBackdrop = false;

  const websiteUrl = value => {
    const text = value.trim();
    if (!text || /\s/.test(text)) return '';
    const address = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : 'https://' + text;
    try {
      const url = new URL(address);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
      return url.hostname.includes('.') ? url.href : '';
    } catch {
      return '';
    }
  };

  const errorFor = field => {
    const value = field.value.trim();
    switch (field) {
      case name:
        return value && value.length <= name.maxLength ? '' : 'Enter your full name.';
      case email:
        return value && value.length <= email.maxLength && !email.validity.typeMismatch
          ? '' : 'Enter a valid business email address.';
      case website:
        return value.length <= website.maxLength && websiteUrl(value)
          ? '' : 'Enter a website address such as example.com.';
      case budget:
        return !value || (value.length <= budget.maxLength && /\p{Nd}/u.test(value))
          ? '' : 'Enter an amount or range, such as 50,000 EGP.';
      default:
        return auditTypes.has(value) ? '' : 'Choose the kind of audit you need.';
    }
  };

  const showError = (field, message) => {
    const error = document.getElementById(field.getAttribute('aria-describedby'));
    error.textContent = message;
    error.hidden = !message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  };

  document.querySelectorAll('[data-audit-open]').forEach(link => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = link.className;
    button.textContent = link.textContent;
    button.dataset.auditOpen = link.dataset.auditOpen;
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', dialog.id);
    link.replaceWith(button);

    button.addEventListener('click', () => {
      opener = button;
      started = false;
      dialog.showModal();
      title.focus();
      emit('free_audit_click', opener.dataset.auditOpen);
    });
  });

  dialog.querySelector('[data-audit-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('pointerdown', event => {
    pressedBackdrop = event.target === dialog;
  });
  dialog.addEventListener('click', event => {
    if (pressedBackdrop && event.target === dialog) dialog.close();
    pressedBackdrop = false;
  });
  dialog.addEventListener('close', () => {
    fields.forEach(field => showError(field, ''));
    status.textContent = '';
    opener?.focus({ preventScroll: true });
  });

  const startForm = () => {
    if (started) return;
    started = true;
    emit('audit_form_start', opener.dataset.auditOpen);
  };
  const onEdit = ({ target }) => {
    if (!fields.includes(target)) return;
    if (target.value.trim()) startForm();
    if (target.hasAttribute('aria-invalid')) showError(target, errorFor(target));
    if (status.textContent && !form.querySelector('[aria-invalid]')) status.textContent = '';
  };
  form.addEventListener('input', onEdit);
  form.addEventListener('change', onEdit);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const invalid = fields.filter(field => {
      const message = errorFor(field);
      showError(field, message);
      return Boolean(message);
    });
    if (invalid.length) {
      status.textContent = 'Check the highlighted fields.';
      invalid[0].focus();
      return;
    }

    const lines = [
      "Hi Yousef, I'd like to request a free marketing audit.",
      '',
      'Audit type: ' + auditType.value,
      'Full name: ' + name.value.trim(),
      'Business email: ' + email.value.trim(),
      'Website: ' + websiteUrl(website.value)
    ];
    if (budget.value.trim()) lines.push('Monthly advertising budget: ' + budget.value.trim());
    startForm();
    emit('audit_whatsapp_redirect', opener.dataset.auditOpen);
    const handoff = new URL(chatLink.href);
    handoff.search = '?text=' + encodeURIComponent(lines.join('\n'));
    window.location.assign(handoff.href);
  });
})();

(() => {
  'use strict';

  // Keep local and staging previews out of production visitor counts.
  if (window.location.protocol !== 'https:' ||
      !['yousefemara.com', 'www.yousefemara.com'].includes(window.location.hostname) ||
      document.getElementById('vercel-web-analytics')) return;

  window.va = window.va || function () {
    (window.vaq = window.vaq || []).push(arguments);
  };
  const script = document.createElement('script');
  script.id = 'vercel-web-analytics';
  script.async = true;
  script.src = '/_vercel/insights/script.js';
  document.head.append(script);
})();
