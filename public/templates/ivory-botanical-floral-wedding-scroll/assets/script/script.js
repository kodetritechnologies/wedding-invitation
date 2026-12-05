(function () {
  const scriptSrc = document.currentScript && document.currentScript.src;
  const imageBase = scriptSrc ? new URL('../images/', scriptSrc).href : 'assets/images/';

  const cfgEl = document.getElementById('inviteConfig');
  const cfg = cfgEl ? cfgEl.dataset : {};

  const customData = window.__MANGAL_CUSTOMER_DATA__ || {};
  const groomName = customData.groomName || cfg.groom || 'Aarav';
  const brideName = customData.brideName || cfg.bride || 'Ananya';
  const coupleTitle = `${groomName} & ${brideName}`;

  const customEvents =
    Array.isArray(customData.events)
      ? customData.events
      : [];

  const primaryWeddingEvent =
    customEvents.find((ev) => /wedding|vivah|shaadi|pheras|baraat/i.test(String(ev.name || ev.title || ''))) ||
    customEvents.find((ev) => Boolean(ev && ev.date)) ||
    null;

  function normalizeTimeHhMm(tInput) {
    const m = String(tInput || '').trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
    if (!m) return '19:00';
    let h = parseInt(m[1], 10);
    if (m[3]) {
      const mer = m[3].toUpperCase();
      if (mer === 'PM' && h < 12) h += 12;
      if (mer === 'AM' && h === 12) h = 0;
    }
    return `${String(h).padStart(2, '0')}:${m[2]}`;
  }

  const rawDate = String((primaryWeddingEvent && primaryWeddingEvent.date) || customData.weddingDate || cfg.weddingDate || '2027-02-15').trim();
  const rawTime = normalizeTimeHhMm((primaryWeddingEvent && primaryWeddingEvent.time) || cfg.weddingTime || '11:30');
  const normTime = `${rawTime}:00`;
  const weddingTarget = `${rawDate}T${normTime}+05:30`;

  const venueName = (primaryWeddingEvent && primaryWeddingEvent.venue) || customData.venue || cfg.venueName || 'The Lake Palace';
  const venueCity = customData.city || (primaryWeddingEvent && primaryWeddingEvent.venue) || cfg.venueCity || 'Udaipur, Rajasthan';

  // Update monogram, hero date, save-the-date & venue DOM when customer data is provided
  if (customData.groomName || customData.brideName) {
    const autoMono = `${groomName.trim().charAt(0).toUpperCase() || 'A'} │ ${brideName.trim().charAt(0).toUpperCase() || 'N'}`;
    document.querySelectorAll('.monogram, .footer .seal').forEach((el) => {
      el.textContent = autoMono;
    });
  }
  if (primaryWeddingEvent && primaryWeddingEvent.date) {
    const parsed = new Date(weddingTarget);
    if (!Number.isNaN(parsed.getTime())) {
      const heroDateStr = parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      const heroDateEl = document.querySelector('.hero-copy .date');
      if (heroDateEl) heroDateEl.textContent = heroDateStr;
      const saveParas = document.querySelectorAll('#date p');
      if (saveParas[0]) {
        saveParas[0].innerHTML = `<span class="gold">▦</span> ${parsed.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`;
      }
      if (saveParas[1] && venueName) {
        saveParas[1].innerHTML = `<span class="gold">♧</span> ${venueName}`;
      }
    }
  }
  if (primaryWeddingEvent && primaryWeddingEvent.venue) {
    const heroPlaceEl = document.querySelector('.hero-copy .place');
    if (heroPlaceEl) heroPlaceEl.textContent = primaryWeddingEvent.venue;
    const venueNameEl = document.querySelector('#venue .venue-name');
    if (venueNameEl) venueNameEl.textContent = primaryWeddingEvent.venue;
    const venueSubEl = document.querySelector('#venue p');
    if (venueSubEl) venueSubEl.textContent = customData.city || '';
    const venueMapEl = document.querySelector('#venue a.outline');
    if (venueMapEl) {
      venueMapEl.href = primaryWeddingEvent.mapLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(primaryWeddingEvent.venue)}`;
    }
  }

  function toCompactUtc(dateStr, timeHhMm) {
    const t = timeHhMm.length === 5 ? `${timeHhMm}:00` : timeHhMm;
    const d = new Date(`${dateStr}T${t}+05:30`);
    if (Number.isNaN(d.getTime())) {
      return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    }
    return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  function addHoursCompact(dateStr, timeHhMm, hours) {
    const t = timeHhMm.length === 5 ? `${timeHhMm}:00` : timeHhMm;
    const d = new Date(`${dateStr}T${t}+05:30`);
    if (Number.isNaN(d.getTime())) {
      return new Date(Date.now() + hours * 3600000).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    }
    d.setHours(d.getHours() + hours);
    return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  const personalGuest = customData.guest || null;
  if (personalGuest && personalGuest.name) {
    const hero = document.querySelector('.hero') || document.querySelector('header');
    if (hero) {
      const badge = document.createElement('p');
      badge.textContent = `✦ Honoured Guest: ${personalGuest.name} ✦`;
      badge.style.cssText = 'display:inline-block;margin:8px auto 12px;padding:6px 14px;border-radius:9999px;border:1px solid currentColor;font-size:12px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;';
      hero.prepend(badge);
    }
  }
  const customCouplePhotos = customData.couplePhotos || {};
  if (customCouplePhotos.groomPhoto) {
    const groomImg = document.querySelector('img[alt="Groom portrait"]');
    if (groomImg) {
      groomImg.src = customCouplePhotos.groomPhoto;
      groomImg.alt = groomName;
    }
  }
  if (customCouplePhotos.bridePhoto) {
    const brideImg = document.querySelector('img[alt="Bride portrait"]');
    if (brideImg) {
      brideImg.src = customCouplePhotos.bridePhoto;
      brideImg.alt = brideName;
    }
  }

  function resolveEventImageKey(title) {
    const lower = String(title || '').toLowerCase();
    if (lower.includes('haldi')) return 'haldi';
    if (lower.includes('mehendi') || lower.includes('mehndi')) return 'mehendi';
    if (lower.includes('sangeet') || lower.includes('cocktail')) return 'sangeet';
    if (lower.includes('reception')) return 'reception';
    return 'wedding';
  }

  const events =
    customEvents.length > 0
      ? customEvents.map((ev) => {
          const evName = ev.name || ev.title || 'Celebration';
          const evDate = ev.date || rawDate;
          const evTime = normalizeTimeHhMm(ev.time || rawTime);
          return {
            key: resolveEventImageKey(evName),
            title: evName,
            date: formatDisplayDate(ev.date),
            time: formatDisplayTime(ev.time),
            venue: ev.venue || cfg.venueName || venueCity,
            mapLink: ev.mapLink || '',
            startUtc: toCompactUtc(evDate, evTime),
            endUtc: addHoursCompact(evDate, evTime, 3),
          };
        })
      : [
    {
      key: 'haldi',
      title: 'Haldi',
      date: cfg.haldiDate || 'Sunday, 14 February 2027',
      time: cfg.haldiTime || '11:00 AM onwards',
      venue: cfg.haldiVenue || 'The Palace Courtyard',
      startUtc: toCompactUtc(rawDate, '11:00'),
      endUtc: addHoursCompact(rawDate, '11:00', 2),
    },
    {
      key: 'mehendi',
      title: 'Mehendi',
      date: cfg.mehendiDate || 'Sunday, 14 February 2027',
      time: cfg.mehendiTime || '05:00 PM onwards',
      venue: cfg.mehendiVenue || 'Garden Pavilion',
      startUtc: toCompactUtc(rawDate, '17:00'),
      endUtc: addHoursCompact(rawDate, '17:00', 2),
    },
    {
      key: 'sangeet',
      title: 'Sangeet',
      date: cfg.sangeetDate || 'Monday, 15 February 2027',
      time: cfg.sangeetTime || '07:00 PM onwards',
      venue: cfg.sangeetVenue || 'Royal Banquet',
      startUtc: toCompactUtc(rawDate, '19:00'),
      endUtc: addHoursCompact(rawDate, '19:00', 3),
    },
    {
      key: 'wedding',
      title: 'Wedding',
      date: cfg.weddingEventDate || 'Monday, 15 February 2027',
      time: cfg.weddingEventTime || '11:30 AM onwards',
      venue: cfg.weddingEventVenue || cfg.venueName || 'The Lake Palace',
      startUtc: toCompactUtc(rawDate, rawTime),
      endUtc: addHoursCompact(rawDate, rawTime, 3),
    },
    {
      key: 'reception',
      title: 'Reception',
      date: cfg.receptionDate || 'Tuesday, 16 February 2027',
      time: cfg.receptionTime || '07:00 PM onwards',
      venue: cfg.receptionVenue || 'The Grand Ballroom',
      startUtc: toCompactUtc(rawDate, '19:00'),
      endUtc: addHoursCompact(rawDate, '19:00', 3),
    },
  ];

  const $ = (id) => document.getElementById(id);

  function tick() {
    const targetMs = new Date(weddingTarget).getTime();
    const t = Number.isNaN(targetMs)
      ? 0
      : Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    const parts = [
      ['days', Math.floor(t / 86400)],
      ['hours', Math.floor(t / 3600) % 24],
      ['minutes', Math.floor(t / 60) % 60],
      ['seconds', t % 60],
    ];
    for (const [id, n] of parts) {
      const el = $(id);
      if (el) el.textContent = String(n).padStart(2, '0');
    }
  }
  tick();
  setInterval(tick, 1000);

  const menu = $('menu');
  const menuBtn = $('menuBtn');
  function closeMenu() {
    if (!menu || !menuBtn) return;
    menu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => {
      menu.hidden = !menu.hidden;
      menuBtn.setAttribute('aria-expanded', String(!menu.hidden));
    });
    menu.addEventListener('click', closeMenu);
    document.addEventListener('click', (e) => {
      if (!menu.contains(e.target) && !menuBtn.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

  function formatDisplayDate(dStr) {
    if (!dStr) return '';
    const d = new Date(dStr);
    if (Number.isNaN(d.getTime())) return String(dStr);
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function formatDisplayTime(tStr) {
    if (!tStr) return '';
    const m = String(tStr).match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return String(tStr);
    let h = parseInt(m[1], 10);
    const min = m[2];
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${min} ${ampm} onwards`;
  }

  function downloadCalendar(title, startUtc, endUtc, venue) {
    const details = `You are cordially invited to celebrate with ${coupleTitle}.`;
    const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${startUtc}/${endUtc}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(venue || '')}`;
    const win = window.open(gcalUrl, '_blank', 'noopener,noreferrer');
    if (win) return;

    const esc = (s) => String(s).replace(/[,;\\]/g, '\\$&').replace(/\n/g, '\\n');
    const nowUtc = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Ivory Botanical//Wedding//EN',
      'BEGIN:VEVENT',
      'UID:' + Date.now() + '@ivorybotanical.local',
      'DTSTAMP:' + nowUtc,
      'DTSTART:' + startUtc,
      'DTEND:' + endUtc,
      'SUMMARY:' + esc(title),
      'LOCATION:' + esc(venue),
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    const url = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = title.replace(/[^a-z0-9]+/gi, '-') + '.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const calBtn = $('calendar');
  if (calBtn) {
    calBtn.addEventListener('click', () => {
      downloadCalendar(
        `${coupleTitle} Wedding Celebrations`,
        toCompactUtc(rawDate, rawTime),
        addHoursCompact(rawDate, rawTime, 4),
        venueCity
      );
    });
  }

  const dialog = $('eventDialog');
  const eventList = $('eventList');
  let selected = null;

  if (eventList && dialog) {
    for (const event of events) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'event';
      btn.dataset.key = event.key;
      const imgUrl = `${imageBase}${event.key}.webp`;
      btn.innerHTML = `<img src="${imgUrl}" alt="${event.title} decoration"><div><h3>${event.title}</h3><p><span>▦</span> ${event.date}</p><p><span>◷</span> ${event.time}</p><p><span>⌖</span> ${event.venue}</p></div><span class="arrow" aria-hidden="true">›</span>`;
      btn.addEventListener('click', () => {
        selected = event;
        $('dialogImage').src = imgUrl;
        $('dialogImage').alt = `${event.title} decoration`;
        $('dialogTitle').textContent = event.title;
        $('dialogDetails').textContent = `${event.date} · ${event.time}`;
        $('dialogVenue').textContent = `${event.venue}, ${venueCity}`;
        $('dialogMap').href =
          'https://www.google.com/maps/search/?api=1&query=' +
          encodeURIComponent(`${event.venue}, ${venueCity}`);
        dialog.showModal();
      });
      eventList.append(btn);
    }

    const sliderControls = eventList.parentElement && eventList.parentElement.querySelector('.slider-controls');
    if (events.length <= 1) {
      if (sliderControls) sliderControls.style.display = 'none';
      eventList.style.justifyContent = 'center';
    } else {
      const prevBtn = $('eventsPrev');
      const nextBtn = $('eventsNext');
      if (prevBtn && nextBtn) {
        const scrollByCard = (dir) => {
          const card = eventList.firstElementChild;
          const step = card ? card.getBoundingClientRect().width + 14 : 260;
          eventList.scrollBy({ left: dir * step, behavior: 'smooth' });
        };
        prevBtn.addEventListener('click', () => scrollByCard(-1));
        nextBtn.addEventListener('click', () => scrollByCard(1));
      }
    }

    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    $('dialogCalendar').addEventListener('click', () => {
      if (selected) {
        downloadCalendar(
          `${selected.title} — ${coupleTitle}`,
          selected.startUtc,
          selected.endUtc,
          `${selected.venue}, ${venueCity}`
        );
      }
    });
  }

  if (customData.rsvpEnabled === false) {
    const rsvpSection = $('rsvp');
    if (rsvpSection) rsvpSection.style.display = 'none';
  }
  const rsvpForm = $('rsvpForm');
  if (rsvpForm) {
    const nameInput = rsvpForm.querySelector('input[name="name"]');
    const phoneInput = rsvpForm.querySelector('input[name="phone"]');
    const emailInput = rsvpForm.querySelector('input[name="email"]');
    const guestsSelect = rsvpForm.querySelector('select[name="guests"]');
    const errName = $('err-name');
    const errPhone = $('err-phone');
    const errEmail = $('err-email');
    const errGuests = $('err-guests');

    const setErr = (el, msg) => {
      if (el) el.textContent = msg || '';
    };

    if (nameInput) nameInput.addEventListener('input', () => setErr(errName, ''));
    if (phoneInput) {
      phoneInput.addEventListener('input', () => {
        phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 10);
        setErr(errPhone, '');
      });
    }
    if (emailInput) emailInput.addEventListener('input', () => setErr(errEmail, ''));
    if (guestsSelect) guestsSelect.addEventListener('change', () => setErr(errGuests, ''));

    if (personalGuest) {
      if (nameInput && personalGuest.name) nameInput.value = personalGuest.name;
      if (phoneInput && personalGuest.phone) {
        phoneInput.value = String(personalGuest.phone).replace(/\D/g, '').slice(0, 10);
      }
      if (guestsSelect && personalGuest.attendeeCount) {
        guestsSelect.value = String(Math.min(5, Math.max(1, personalGuest.attendeeCount)));
      }
    }

    rsvpForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const data = Object.fromEntries(new FormData(form));
      const guestName = String(data.name || '').trim();
      const phone = String(data.phone || '').replace(/\D/g, '');
      const email = String(data.email || '').trim();
      const guestsVal = String(data.guests || '').trim();
      const message = String(data.message || '').trim();
      const status = $('status');
      const weddingSlug = String(customData.slug || '').trim();

      let firstInvalid = null;
      if (!guestName) {
        setErr(errName, 'Please enter your full name.');
        firstInvalid = firstInvalid || nameInput;
      } else if (guestName.length < 3) {
        setErr(errName, 'Name must be at least 3 characters.');
        firstInvalid = firstInvalid || nameInput;
      } else {
        setErr(errName, '');
      }

      if (!phone) {
        setErr(errPhone, 'Please enter your mobile number.');
        firstInvalid = firstInvalid || phoneInput;
      } else if (phone.length !== 10) {
        setErr(errPhone, 'Please enter a valid 10-digit mobile number.');
        firstInvalid = firstInvalid || phoneInput;
      } else {
        setErr(errPhone, '');
      }

      if (!email) {
        setErr(errEmail, 'Please enter your email address.');
        firstInvalid = firstInvalid || emailInput;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setErr(errEmail, 'Please enter a valid email address.');
        firstInvalid = firstInvalid || emailInput;
      } else {
        setErr(errEmail, '');
      }

      if (!guestsVal) {
        setErr(errGuests, 'Please select number of guests.');
        firstInvalid = firstInvalid || guestsSelect;
      } else {
        setErr(errGuests, '');
      }

      if (firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstInvalid.focus({ preventScroll: true });
        return;
      }

      const attendees = Math.max(1, parseInt(guestsVal, 10) || 1);

      if (!weddingSlug) {
        try {
          const entries = JSON.parse(localStorage.getItem('ivory-botanical-rsvps') || '[]');
          entries.push({ ...data, createdAt: new Date().toISOString() });
          localStorage.setItem('ivory-botanical-rsvps', JSON.stringify(entries));
        } catch {}
        if (status) {
          status.hidden = false;
          status.textContent = `Thank you, ${guestName}! (Preview mode — live card saves to dashboard)`;
        }
        form.reset();
        return;
      }

      try {
        const res = await fetch(`/api/public/wedding/${encodeURIComponent(weddingSlug)}/rsvp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            guestCode: personalGuest ? personalGuest.inviteCode : undefined,
            name: guestName,
            phone: phone || undefined,
            rsvpStatus: 'attending',
            attendeeCount: attendees,
            guestMessage: message || undefined,
          }),
        });
        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.error || 'Could not save RSVP.');
        }
        if (status) {
          status.hidden = false;
          status.textContent = `Thank you, ${guestName}! Your RSVP has been recorded.`;
        }
        form.reset();
      } catch (err) {
        if (status) {
          status.hidden = false;
          status.textContent =
            err && err.message ? err.message : 'Unable to submit RSVP right now.';
        }
      }
    });
  }

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const petals = $('petals');
    if (petals) {
      for (let i = 0; i < 12; i++) {
        const p = document.createElement('i');
        p.className = 'petal';
        p.style.left = ((i * 23) % 100) + '%';
        p.style.setProperty('--dur', (6 + (i % 5)) + 's');
        p.style.setProperty('--delay', (-i * 0.87) + 's');
        petals.append(p);
      }
    }
    if ('IntersectionObserver' in window) {
      document.documentElement.classList.add('js');
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
      document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    }
  }
})();
