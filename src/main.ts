import campusTourVideoUrl from './assets/videos/campus-tour.mp4';

type ProgramLevel = 'UG' | 'PG';
type EnquiryIntent = 'callback' | 'visit';

const OFFER_DEADLINE_MS = new Date('2026-12-18T23:59:59+05:30').getTime();

const PROGRAM_META: Record<string, { name: string; level: ProgramLevel }> = {
  'bs-ai': { name: 'B.S. Artificial Intelligence', level: 'UG' },
  'bs-cs': { name: 'B.S. Computer Science (Focus: Artificial Intelligence)', level: 'UG' },
  'bs-ba': { name: 'B.S. Business Administration', level: 'UG' },
  'bs-bit': { name: 'B.S. Business and Information Technology', level: 'UG' },
  'mas-ai': { name: 'M.A.S. Artificial Intelligence', level: 'PG' },
  'ms-cs': { name: 'M.S. Computer Science (Focus: Artificial Intelligence)', level: 'PG' },
  mba: { name: 'M.B.A.', level: 'PG' },
};

const FIRST_PROGRAM_BY_LEVEL: Record<ProgramLevel, string> = {
  UG: 'bs-ai',
  PG: 'mas-ai',
};

const ALERT_ICON_SVG =
  '<svg class="h-3.5 w-3.5 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>';

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

function getTodayIsoLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isWeekdayIso(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dayOfWeek = dt.getDay();
  return dayOfWeek >= 1 && dayOfWeek <= 5;
}

function scrollToId(elementId: string): void {
  const target = document.getElementById(elementId);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/* -------------------------------------------------------------------------- */
/* 1. Live Countdown Timer                                                    */
/* -------------------------------------------------------------------------- */
function initCountdown(): void {
  const daysEls = document.querySelectorAll<HTMLElement>('[data-countdown-days]');
  const hoursEls = document.querySelectorAll<HTMLElement>('[data-countdown-hours]');
  const minsEls = document.querySelectorAll<HTMLElement>('[data-countdown-mins]');
  const secsEls = document.querySelectorAll<HTMLElement>('[data-countdown-secs]');
  const inlineEls = document.querySelectorAll<HTMLElement>('[data-countdown-inline]');

  const update = () => {
    const diff = OFFER_DEADLINE_MS - Date.now();
    let days = 0;
    let hours = 0;
    let minutes = 0;
    let seconds = 0;

    if (diff > 0) {
      const totalSeconds = Math.floor(diff / 1000);
      days = Math.floor(totalSeconds / 86400);
      hours = Math.floor((totalSeconds % 86400) / 3600);
      minutes = Math.floor((totalSeconds % 3600) / 60);
      seconds = totalSeconds % 60;
    }

    const d = padTwo(days);
    const h = padTwo(hours);
    const m = padTwo(minutes);
    const s = padTwo(seconds);
    const inlineText = `${d}d : ${h}h : ${m}m : ${s}s`;

    daysEls.forEach((el) => (el.textContent = d));
    hoursEls.forEach((el) => (el.textContent = h));
    minsEls.forEach((el) => (el.textContent = m));
    secsEls.forEach((el) => (el.textContent = s));
    inlineEls.forEach((el) => (el.textContent = inlineText));
  };

  update();
  window.setInterval(update, 1000);
}

/* -------------------------------------------------------------------------- */
/* 2. Hero Vikhroli Campus Tour Video (Deferred Post-Paint Load + Sound)      */
/* -------------------------------------------------------------------------- */
function initHeroVideo(): void {
  const wrapper = document.getElementById('hero-video-wrapper');
  const video = document.getElementById('hero-campus-video') as HTMLVideoElement | null;
  const soundBtn = document.getElementById('hero-video-sound-btn');
  if (!wrapper || !video || !soundBtn) return;

  let isMuted = true;
  let isLoaded = false;
  let isInView = true;
  video.defaultMuted = true;
  video.muted = true;

  const ensureVideoLoaded = (forcePlay = false) => {
    if (!isLoaded) {
      video.src = campusTourVideoUrl;
      video.preload = 'metadata';
      video.load();
      isLoaded = true;
    }
    if (isInView || forcePlay) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Poster frame stays visible if browser blocks autoplay
        });
      }
    }
  };

  // Defer attaching video src until after initial paint so LCP poster & fonts load instantaneously
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  const saveData = Boolean(connection?.saveData);

  if (!saveData) {
    const scheduleLoad = () => {
      const ric = (
        window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (typeof ric === 'function') {
        ric(() => ensureVideoLoaded(false), { timeout: 600 });
      } else {
        window.setTimeout(() => ensureVideoLoaded(false), 180);
      }
    };

    if (document.readyState === 'complete') {
      scheduleLoad();
    } else {
      window.addEventListener('load', scheduleLoad, { once: true });
    }
  }

  const playObserver = new IntersectionObserver(
    (entries) => {
      isInView = entries[0]?.isIntersecting ?? false;
      if (!isLoaded) return;
      if (isInView) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else if (!video.paused) {
        video.pause();
      }
    },
    { threshold: 0.2 }
  );
  playObserver.observe(wrapper);

  const iconOn = soundBtn.querySelector<HTMLElement>('[data-icon="sound-on"]');
  const iconOff = soundBtn.querySelector<HTMLElement>('[data-icon="sound-off"]');
  const labelEl = soundBtn.querySelector<HTMLElement>('[data-label]');

  soundBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    video.muted = isMuted;
    ensureVideoLoaded(true);
    soundBtn.setAttribute('aria-pressed', String(!isMuted));
    soundBtn.setAttribute(
      'aria-label',
      isMuted ? 'Turn campus tour sound on' : 'Mute campus tour video'
    );
    if (iconOn) iconOn.classList.toggle('hidden', !isMuted);
    if (iconOff) iconOff.classList.toggle('hidden', isMuted);
    if (labelEl) labelEl.textContent = isMuted ? 'Sound on' : 'Sound off';
  });
}

