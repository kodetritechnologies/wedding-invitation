const configEl = document.getElementById('inviteConfig');
const groomName = configEl ? configEl.dataset.groomName || 'Rohan' : 'Rohan';
const brideName = configEl ? configEl.dataset.brideName || 'Aanya' : 'Aanya';
const customEvents = window.__MANGAL_CUSTOMER_DATA__ && Array.isArray(window.__MANGAL_CUSTOMER_DATA__.events)
 ? window.__MANGAL_CUSTOMER_DATA__.events
 : [];

const primaryWeddingEvent =
 customEvents.find(ev => /wedding|vivah|shaadi|pheras|baraat/i.test(String(ev.title || ev.name || ''))) ||
 customEvents.find(ev => Boolean(ev && ev.date));

const rawWeddingDate =
 (primaryWeddingEvent && primaryWeddingEvent.date) ||
 (window.__MANGAL_CUSTOMER_DATA__ && window.__MANGAL_CUSTOMER_DATA__.weddingDate) ||
 (configEl ? configEl.dataset.weddingDate : '') ||
 '2027-02-14T19:00:00+05:30';

const rawWeddingTime = (primaryWeddingEvent && primaryWeddingEvent.time) || '';

function buildWeddingIso(dateInput, timeInput) {
 const dStr = String(dateInput || '').trim();
 if (/^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
  const rawT = String(timeInput || '').trim();
  const tm = rawT.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
  let hourNum = tm ? parseInt(tm[1], 10) : 19;
  const mm = tm ? tm[2] : '00';
  if (tm && tm[3]) {
   const meridiem = tm[3].toUpperCase();
   if (meridiem === 'PM' && hourNum < 12) hourNum += 12;
   if (meridiem === 'AM' && hourNum === 12) hourNum = 0;
  }
  const hh = String(hourNum).padStart(2, '0');
  return `${dStr}T${hh}:${mm}:00+05:30`;
 }
 return dStr || '2027-02-14T19:00:00+05:30';
}

const weddingDate = buildWeddingIso(rawWeddingDate, rawWeddingTime);

(function updateDynamicWeddingDateUI() {
 const parsed = new Date(weddingDate);
 if (Number.isNaN(parsed.getTime())) return;
 const heroDateEl = document.getElementById('heroWeddingDate');
 if (heroDateEl) {
  heroDateEl.textContent = parsed.toLocaleDateString('en-GB', {
   day: 'numeric',
   month: 'long',
   year: 'numeric',
  });
 }
 const saveDateEl = document.getElementById('saveDateText');
 if (saveDateEl) {
  const fullDate = parsed.toLocaleDateString('en-GB', {
   weekday: 'long',
   day: 'numeric',
   month: 'long',
   year: 'numeric',
  });
  const displayTime = rawWeddingTime
   ? (/^\d{1,2}:\d{2}$/.test(String(rawWeddingTime).trim()) ? formatDisplayTime(rawWeddingTime) : String(rawWeddingTime).trim())
   : '7:00 PM';
  saveDateEl.textContent = `${fullDate} · ${displayTime}`;
 }
})();

