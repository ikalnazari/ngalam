/* NGALAM interactions: calendar, unit filters, navigation and sticky booking */
(() => {
  const $ = id => document.getElementById(id);
  const hero = document.querySelector('.hero-nature');
  const experienceSection = document.querySelector('#experience');
  const booking = $('booking');
  const header = $('siteHeader');
  // Sticky booking bar: activate after the page is scrolled.
  // Use scrollY instead of hero geometry so direct #units navigation also works.
  let ticking = false;
  const updateDock = () => {
    // Show the navigation + booking bar as soon as Experience enters view.
    // This keeps the hero clean while making booking available throughout the
    // storytelling sections and the rest of the page.
    const desktopView = window.matchMedia('(min-width: 761px)').matches;
    const dockThreshold = desktopView ? 0.88 : 0.72;
    const shouldDock = experienceSection
      ? experienceSection.getBoundingClientRect().top <= window.innerHeight * dockThreshold
      : window.scrollY > 180;
    document.body.classList.toggle('booking-docked', shouldDock);

    // Desktop dock: explicitly pin the whole booking capsule to the viewport
    // center. Older desktop rules in this stylesheet contain conflicting
    // left/right offsets, so use inline important values as the single source
    // of truth. Mobile keeps its existing in-flow/sheet behavior untouched.
    if (booking && desktopView) {
      if (shouldDock) {
        booking.style.setProperty('position', 'fixed', 'important');
        booking.style.setProperty('top', '82px', 'important');
        booking.style.setProperty('left', '50%', 'important');
        booking.style.setProperty('right', 'auto', 'important');
        booking.style.setProperty('bottom', 'auto', 'important');
        booking.style.setProperty('transform', 'translateX(-50%)', 'important');
        booking.style.setProperty('width', 'min(760px, calc(100vw - 48px))', 'important');
        booking.style.setProperty('max-width', '760px', 'important');
        booking.style.setProperty('z-index', '10003', 'important');
      } else {
        ['position','top','left','right','bottom','transform','width','max-width','z-index'].forEach(prop => booking.style.removeProperty(prop));
      }
    }

    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateDock);
      ticking = true;
    }
  }, { passive: true });

  window.addEventListener('resize', updateDock);
  window.addEventListener('hashchange', () => {
    window.requestAnimationFrame(updateDock);
  });
  window.addEventListener('pageshow', updateDock);
  window.addEventListener('load', () => {
    window.requestAnimationFrame(() => window.requestAnimationFrame(updateDock));
  });
  updateDock();

  // Cabin collection filters.
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach(item => item.classList.remove('active'));
      chip.classList.add('active');
      const filter = chip.dataset.filter;
      document.querySelectorAll('.unit-card').forEach(card => {
        card.hidden = filter !== 'all' && !card.dataset.kind.split(' ').includes(filter);
      });
    });
  });

  // Location picker — searchable, custom panel (desktop dropdown / mobile sheet).
  const locationButton = $('locationPickerButton');
  const locationPanel = $('locationPicker');
  const locationInput = $('locationSearch');
  const locationBackdrop = $('bookingModalBackdrop');
  let mobileBookingFlow = null;

  // Keep the modal backdrop outside the booking bar stacking context.
  // This lets the page dim behind the controls without dimming the controls themselves.
  if (locationBackdrop && locationBackdrop.parentElement !== document.body) {
    document.body.appendChild(locationBackdrop);
  }

  const locationClose = $('locationClose');
  const locationValue = $('locationValue');
  const locationOptions = [...(locationPanel?.querySelectorAll('.location-option') || [])];
  const locationEmpty = $('locationEmpty');

  const bookingBar = $('booking');
  const dateRangeButton = $('dateRangeButton');
  function closeLocation() {
    if (!locationPanel) return;
    if (mobileBookingFlow) {
      mobileBookingFlow.hidden = true;
      locationPanel.hidden = true;
      const calendar = $('calendarPopup');
      if (calendar) calendar.hidden = true;
    } else {
      locationPanel.hidden = true;
    }
    if (locationBackdrop) locationBackdrop.hidden = true;
    locationButton?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('booking-modal-open');
  }
  function openLocation() {
    if (!locationPanel) return;
    if (mobileBookingFlow) {
      mobileBookingFlow.hidden = false;
      locationPanel.hidden = false;
      const calendar = $('calendarPopup');
      if (calendar) calendar.hidden = false;
      const results = $('locationResults');
      if (results) results.hidden = false;
      $('dateRangeButton')?.setAttribute('aria-expanded', 'true');
    } else {
      closeCalendar();
      locationPanel.hidden = false;
    }
    if (locationBackdrop) locationBackdrop.hidden = false;
    locationButton?.setAttribute('aria-expanded', 'true');
    document.body.classList.add('booking-modal-open');
    if (locationInput) {
      locationInput.value = '';
      locationOptions.forEach(option => { option.hidden = false; });
      if (locationEmpty) locationEmpty.hidden = true;
      setTimeout(() => locationInput.focus(), 80);
    }
  }
  locationButton?.addEventListener('click', openLocation);
  locationClose?.addEventListener('click', closeLocation);
  locationBackdrop?.addEventListener('click', () => {
    closeLocation();
    closeCalendar();
  });
  locationInput?.addEventListener('focus', () => {
    if (mobileBookingFlow && !mobileBookingFlow.hidden) {
      const results = $('locationResults');
      if (results) results.hidden = false;
    }
  });
  locationInput?.addEventListener('click', () => {
    if (mobileBookingFlow && !mobileBookingFlow.hidden) {
      const results = $('locationResults');
      if (results) results.hidden = false;
    }
  });
  locationInput?.addEventListener('input', () => {
    if (mobileBookingFlow && !mobileBookingFlow.hidden) {
      const results = $('locationResults');
      if (results) results.hidden = false;
    }
    const query = locationInput.value.trim().toLowerCase();
    let visible = 0;
    locationOptions.forEach(option => {
      const match = option.textContent.toLowerCase().includes(query);
      option.hidden = !match;
      if (match) visible++;
    });
    if (locationEmpty) locationEmpty.hidden = visible > 0;
  });
  locationOptions.forEach(option => option.addEventListener('click', () => {
    const label = option.dataset.locationLabel || option.querySelector('strong')?.textContent || 'NGALAM';
    if (locationValue) locationValue.textContent = label;
    locationButton?.classList.add('has-value');
    locationOptions.forEach(item => item.classList.toggle('selected', item === option));
    if (mobileBookingFlow) {
      if (locationInput) locationInput.value = label;
      const results = $('locationResults');
      if (results) results.hidden = true;
      locationPanel.hidden = false;
      const calendar = $('calendarPopup');
      if (calendar) calendar.hidden = false;
      $('dateRangeButton')?.setAttribute('aria-expanded', 'true');
      mobileBookingFlow.scrollTop = 0;
    } else {
      closeLocation();
    }
  }));

  // Date range picker — two-month desktop calendar, one-month mobile sheet.
  const button = $('dateRangeButton');
  const popup = $('calendarPopup');
  const monthsBox = $('calendarMonths');

  function createMobileBookingFlow() {
    if (mobileBookingFlow || !locationPanel || !popup) return;
    mobileBookingFlow = document.createElement('div');
    mobileBookingFlow.id = 'mobileBookingFlow';
    mobileBookingFlow.hidden = true;
    mobileBookingFlow.setAttribute('role', 'dialog');
    mobileBookingFlow.setAttribute('aria-modal', 'true');
    mobileBookingFlow.setAttribute('aria-label', 'Pilih lokasi dan tanggal');
    document.body.appendChild(mobileBookingFlow);
    // One shared mobile sheet: location first, calendar immediately below.
    mobileBookingFlow.append(locationPanel, popup);
    const mobileSearch = document.createElement('button');
    mobileSearch.type = 'button';
    mobileSearch.id = 'mobileBookingSearch';
    mobileSearch.className = 'mobile-booking-search';
    mobileSearch.innerHTML = 'Search <span aria-hidden="true">⌕</span>';
    mobileSearch.addEventListener('click', () => {
      mobileBookingFlow.hidden = true;
      locationPanel.hidden = true;
      popup.hidden = true;
      if (locationBackdrop) locationBackdrop.hidden = true;
      document.body.classList.remove('booking-modal-open');
      locationButton?.setAttribute('aria-expanded', 'false');
      button?.setAttribute('aria-expanded', 'false');
      document.querySelector('#units')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    mobileBookingFlow.append(mobileSearch);
  }
  function restoreDesktopBookingPanels() {
    if (!mobileBookingFlow) return;
    const booking = $('booking');
    if (booking) booking.append(locationPanel, popup);
    mobileBookingFlow.remove();
    mobileBookingFlow = null;
    document.body.classList.remove('booking-modal-open');
    if (locationBackdrop) locationBackdrop.hidden = true;
    locationPanel.hidden = true;
    popup.hidden = true;
    locationButton?.setAttribute('aria-expanded', 'false');
    button?.setAttribute('aria-expanded', 'false');
  }
  // Initialize for the current viewport, and also support DevTools/device rotation
  // when the page was first loaded at desktop width.
  if (window.matchMedia('(max-width: 760px)').matches) createMobileBookingFlow();
  let closeCalendar = () => {};
  let renderCalendarForViewport = () => {};
  if (button && popup && monthsBox) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let view = new Date(today.getFullYear(), today.getMonth(), 1);
    let start = null, end = null;
    const weekdays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const fmt = d => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    const same = (a, b) => !!a && !!b && a.toDateString() === b.toDateString();
    function update() {
      $('checkinLabel').textContent = start ? fmt(start) : 'Check-in';
      $('checkoutLabel').textContent = end ? fmt(end) : 'Check-out';
      $('nightCount').textContent = start && end ? `${Math.round((end - start) / 86400000)} malam` : start ? 'Pilih check-out' : 'Pilih tanggal';
      $('calendarSummary').textContent = start ? `${fmt(start)}${end ? ' – ' + fmt(end) : ' – Pilih check-out'}` : 'Pilih tanggal check-in dan check-out';
      const mobileIn = $('mobileCheckinDate');
      const mobileOut = $('mobileCheckoutDate');
      if (mobileIn) mobileIn.textContent = start ? start.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : 'Pilih tanggal';
      if (mobileOut) mobileOut.textContent = end ? end.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : 'Pilih tanggal';
      $('calendarHint').textContent = end ? 'Tanggal menginap dipilih' : start ? 'Pilih tanggal check-out' : 'Pilih tanggal check-in';
    }
    function render() {
      monthsBox.replaceChildren();
      const count = matchMedia('(max-width:760px)').matches ? 1 : 2;
      for (let offset = 0; offset < count; offset++) {
        const month = new Date(view.getFullYear(), view.getMonth() + offset, 1);
        const section = document.createElement('section'); section.className = 'calendar-month';
        const heading = document.createElement('h3'); heading.textContent = month.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
        const grid = document.createElement('div'); grid.className = 'calendar-days';
        const first = month.getDay(), total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
        weekdays.forEach(day => { const el = document.createElement('span'); el.className = 'calendar-weekday'; el.textContent = day; grid.append(el); });
        const weekRows = Math.ceil((first + total) / 7);
        grid.style.setProperty('--calendar-week-rows', weekRows);
        // Place each date directly into its weekday column and week row.
        // Do not create empty placeholder elements: they were being stretched
        // by legacy grid rules and produced large blank areas between weekdays
        // and the first row of dates on some viewport sizes.
        for (let day = 1; day <= total; day++) {
          const date = new Date(month.getFullYear(), month.getMonth(), day), cell = document.createElement('button');
          const slot = first + day - 1;
          cell.type = 'button';
          cell.className = 'calendar-day';
          cell.textContent = day;
          cell.disabled = date < today;
          cell.style.gridColumn = String((slot % 7) + 1);
          cell.style.gridRow = String(Math.floor(slot / 7) + 2);
          if (same(date, start) || same(date, end)) cell.classList.add('selected');
          if (start && end && date > start && date < end) cell.classList.add('in-range');
          cell.addEventListener('click', () => {
            if (!start || end || date <= start) { start = date; end = null; }
            else end = date;
            update(); render();
          });
          grid.append(cell);
        }
        section.append(heading, grid); monthsBox.append(section);
      }
      $('calendarPrev').disabled = view.getFullYear() === today.getFullYear() && view.getMonth() === today.getMonth();
    }
    renderCalendarForViewport = render;
    const open = () => {
      if (mobileBookingFlow) {
        mobileBookingFlow.hidden = false;
        locationPanel.hidden = false;
        popup.hidden = false;
        const results = $('locationResults');
        if (results) results.hidden = false;
        locationButton?.setAttribute('aria-expanded', 'true');
      } else {
        closeLocation();
        popup.hidden = false;
      }
      if (locationBackdrop) locationBackdrop.hidden = false;
      document.body.classList.add('booking-modal-open');
      button.setAttribute('aria-expanded', 'true');
      render();
    };
    closeCalendar = () => {
      if (mobileBookingFlow) {
        mobileBookingFlow.hidden = true;
        locationPanel.hidden = true;
      } else {
        popup.hidden = true;
      }
      if (locationBackdrop) locationBackdrop.hidden = true;
      document.body.classList.remove('booking-modal-open');
      button.setAttribute('aria-expanded', 'false');
      locationButton?.setAttribute('aria-expanded', 'false');
    };
    button.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); popup.hidden ? open() : closeCalendar(); });
    $('calendarPrev').addEventListener('click', () => {
      view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
      const min = new Date(today.getFullYear(), today.getMonth(), 1);
      if (view < min) view = min;
      render();
    });
    $('calendarNext').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
    const desktopCalendarSearch = $('desktopCalendarSearch');
    if (desktopCalendarSearch) desktopCalendarSearch.addEventListener('click', () => {
      closeCalendar();
      document.querySelector('#units')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('calendarClear').addEventListener('click', () => { start = null; end = null; update(); render(); });
    $('calendarDone').addEventListener('click', () => {
      if (!start || !end) { $('calendarHint').textContent = 'Pilih check-in dan check-out dahulu'; return; }
      closeCalendar();
    });
    update(); render();
  }

  let mobileResizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(mobileResizeTimer);
    mobileResizeTimer = setTimeout(() => {
      if (window.matchMedia('(max-width: 760px)').matches) createMobileBookingFlow();
      else restoreDesktopBookingPanels();
      renderCalendarForViewport();
    }, 80);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeLocation();
      closeCalendar();
    }
  });

  const menuToggle = $('menuToggle'), nav = $('mainNav');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = menuToggle.getAttribute('aria-expanded') !== 'true';
      menuToggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
      header.classList.toggle('menu-open', open);
      const bookingBar = $('booking');
      if (bookingBar && window.matchMedia('(max-width: 760px)').matches) {
        bookingBar.style.display = open ? 'none' : '';
        bookingBar.style.transition = 'none';
      }
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { menuToggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); header.classList.remove('menu-open'); }));
  }
  const year = $('year'); if (year) year.textContent = new Date().getFullYear();
  const find = $('findStay'); if (find) find.addEventListener('click', () => document.querySelector('#units').scrollIntoView({ behavior: 'smooth' }));

  // NGALAM Journey: autoplay every five seconds + manual navigation.
  const journeySlides = [
    {image:'assets/images/journey/journey-arrive.jpg',alt:'Cabin NGALAM di tengah suasana alam',eyebrow:'01 — ARRIVE',photoLabel:'01 / A NEW PACE',title:'A change of scenery.',description:'Tinggalkan riuh sehari-hari. Biarkan perjalanan menjadi awal dari jeda yang kamu butuhkan.'},
    {image:'assets/images/journey/journey-unwind.jpg',alt:'Cahaya pagi menyambut di tengah alam',eyebrow:'02 — UNWIND',photoLabel:'02 / SLOW MORNINGS',title:'Nothing on the agenda.',description:'Nikmati pagi tanpa alarm, udara yang segar, dan waktu yang berjalan sedikit lebih lambat.'},
    {image:'assets/images/journey/journey-reconnect.jpg',alt:'Momen makan bersama di alam terbuka',eyebrow:'03 — RECONNECT',photoLabel:'03 / TIME TOGETHER',title:'Be here with each other.',description:'Sisihkan layar sejenak. Hadir sepenuhnya untuk obrolan, tawa, dan kebersamaan sederhana.'},
    {image:'assets/images/journey/journey-slow-down.jpg',alt:'Jalur alami untuk berjalan di tengah hutan',eyebrow:'04 — TAKE IT SLOW',photoLabel:'04 / KEEP THE CALM',title:'A little more room to breathe.',description:'Pulang dengan pikiran lebih ringan dan kenangan sederhana yang terasa cukup.'}
  ];
  const journeySection=document.querySelector('.journey-section');
  if(journeySection){
    const img=$('journeyImage'), feature=journeySection.querySelector('.journey-feature');
    const headline=$('journeyHeadline'), description=$('journeyDescription'), photoLabel=$('journeyPhotoIndex');
    const counter=$('journeyCounter'), progress=$('journeyProgress');
    const steps=Array.from(journeySection.querySelectorAll('[data-journey-step]'));
    const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let active=0,timer=null,resumeTimer=null,transitionTimer=null;
    const show=(index)=>{
      active=(index+journeySlides.length)%journeySlides.length;
      const slide=journeySlides[active];
      feature.classList.add('is-changing');
      if(transitionTimer) window.clearTimeout(transitionTimer);
      transitionTimer=window.setTimeout(()=>{
        img.src=slide.image; img.alt=slide.alt; headline.textContent=slide.title; description.textContent=slide.description;
        photoLabel.textContent=slide.photoLabel;
        journeySection.querySelector('.journey-feature-topline span:first-child').textContent=slide.eyebrow;
        counter.textContent=`0${active+1} / 04`; progress.style.width=`${((active+1)/4)*100}%`;
        steps.forEach((step,i)=>{const selected=i===active;step.classList.toggle('is-active',selected);step.setAttribute('aria-pressed',String(selected));});
        requestAnimationFrame(()=>feature.classList.remove('is-changing'));
      },reduceMotion?0:170);
    };
    const stop=()=>{if(timer)clearInterval(timer);timer=null;};
    const start=()=>{stop();if(reduceMotion||document.hidden)return;timer=setInterval(()=>show(active+1),5000);};
    const restart=()=>{stop();if(resumeTimer)clearTimeout(resumeTimer);resumeTimer=setTimeout(start,5000);};
    steps.forEach(step=>step.addEventListener('click',()=>{show(Number(step.dataset.journeyStep));restart();}));
    journeySection.addEventListener('mouseenter',stop);journeySection.addEventListener('mouseleave',start);
    journeySection.addEventListener('focusin',stop);journeySection.addEventListener('focusout',e=>{if(!journeySection.contains(e.relatedTarget))start();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start();});
    show(0);start();
  }

  // ===== CABIN DETAIL MODAL =====
  const cabinDetails = {
    'forest-aframe': {
      tag: 'FOREST COLLECTION',
      type: '01 / COUPLE CABIN',
      title: 'Forest A-Frame',
      desc: 'Cabin bergaya A-Frame yang hangat dan privat di tengah rimbunnya pepohonan. Cocok untuk pasangan yang ingin rehat sejenak dari rutinitas kota.',
      capacity: '♙ 2 Guests',
      size: '⌂ 32 m²',
      price: 'Rp 850.000 / night',
      img: 'assets/images/cabins/cabin-01/cover.jpg',
      specs: ['Queen bed', 'Private bathroom & water heater', 'Forest deck', 'Coffee & tea maker', 'Free Wi-Fi', 'Breakfast for 2']
    },
    'signature-cabin': {
      tag: 'SIGNATURE COLLECTION',
      type: '02 / FAMILY CABIN',
      title: 'Signature Cabin',
      desc: 'Ruang lebih luas untuk berkumpul bersama keluarga atau sahabat, dilengkapi ruang santai dan dek luar menghadap alam terbuka.',
      capacity: '♙ 4 Guests',
      size: '⌂ 54 m²',
      price: 'Rp 1.250.000 / night',
      img: 'assets/images/cabins/cabin-02/cover.jpg',
      specs: ['2 Queen beds', 'Private bathroom & water heater', 'Living space', 'Outdoor dining deck', 'Free Wi-Fi', 'Breakfast for 4']
    },
    'hillside-retreat': {
      tag: 'NATURE COLLECTION',
      type: '03 / PREMIUM CABIN',
      title: 'Hillside Retreat',
      desc: 'Sudut paling tenang di area perbukitan dengan jendela panoramik luas dan teras pribadi untuk menikmati matahari terbit.',
      capacity: '♙ 2 Guests',
      size: '⌂ 40 m²',
      price: 'Rp 1.100.000 / night',
      img: 'assets/images/cabins/cabin-03/cover.jpg',
      specs: ['King bed', 'Panoramic window', 'Private terrace', 'Private bathroom & water heater', 'Mini bar & coffee set', 'Breakfast for 2']
    }
  };

  const cabinBackdrop = $('cabinModalBackdrop');
  const cabinClose = $('cabinModalClose');
  const cabinBookBtn = $('cabinModalBook');

  function openCabinModal(key) {
    const data = cabinDetails[key];
    if (!data || !cabinBackdrop) return;
    $('cabinModalImg').src = data.img;
    $('cabinModalImg').alt = data.title;
    $('cabinModalTag').textContent = data.tag;
    $('cabinModalType').textContent = data.type;
    $('cabinModalTitle').textContent = data.title;
    $('cabinModalDesc').textContent = data.desc;
    $('cabinModalCapacity').textContent = data.capacity;
    $('cabinModalSize').textContent = data.size;
    $('cabinModalPrice').textContent = data.price;

    const specsList = $('cabinModalSpecs');
    specsList.replaceChildren();
    data.specs.forEach(item => {
      const li = document.createElement('li');
      li.textContent = item;
      specsList.appendChild(li);
    });

    cabinBackdrop.hidden = false;
    document.body.classList.add('cabin-modal-open');
  }

  function closeCabinModal() {
    if (!cabinBackdrop) return;
    cabinBackdrop.hidden = true;
    document.body.classList.remove('cabin-modal-open');
  }

  document.querySelectorAll('.unit-card .unit-link, .unit-card .unit-photo').forEach(el => {
    el.addEventListener('click', e => {
      const key = el.closest('.unit-card')?.dataset.cabin;
      if (key && cabinDetails[key]) {
        e.preventDefault();
        openCabinModal(key);
      }
    });
  });

  cabinClose?.addEventListener('click', closeCabinModal);
  cabinBackdrop?.addEventListener('click', e => {
    if (e.target === cabinBackdrop) closeCabinModal();
  });
  cabinBookBtn?.addEventListener('click', () => {
    closeCabinModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && cabinBackdrop && !cabinBackdrop.hidden) closeCabinModal();
  });

})();
document.addEventListener("DOMContentLoaded", () => {
  // Pilih hanya link menu utama (mengabaikan tombol Login/Register)
  const navLinks = document.querySelectorAll('#mainNav a[data-nav]');

  // Fungsi untuk memindahkan class "on" ke menu yang sesuai
  function setActiveNav(targetId) {
    navLinks.forEach((link) => {
      link.classList.toggle("on", link.dataset.nav === targetId);
    });
  }

  // 1. Pindahkan class "on" saat menu diklik
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      setActiveNav(link.dataset.nav);
    });
  });

  // 2. Pindahkan class "on" otomatis saat halaman di-scroll
  const sections = Array.from(navLinks)
    .map((link) => document.getElementById(link.dataset.nav))
    .filter(Boolean);

  if (sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.id);
          }
        });
      },
      {
        // Mengaktifkan menu ketika section masuk ke area tengah layar
        rootMargin: "-35% 0px -55% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));
  }
});