/* -------------------------------------------------------------------------- */
/* 3. Mobile Sticky Bottom Bar                                                */
/* -------------------------------------------------------------------------- */
function initMobileStickyBar(): void {
  const hero = document.getElementById('hero-section');
  const stickyBar = document.getElementById('mobile-sticky-bar');
  if (!hero || !stickyBar) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (!entry) return;
      const show = !entry.isIntersecting;
      stickyBar.classList.toggle('translate-y-0', show);
      stickyBar.classList.toggle('translate-y-full', !show);
      stickyBar.classList.toggle('pointer-events-none', !show);
      stickyBar.setAttribute('aria-hidden', String(!show));
    },
    { threshold: 0.08 }
  );

  observer.observe(hero);
}

/* -------------------------------------------------------------------------- */
/* 4. Mobile Infinite Marquee (Dynamic Clone on Mobile + Touch Pause)         */
/* -------------------------------------------------------------------------- */
function initMarquees(): void {
  const mobileQuery = window.matchMedia('(max-width: 767px)');
  const viewports = document.querySelectorAll<HTMLElement>('[data-marquee-viewport]');

  const ensureClones = () => {
    if (!mobileQuery.matches) return;
    viewports.forEach((viewport) => {
      const track = viewport.querySelector<HTMLElement>('[data-marquee-track]');
      const source = viewport.querySelector<HTMLElement>('[data-marquee-source]');
      if (!track || !source || track.querySelector('.marquee-duplicate')) return;

      const clone = source.cloneNode(true) as HTMLElement;
      clone.removeAttribute('data-marquee-source');
      clone.classList.add('marquee-duplicate');
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('img').forEach((img) => {
        img.alt = '';
      });
      track.appendChild(clone);
    });
  };

  viewports.forEach((viewport) => {
    const track = viewport.querySelector<HTMLElement>('[data-marquee-track]');
    if (!track) return;

    const pause = () => track.setAttribute('data-paused', 'true');
    const resume = () => track.setAttribute('data-paused', 'false');

    viewport.addEventListener('touchstart', pause, { passive: true });
    viewport.addEventListener('touchend', resume, { passive: true });
    viewport.addEventListener('touchcancel', resume, { passive: true });
  });

  ensureClones();
  mobileQuery.addEventListener('change', ensureClones);
}