function formatDisplayDate(rawDate) {
 if (!rawDate) return '';
 const parsed = new Date(rawDate);
 if (Number.isNaN(parsed.getTime())) return String(rawDate);
 return parsed.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function formatDisplayTime(rawTime) {
 if (!rawTime) return '';
 const m = String(rawTime).match(/^(\d{1,2}):(\d{2})$/);
 if (!m) return String(rawTime);
 let h = parseInt(m[1], 10);
 const min = m[2];
 const ampm = h >= 12 ? 'PM' : 'AM';
 h = h % 12 || 12;
 return `${h}:${min} ${ampm}`;
}

function resolveEventTheme(name) {
 const lower = String(name || '').toLowerCase();
 if (lower.includes('mehendi') || lower.includes('mehndi')) return { theme: 'mehendi', symbol: '❋' };
 if (lower.includes('sangeet') || lower.includes('cocktail')) return { theme: 'sangeet', symbol: '♫' };
 if (lower.includes('haldi')) return { theme: 'mehendi', symbol: '✿' };
 if (lower.includes('reception')) return { theme: 'wedding', symbol: '✦' };
 return { theme: 'wedding', symbol: '❦' };
}

const events = customEvents.length > 0
 ? customEvents.map(ev => {
     const evName = ev.name || ev.title || 'Celebration';
     const meta = resolveEventTheme(evName);
     const startIso = ev.date ? buildWeddingIso(ev.date, ev.time) : weddingDate;
     return {
       name: evName,
       theme: meta.theme,
       symbol: meta.symbol,
       date: formatDisplayDate(ev.date),
       start: startIso,
       time: formatDisplayTime(ev.time),
       venue: ev.venue || '',
       mapLink: ev.mapLink || '',
       dress: ev.dress || ''
     };
   })
 : [
     {name:'Mehendi', theme:'mehendi', symbol:'❋', date:'Friday, 12 February 2027', start:'2027-02-12T16:00:00+05:30', time:'4:00 PM', venue:'The Palace Courtyard, Jaipur, Rajasthan', dress:'Shades of green'},
     {name:'Sangeet', theme:'sangeet', symbol:'♫', date:'Saturday, 13 February 2027', start:'2027-02-13T19:00:00+05:30', time:'7:00 PM', venue:'The Rose Terrace, Jaipur, Rajasthan', dress:'Festive pink'},
     {name:'Wedding', theme:'wedding', symbol:'❦', date:'Sunday, 14 February 2027', start:weddingDate, time:'7:00 PM', venue:'The Lotus Lawn, Jaipur, Rajasthan', dress:'Ivory and gold'}
   ];
const $=id=>document.getElementById(id);
const entrance=$('entrance');
$('openInvite').addEventListener('click',()=>{entrance.classList.add('open');entrance.setAttribute('aria-hidden','true');document.body.classList.remove('sealed');$('main').inert=false;const brandEl=document.querySelector('.brand');if(brandEl){brandEl.focus({preventScroll:true});}else{$('main').focus?.({preventScroll:true});}});
$('openInvite').focus({preventScroll:true});
const header=document.querySelector('.topbar');if(header){header.inert=true;$('openInvite').addEventListener('click',()=>{header.inert=false;const brandEl=document.querySelector('.brand');if(brandEl)brandEl.focus({preventScroll:true});});}
const menuBtn=$('menuButton');if(menuBtn){menuBtn.addEventListener('click',()=>{const open=document.querySelector('nav')?.classList.toggle('open');menuBtn.setAttribute('aria-expanded',String(Boolean(open)));});}
document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{document.querySelector('nav')?.classList.remove('open');if(menuBtn)menuBtn.setAttribute('aria-expanded','false');}));
function countdown(){const remaining=Math.max(0,new Date(weddingDate).getTime()-Date.now());const seconds=Math.floor(remaining/1000);const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];['days','hours','minutes','seconds'].forEach((id,i)=>$(id).textContent=String(values[i]).padStart(2,'0'));if(!remaining)$('countMessage').textContent='Our special day has arrived!';}countdown();setInterval(countdown,1000);
function addCalendar(event){
 const iso=date=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const escape=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
 let start=new Date((event&&event.start)||weddingDate);
 if(Number.isNaN(start.getTime()))start=new Date(weddingDate);
 if(Number.isNaN(start.getTime()))start=new Date();
 const end=new Date(start.getTime()+3*60*60*1000);
 const coupleTitle=groomName+' & '+brideName;
 const evTheme=(event&&event.theme)||'wedding';
 const evName=(event&&event.name)||'Wedding Ceremony';
 const evVenue=(event&&event.venue)||'';
 const summary=`${coupleTitle} – ${evName}`;
 const details=`You are cordially invited to ${evName} of ${coupleTitle}.`;
 const gcalUrl=`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(summary)}&dates=${iso(start)}/${iso(end)}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(evVenue)}`;
 const win=window.open(gcalUrl,'_blank','noopener,noreferrer');
 if(!win){
  const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Royal Wedding//Invitation//EN','BEGIN:VEVENT',`UID:${iso(start)}-${evTheme}@royal-wedding.local`,`DTSTAMP:${iso(new Date())}`,`DTSTART:${iso(start)}`,`DTEND:${iso(end)}`,`SUMMARY:${escape(summary)}`,`DESCRIPTION:${escape(details)}`,`LOCATION:${escape(evVenue)}`,'END:VEVENT','END:VCALENDAR'].join('\r\n')+'\r\n';
  const url=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=evTheme+'.ics';document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
}
events.forEach(event=>{const article=document.createElement('article');article.className='event-card '+event.theme;const mapHref=event.mapLink||`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.venue)}`;const dressHtml=event.dress?`<p>Dress code: ${event.dress}</p>`:'';article.innerHTML=`<div class="event-icon" aria-hidden="true">${event.symbol}</div><h3>${event.name}</h3><p class="event-date">${event.date}${event.time?'<br>'+event.time:''}</p><p>${event.venue}</p>${dressHtml}<div class="event-actions"><a class="text-button" target="_blank" rel="noopener noreferrer" href="${mapHref}">View location ↗</a><button class="text-button" type="button">+ Add to calendar</button></div>`;article.querySelector('button').addEventListener('click',()=>addCalendar(event));$('eventGrid').append(article);});
const eventGrid=$('eventGrid');const prevBtn=$('eventsPrev');const nextBtn=$('eventsNext');
const sliderControls=eventGrid&&eventGrid.parentElement?eventGrid.parentElement.querySelector('.slider-controls'):null;
if(events.length<=1){if(sliderControls)sliderControls.style.display='none';if(eventGrid)eventGrid.style.justifyContent='center';}
else if(eventGrid&&prevBtn&&nextBtn){const scrollByCard=dir=>{const card=eventGrid.querySelector('.event-card');const step=card?card.getBoundingClientRect().width+20:300;eventGrid.scrollBy({left:dir*step,behavior:'smooth'});};prevBtn.addEventListener('click',()=>scrollByCard(-1));nextBtn.addEventListener('click',()=>scrollByCard(1));}
const mainCalBtn = $('mainCalendar');
if (mainCalBtn) {
 mainCalBtn.addEventListener('click', () => {
  const primaryCalEvent =
   events.find(e => /wedding|vivah|shaadi|pheras|baraat/i.test(String(e.name || ''))) ||
   events[events.length - 1] ||
   events[0] ||
   { name: 'Wedding Ceremony', theme: 'wedding', start: weddingDate, venue: '' };
  addCalendar(primaryCalEvent);
 });
}
const customData = window.__MANGAL_CUSTOMER_DATA__ || {};
const personalGuest = customData.guest || null;
if (personalGuest && personalGuest.name) {
 const heroContent = document.querySelector('.hero-content');
 if (heroContent) {
  const badge = document.createElement('p');
  badge.textContent = `✦ Honoured Guest: ${personalGuest.name} ✦`;
  badge.style.cssText = 'display:inline-block;margin:0 0 12px;padding:6px 16px;border-radius:9999px;border:1px solid var(--gold);background:rgba(255,248,238,0.88);color:var(--wine);font-size:12px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;';
  heroContent.prepend(badge);
 }
}
const customCouplePhotos = customData.couplePhotos || {};
if (customCouplePhotos.groomPhoto) {
 const groomImg = document.querySelector('.portrait.groom img');
 if (groomImg) { groomImg.src = customCouplePhotos.groomPhoto; groomImg.alt = groomName; }
}
if (customCouplePhotos.bridePhoto) {
 const brideImg = document.querySelector('.portrait.bride img');
 if (brideImg) { brideImg.src = customCouplePhotos.bridePhoto; brideImg.alt = brideName; }
}

const customGallery = Array.isArray(customData.galleryPhotos) ? customData.galleryPhotos.filter(Boolean) : [];
const galleryEl = document.querySelector('.gallery');
if (galleryEl && customGallery.length > 0) {
 galleryEl.innerHTML = '';
 customGallery.forEach((src, idx) => {
  const btn = document.createElement('button');
  btn.className = 'gallery-item';
  btn.dataset.caption = `Moment ${idx + 1}`;
  const img = document.createElement('img');
  img.src = src;
  img.alt = `${groomName} & ${brideName} moment ${idx + 1}`;
  img.style.aspectRatio = '1 / 1';
  img.style.objectFit = 'cover';
  const span = document.createElement('span');
  span.textContent = `Moment ${idx + 1}`;
  btn.append(img, span);
  galleryEl.append(btn);
 });
}

const lightbox=$('lightbox');document.querySelectorAll('.gallery-item').forEach(btn=>btn.addEventListener('click',()=>{const img=btn.querySelector('img');$('lightboxImage').src=img.src;$('lightboxImage').alt=img.alt;$('lightboxCaption').textContent=btn.dataset.caption;lightbox.showModal();}));$('closeLightbox').addEventListener('click',()=>lightbox.close());lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close();});
if (customData.rsvpEnabled === false) {
 const rsvpSection = $('rsvp');
 if (rsvpSection) rsvpSection.style.display = 'none';
}
const rsvpForm = $('rsvpForm');
if (rsvpForm) {
 const guestInput = $('guestName');
 const phoneInput = $('phone');
 const errNameEl = $('err-guestName');
 const errPhoneEl = $('err-phone');
 const errAttEl = $('err-attendance');

 const setFieldError = (el, input, msg) => {
  if (el) el.textContent = msg || '';
  if (input) input.classList.toggle('input-invalid', Boolean(msg));
 };

 if (guestInput) {
  guestInput.addEventListener('input', () => setFieldError(errNameEl, guestInput, ''));
 }
 if (phoneInput) {
  phoneInput.addEventListener('input', () => {
   phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 10);
   setFieldError(errPhoneEl, phoneInput, '');
  });
 }
 rsvpForm.querySelectorAll('input[name="attendance"]').forEach((radio) => {
  radio.addEventListener('change', () => setFieldError(errAttEl, null, ''));
 });

 if (personalGuest) {
  if (guestInput && personalGuest.name) guestInput.value = personalGuest.name;
  if (phoneInput && personalGuest.phone) {
   phoneInput.value = String(personalGuest.phone).replace(/\D/g, '').slice(0, 10);
  }
  const noteInput = $('note');
  if (noteInput && personalGuest.guestMessage) noteInput.value = personalGuest.guestMessage;
  if (personalGuest.rsvpStatus === 'attending' || personalGuest.rsvpStatus === 'declined') {
   const targetVal = personalGuest.rsvpStatus === 'declined' ? 'Unable to attend' : 'Yes, gladly';
   const radio = rsvpForm.querySelector(`input[name="attendance"][value="${targetVal}"]`);
   if (radio) radio.checked = true;
  }
 }

 rsvpForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  const guestName = String(data.guestName || '').trim();
  const phone = String(data.phone || '').replace(/\D/g, '');
  const note = String(data.note || '').trim();
  const attendance = String(data.attendance || '');
  const statusEl = $('rsvpStatus');
  const submitBtn = form.querySelector('button[type="submit"]');

  let firstInvalid = null;
  if (!guestName) {
   setFieldError(errNameEl, guestInput, 'Please enter your full name.');
   firstInvalid = firstInvalid || guestInput;
  } else if (guestName.length < 3) {
   setFieldError(errNameEl, guestInput, 'Name must be at least 3 characters.');
   firstInvalid = firstInvalid || guestInput;
  } else {
   setFieldError(errNameEl, guestInput, '');
  }

  if (phone && phone.length !== 10) {
   setFieldError(errPhoneEl, phoneInput, 'Please enter a valid 10-digit mobile number.');
   firstInvalid = firstInvalid || phoneInput;
  } else {
   setFieldError(errPhoneEl, phoneInput, '');
  }

  if (!attendance) {
   setFieldError(errAttEl, null, 'Please select whether you will be attending.');
   firstInvalid = firstInvalid || rsvpForm.querySelector('input[name="attendance"]');
  } else {
   setFieldError(errAttEl, null, '');
  }

  if (firstInvalid) {
   firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
   firstInvalid.focus({ preventScroll: true });
   return;
  }

  const rsvpStatus = attendance === 'Unable to attend' ? 'declined' : 'attending';
  const weddingSlug = String(customData.slug || '').trim();

  if (!weddingSlug) {
   try {
    localStorage.setItem('royalWeddingRSVP', JSON.stringify(data));
   } catch {}
   if (statusEl) statusEl.textContent = `Thank you, ${guestName}! (Preview mode — live card saves to dashboard)`;
   form.reset();
   return;
  }

  if (submitBtn) {
   submitBtn.disabled = true;
   submitBtn.textContent = 'Sending...';
  }
  if (statusEl) statusEl.textContent = '';

  try {
   const res = await fetch(`/api/public/wedding/${encodeURIComponent(weddingSlug)}/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
     guestCode: personalGuest ? personalGuest.inviteCode : undefined,
     name: guestName,
     phone: phone || undefined,
     rsvpStatus,
     attendeeCount: rsvpStatus === 'attending' ? 1 : 0,
     guestMessage: note || undefined,
    }),
   });
   const result = await res.json();
   if (!res.ok || !result.success) {
    throw new Error(result.error || 'Could not save RSVP.');
   }
   if (statusEl) statusEl.textContent = `Thank you, ${guestName}! Your RSVP has been saved.`;
   form.reset();
  } catch (err) {
   if (statusEl) statusEl.textContent = err && err.message ? err.message : 'Error submitting RSVP. Please try again.';
  } finally {
   if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save RSVP';
   }
  }
 });
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){for(let i=0;i<18;i++){const petal=document.createElement('span');petal.className='petal';petal.style.left=Math.random()*100+'%';petal.style.animationDuration=8+Math.random()*9+'s';petal.style.animationDelay=-Math.random()*15+'s';petal.style.setProperty('--drift',Math.random()*160-80+'px');$('petals').append(petal);}if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(el=>{el.classList.add('ready');observer.observe(el);});}}