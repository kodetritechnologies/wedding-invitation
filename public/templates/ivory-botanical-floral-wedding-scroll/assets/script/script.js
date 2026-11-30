(function () {
  const scriptSrc = document.currentScript && document.currentScript.src;
  const imageBase = scriptSrc ? new URL('../images/', scriptSrc).href : 'assets/images/';

  const cfgEl = document.getElementById('inviteConfig');
  const cfg = cfgEl ? cfgEl.dataset : {};

  const groomName = cfg.groom || 'Aarav';
  const brideName = cfg.bride || 'Ananya';
  const coupleTitle = `${groomName} & ${brideName}`;
  const venueCity = cfg.venueCity || 'Udaipur, Rajasthan';

  const rawDate = (cfg.weddingDate || '2027-02-15').trim();
  const rawTime = (cfg.weddingTime || '11:30').trim();
  const normTime = rawTime.length === 5 ? `${rawTime}:00` : rawTime;
  const weddingTarget = `${rawDate}T${normTime}+05:30`;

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

  const events = [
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

  function downloadCalendar(title, startUtc, endUtc, venue) {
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
    a.click();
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

  const rsvpForm = $('rsvpForm');
  if (rsvpForm) {
    rsvpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target));
      let saved = false;
      try {
        const entries = JSON.parse(localStorage.getItem('ivory-botanical-rsvps') || '[]');
        entries.push({ ...data, createdAt: new Date().toISOString() });
        localStorage.setItem('ivory-botanical-rsvps', JSON.stringify(entries));
        saved = true;
      } catch (err) {
        // Ignore storage restrictions in embedded iframes
      }
      const status = $('status');
      if (status) {
        status.hidden = false;
        status.textContent = saved
          ? `Thank you, ${data.name}! Your RSVP has been recorded.`
          : `Thank you, ${data.name}! Your RSVP has been received.`;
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