/* -------------------------------------------------------------------------- */
/* 5. Rankings Animated Count-Up Numbers                                      */
/* -------------------------------------------------------------------------- */
function initCountUpNumbers(): void {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const targets = document.querySelectorAll<HTMLElement>('[data-count-target]');
  targets.forEach((el) => {
    const targetVal = Number(el.dataset.countTarget);
    if (!Number.isFinite(targetVal)) return;

    let animated = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !animated) {
          animated = true;
          const start = performance.now();
          const duration = 650;
          const from = targetVal > 1000 ? Math.floor(targetVal * 0.72) : 0;

          const tick = (now: number) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(from + (targetVal - from) * eased);
            el.textContent = current.toLocaleString('en-IN');
            if (progress < 1) {
              window.requestAnimationFrame(tick);
            }
          };

          window.requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
  });
}

/* -------------------------------------------------------------------------- */
/* 6. Shared Enquiry State & Dual Synced Lead Forms                           */
/* -------------------------------------------------------------------------- */
function initEnquiryForms() {
  let sharedIntent: EnquiryIntent = 'callback';
  let sharedLevel: ProgramLevel = 'UG';
  let sharedProgramId = '';

  const todayIso = getTodayIsoLocal();
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-enquiry-card]'));
  const submittedIntents = new Map<HTMLElement, EnquiryIntent | null>();

  const setFieldError = (
    card: HTMLElement,
    fieldName: string,
    message: string | null
  ) => {
    const errEl = card.querySelector<HTMLElement>(`[data-error-for="${fieldName}"]`);
    const input = card.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${fieldName}"]`);
    const mobileWrapper =
      fieldName === 'mobile' ? card.querySelector<HTMLElement>('[data-mobile-wrapper]') : null;

    if (errEl) {
      if (message) {
        errEl.innerHTML = `${ALERT_ICON_SVG}<span>${message}</span>`;
        errEl.classList.remove('hidden');
      } else {
        errEl.innerHTML = '';
        errEl.classList.add('hidden');
      }
    }

    if (input) {
      input.setAttribute('aria-invalid', String(Boolean(message)));
      if (fieldName !== 'consent' && fieldName !== 'mobile') {
        const isVisitField = fieldName === 'visitDate' || fieldName === 'visitSlot';
        input.classList.toggle('border-[#CC1F2F]', Boolean(message));
        input.classList.toggle('bg-[#FFF7F7]', Boolean(message));
        input.classList.toggle('border-[#DDD7CE]', !message);
        if (isVisitField) {
          input.classList.toggle('bg-white', !message);
        } else {
          input.classList.toggle('bg-[#FAF8F5]', !message);
        }
      }
    }

    if (mobileWrapper) {
      mobileWrapper.classList.toggle('border-[#CC1F2F]', Boolean(message));
      mobileWrapper.classList.toggle('bg-[#FFF7F7]', Boolean(message));
      mobileWrapper.classList.toggle('border-[#DDD7CE]', !message);
      mobileWrapper.classList.toggle('bg-[#FAF8F5]', !message);
    }
  };

  const syncAllCards = () => {
    cards.forEach((card) => {
      // Reopen submitted card if user switched intent externally (e.g. clicked "Book a Campus Visit")
      const prevSubmitted = submittedIntents.get(card) ?? null;
      if (prevSubmitted && prevSubmitted !== sharedIntent) {
        submittedIntents.set(card, null);
        card.querySelector('[data-form-success]')?.classList.add('hidden');
        card.querySelector('[data-enquiry-form]')?.classList.remove('hidden');
      }

      // Intent buttons
      card.querySelectorAll<HTMLButtonElement>('[data-intent-btn]').forEach((btn) => {
        const isActive = btn.dataset.intentBtn === sharedIntent;
        btn.setAttribute('aria-checked', String(isActive));
        btn.classList.toggle('bg-[#CC1F2F]', isActive);
        btn.classList.toggle('text-white', isActive);
        btn.classList.toggle('shadow-sm', isActive);
        btn.classList.toggle('text-[#59554F]', !isActive);
        btn.classList.toggle('hover:text-[#1A1A1A]', !isActive);
      });

      // Visit hint & fields
      const isVisit = sharedIntent === 'visit';
      card.querySelector('[data-visit-hint]')?.classList.toggle('hidden', !isVisit);
      card.querySelector('[data-visit-fields]')?.classList.toggle('hidden', !isVisit);
      if (!isVisit) {
        setFieldError(card, 'visitDate', null);
        setFieldError(card, 'visitSlot', null);
      }

      // Submit label
      const submitLabelEl = card.querySelector<HTMLElement>('[data-submit-label]');
      if (submitLabelEl) {
        submitLabelEl.textContent = isVisit
          ? 'Request Campus Visit'
          : card.dataset.defaultSubmit || 'Submit Enquiry';
      }

      // Level buttons
      card.querySelectorAll<HTMLButtonElement>('[data-level-btn]').forEach((btn) => {
        const isActive = btn.dataset.levelBtn === sharedLevel;
        btn.setAttribute('aria-checked', String(isActive));
        btn.classList.toggle('bg-[#1A1A1A]', isActive);
        btn.classList.toggle('text-white', isActive);
        btn.classList.toggle('shadow-sm', isActive);
        btn.classList.toggle('text-[#59554F]', !isActive);
        btn.classList.toggle('hover:text-[#1A1A1A]', !isActive);

        const sub = btn.querySelector<HTMLElement>('[data-level-sub]');
        if (sub) {
          sub.classList.toggle('text-white/85', isActive);
          sub.classList.toggle('text-[#59554F]', !isActive);
        }
      });

      // Program dropdown
      const programSelect = card.querySelector<HTMLSelectElement>('select[name="program"]');
      if (programSelect && programSelect.value !== sharedProgramId) {
        programSelect.value = sharedProgramId;
      }
      if (sharedProgramId) {
        setFieldError(card, 'program', null);
      }
    });
  };

  cards.forEach((card) => {
    submittedIntents.set(card, null);
    const form = card.querySelector<HTMLFormElement>('[data-enquiry-form]');
    const successPanel = card.querySelector<HTMLElement>('[data-form-success]');
    if (!form || !successPanel) return;

    const visitDateInput = form.querySelector<HTMLInputElement>('input[name="visitDate"]');
    if (visitDateInput) {
      visitDateInput.min = todayIso;
      visitDateInput.addEventListener('change', () => {
        const val = visitDateInput.value;
        if (val && !isWeekdayIso(val)) {
          setFieldError(
            card,
            'visitDate',
            'Campus visits are available Monday-Friday only. Please pick a weekday.'
          );
        } else {
          setFieldError(card, 'visitDate', null);
        }
      });
    }

    const visitSlotSelect = form.querySelector<HTMLSelectElement>('select[name="visitSlot"]');
    visitSlotSelect?.addEventListener('change', () => {
      if (visitSlotSelect.value) setFieldError(card, 'visitSlot', null);
    });

    const fullNameInput = form.querySelector<HTMLInputElement>('input[name="fullName"]');
    fullNameInput?.addEventListener('input', () => setFieldError(card, 'fullName', null));

    const mobileInput = form.querySelector<HTMLInputElement>('input[name="mobile"]');
    mobileInput?.addEventListener('input', () => {
      mobileInput.value = mobileInput.value.replace(/\D/g, '').slice(0, 10);
      setFieldError(card, 'mobile', null);
    });

    const emailInput = form.querySelector<HTMLInputElement>('input[name="email"]');
    emailInput?.addEventListener('input', () => setFieldError(card, 'email', null));

    const cityInput = form.querySelector<HTMLInputElement>('input[name="city"]');
    cityInput?.addEventListener('input', () => setFieldError(card, 'city', null));

    const consentInput = form.querySelector<HTMLInputElement>('input[name="consent"]');
    consentInput?.addEventListener('change', () => setFieldError(card, 'consent', null));

    const programSelect = form.querySelector<HTMLSelectElement>('select[name="program"]');
    programSelect?.addEventListener('change', () => {
      const val = programSelect.value;
      sharedProgramId = val;
      if (val && PROGRAM_META[val]) {
        sharedLevel = PROGRAM_META[val].level;
      }
      syncAllCards();
    });

    // Intent buttons
    card.querySelectorAll<HTMLButtonElement>('[data-intent-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextIntent = btn.dataset.intentBtn as EnquiryIntent;
        if (nextIntent === 'callback' || nextIntent === 'visit') {
          sharedIntent = nextIntent;
          syncAllCards();
        }
      });
    });

    // Level buttons
    card.querySelectorAll<HTMLButtonElement>('[data-level-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLevel = btn.dataset.levelBtn as ProgramLevel;
        if (nextLevel !== 'UG' && nextLevel !== 'PG') return;
        const currentMeta = PROGRAM_META[sharedProgramId];
        sharedLevel = nextLevel;
        if (!currentMeta || currentMeta.level !== nextLevel) {
          sharedProgramId = FIRST_PROGRAM_BY_LEVEL[nextLevel];
        }
        syncAllCards();
      });
    });

    // Form submit & validation
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let hasError = false;

      const trimmedName = (fullNameInput?.value ?? '').trim();
      const cleanedMobile = (mobileInput?.value ?? '').replace(/\D/g, '');
      const trimmedEmail = (emailInput?.value ?? '').trim();
      const trimmedCity = (cityInput?.value ?? '').trim();
      const visitDate = visitDateInput?.value ?? '';
      const visitSlot = visitSlotSelect?.value ?? '';
      const consent = consentInput?.checked ?? false;

      if (trimmedName.length < 2) {
        setFieldError(card, 'fullName', 'Please enter your full name.');
        hasError = true;
      } else {
        setFieldError(card, 'fullName', null);
      }

      if (!/^[6-9]\d{9}$/.test(cleanedMobile)) {
        setFieldError(card, 'mobile', 'Please enter a valid 10-digit Indian mobile number.');
        hasError = true;
      } else {
        setFieldError(card, 'mobile', null);
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setFieldError(card, 'email', 'Please enter a valid email address.');
        hasError = true;
      } else {
        setFieldError(card, 'email', null);
      }

      if (trimmedCity.length < 2) {
        setFieldError(card, 'city', 'Please enter your city.');
        hasError = true;
      } else {
        setFieldError(card, 'city', null);
      }

      if (!sharedProgramId) {
        setFieldError(card, 'program', 'Please choose a program of interest.');
        hasError = true;
      } else {
        setFieldError(card, 'program', null);
      }

      if (sharedIntent === 'visit') {
        if (!visitDate) {
          setFieldError(
            card,
            'visitDate',
            'Please select a preferred weekday for your campus visit.'
          );
          hasError = true;
        } else if (visitDate < todayIso) {
          setFieldError(card, 'visitDate', 'Please select today or a future weekday.');
          hasError = true;
        } else if (!isWeekdayIso(visitDate)) {
          setFieldError(
            card,
            'visitDate',
            'Campus visits are available Monday-Friday only. Please pick a weekday.'
          );
          hasError = true;
        } else {
          setFieldError(card, 'visitDate', null);
        }

        if (!visitSlot) {
          setFieldError(card, 'visitSlot', 'Please select a preferred time slot.');
          hasError = true;
        } else {
          setFieldError(card, 'visitSlot', null);
        }
      }

      if (!consent) {
        setFieldError(
          card,
          'consent',
          'Please confirm consent so an admissions advisor can contact you.'
        );
        hasError = true;
      } else {
        setFieldError(card, 'consent', null);
      }

      if (hasError) return;

      // Show success state
      submittedIntents.set(card, sharedIntent);
      const titleEl = successPanel.querySelector<HTMLElement>('[data-success-title]');
      const msgEl = successPanel.querySelector<HTMLElement>('[data-success-message]');
      const slotRow = successPanel.querySelector<HTMLElement>('[data-success-slot-row]');
      const slotVal = successPanel.querySelector<HTMLElement>('[data-success-slot]');
      const progRow = successPanel.querySelector<HTMLElement>('[data-success-program-row]');
      const progVal = successPanel.querySelector<HTMLElement>('[data-success-program]');

      if (titleEl) {
        titleEl.textContent =
          sharedIntent === 'visit' ? 'Campus visit requested' : 'Enquiry received';
      }
      if (msgEl) {
        msgEl.textContent =
          sharedIntent === 'visit'
            ? 'Your campus visit request is received. Our team will confirm your slot shortly.'
            : 'Thank you, an admissions advisor will call you within 24 hours.';
      }
      if (slotRow && slotVal) {
        if (sharedIntent === 'visit' && visitDate && visitSlot) {
          slotVal.textContent = `${visitDate} \u00B7 ${visitSlot}`;
          slotRow.classList.remove('hidden');
        } else {
          slotRow.classList.add('hidden');
        }
      }
      if (progRow && progVal) {
        const meta = PROGRAM_META[sharedProgramId];
        if (meta) {
          progVal.textContent = `${meta.name} (${meta.level})`;
          progRow.classList.remove('hidden');
        } else {
          progRow.classList.add('hidden');
        }
      }

      form.classList.add('hidden');
      successPanel.classList.remove('hidden');
    });

    // Reset button
    const resetBtn = successPanel.querySelector<HTMLButtonElement>('[data-form-reset]');
    resetBtn?.addEventListener('click', () => {
      submittedIntents.set(card, null);
      form.reset();
      if (consentInput) consentInput.checked = true;
      if (programSelect) programSelect.value = sharedProgramId;
      successPanel.classList.add('hidden');
      form.classList.remove('hidden');
      syncAllCards();
    });
  });

  syncAllCards();

  return {
    selectProgramAndScroll(programId: string, level: ProgramLevel) {
      sharedProgramId = programId;
      sharedLevel = level;
      syncAllCards();
      scrollToId('final-enquiry-form');
    },
    bookCampusVisit() {
      sharedIntent = 'visit';
      syncAllCards();
      scrollToId('final-enquiry-form');
    },
  };
}

/* -------------------------------------------------------------------------- */
/* 7. Programs Section (UG/PG Tabs + Expandable Accordion Cards)              */
/* -------------------------------------------------------------------------- */
function initProgramsSection(
  onSelectProgram: (programId: string, level: ProgramLevel) => void
): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-program-tab]');
  const cards = document.querySelectorAll<HTMLElement>('[data-program-card]');
  let activeLevel: ProgramLevel = 'UG';
  let expandedId = 'bs-ai';

  const render = () => {
    tabs.forEach((tab) => {
      const isSelected = tab.dataset.programTab === activeLevel;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.classList.toggle('bg-[#CC1F2F]', isSelected);
      tab.classList.toggle('text-white', isSelected);
      tab.classList.toggle('shadow-[0_6px_16px_rgba(204,31,47,0.24)]', isSelected);
      tab.classList.toggle('text-[#59554F]', !isSelected);
      tab.classList.toggle('hover:text-[#1A1A1A]', !isSelected);
    });

    cards.forEach((card) => {
      const levelMatch = card.dataset.programLevel === activeLevel;
      card.classList.toggle('hidden', !levelMatch);

      const isOpen = card.dataset.programId === expandedId;
      card.classList.toggle('bg-[#FAF8F5]', isOpen);
      card.classList.toggle('border-[#1A1A1A]/25', isOpen);
      card.classList.toggle('shadow-[0_10px_28px_rgba(26,26,26,0.06)]', isOpen);
      card.classList.toggle('bg-white', !isOpen);
      card.classList.toggle('border-[#E5E0D8]', !isOpen);
      card.classList.toggle('hover:border-[#BDB6AC]', !isOpen);

      const toggleBtn = card.querySelector<HTMLButtonElement>('[data-program-toggle]');
      const chevron = card.querySelector<HTMLElement>('[data-program-chevron]');
      const body = card.querySelector<HTMLElement>('[data-program-body]');

      toggleBtn?.setAttribute('aria-expanded', String(isOpen));
      if (chevron) {
        chevron.classList.toggle('bg-[#1A1A1A]', isOpen);
        chevron.classList.toggle('border-[#1A1A1A]', isOpen);
        chevron.classList.toggle('text-white', isOpen);
        chevron.classList.toggle('rotate-180', isOpen);
        chevron.classList.toggle('bg-[#FAF8F5]', !isOpen);
        chevron.classList.toggle('border-[#E5E0D8]', !isOpen);
        chevron.classList.toggle('text-[#1A1A1A]', !isOpen);
      }
      body?.classList.toggle('hidden', !isOpen);
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const next = tab.dataset.programTab as ProgramLevel;
      if (next !== 'UG' && next !== 'PG') return;
      activeLevel = next;
      expandedId = FIRST_PROGRAM_BY_LEVEL[next];
      render();
    });
  });

  cards.forEach((card) => {
    const toggleBtn = card.querySelector<HTMLButtonElement>('[data-program-toggle]');
    toggleBtn?.addEventListener('click', () => {
      const id = card.dataset.programId ?? '';
      expandedId = expandedId === id ? '' : id;
      render();
    });

    const selectBtn = card.querySelector<HTMLButtonElement>('[data-select-program]');
    selectBtn?.addEventListener('click', () => {
      const programId = selectBtn.dataset.selectProgram ?? '';
      const level = (selectBtn.dataset.selectLevel as ProgramLevel) ?? 'UG';
      onSelectProgram(programId, level);
    });
  });

  render();
}

/* -------------------------------------------------------------------------- */
/* 8. Eligibility & How to Apply Tabs                                         */
/* -------------------------------------------------------------------------- */
function initSegmentedTabs(tabAttr: string, panelAttr: string): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>(`[${tabAttr}]`);
  const panels = document.querySelectorAll<HTMLElement>(`[${panelAttr}]`);

  const setActive = (val: string) => {
    tabs.forEach((tab) => {
      const isSelected = tab.getAttribute(tabAttr) === val;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.classList.toggle('bg-[#1A1A1A]', isSelected);
      tab.classList.toggle('text-white', isSelected);
      tab.classList.toggle('shadow-sm', isSelected);
      tab.classList.toggle('text-[#59554F]', !isSelected);
      tab.classList.toggle('hover:text-[#1A1A1A]', !isSelected);
    });

    panels.forEach((panel) => {
      panel.classList.toggle('hidden', panel.getAttribute(panelAttr) !== val);
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const val = tab.getAttribute(tabAttr);
      if (val) setActive(val);
    });
  });
}

/* -------------------------------------------------------------------------- */
/* 9. FAQ Accordion                                                           */
/* -------------------------------------------------------------------------- */
function initFaqAccordion(): void {
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-faq-item]'));

  const setOpenItem = (targetItem: HTMLElement | null) => {
    items.forEach((item) => {
      const isOpen = item === targetItem;
      const btn = item.querySelector<HTMLButtonElement>('[data-faq-toggle]');
      const chevron = item.querySelector<HTMLElement>('[data-faq-chevron]');
      const body = item.querySelector<HTMLElement>('[data-faq-body]');

      btn?.setAttribute('aria-expanded', String(isOpen));
      chevron?.classList.toggle('rotate-180', isOpen);
      body?.classList.toggle('hidden', !isOpen);
    });
  };

  items.forEach((item) => {
    const btn = item.querySelector<HTMLButtonElement>('[data-faq-toggle]');
    btn?.addEventListener('click', () => {
      const currentlyOpen = btn.getAttribute('aria-expanded') === 'true';
      setOpenItem(currentlyOpen ? null : item);
    });
  });
}

/* -------------------------------------------------------------------------- */
/* 10. Image Error Fallback Containers                                        */
/* -------------------------------------------------------------------------- */
function initImageFallbacks(): void {
  document.querySelectorAll<HTMLImageElement>('img[data-fallback-img]').forEach((img) => {
    img.addEventListener('error', () => {
      const parent = img.parentElement;
      if (!parent) return;
      const altText = img.alt || 'Illinois Tech Mumbai campus';
      parent.innerHTML = `
        <div class="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#EFECE6] via-[#FAF8F5] to-[#E5E0D8] p-6 text-center">
          <svg class="h-8 w-8 text-[#CC1F2F]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/></svg>
          <p class="text-[14px] font-medium text-[#59554F] max-w-xs">${altText}</p>
        </div>
      `;
    });
  });
}

/* -------------------------------------------------------------------------- */
/* Bootstrapping                                                              */
/* -------------------------------------------------------------------------- */
function initApp(): void {
  initCountdown();
  initHeroVideo();
  initMobileStickyBar();
  initMarquees();
  initCountUpNumbers();
  initImageFallbacks();

  const formsApi = initEnquiryForms();
  initProgramsSection((programId, level) => formsApi.selectProgramAndScroll(programId, level));
  initSegmentedTabs('data-eligibility-tab', 'data-eligibility-panel');
  initSegmentedTabs('data-apply-tab', 'data-apply-panel');
  initFaqAccordion();

  document.querySelectorAll<HTMLElement>('[data-scroll-to]').forEach((el) => {
    el.addEventListener('click', () => {
      const targetId = el.dataset.scrollTo;
      if (targetId) scrollToId(targetId);
    });
  });

  document.querySelectorAll<HTMLElement>('[data-book-visit]').forEach((el) => {
    el.addEventListener('click', () => {
      formsApi.bookCampusVisit();
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
