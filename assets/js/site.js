/* yocaden.com — shared JS: nav, room rendering, FAQ, payment copy, inquiry form.
   Static site; the only backend is /api/inquire (Cloudflare Pages Function). */

/* ---- rooms (edit here to add/update) ---- */
const ROOMS = [
  {
    id: 'room-1',
    name: 'Private Room 1',
    price: 800,
    status: 'available',            // available | soon | rented
    img: '/assets/img/room-1.jpg',  // drop a photo path in /assets/img and set here
    features: [
      'Private bedroom, shared bath',
      'Fully furnished',
      'All utilities + Wi-Fi included',
      'Month-to-month or lease',
      'Quiet Kathleen, GA neighborhood',
    ],
  },
  {
    id: 'room-2',
    name: 'Private Room 2',
    price: 800,
    status: 'available',
    img: '/assets/img/room-2.jpg',
    features: [
      'Private bedroom, shared bath',
      'Fully furnished',
      'All utilities + Wi-Fi included',
      'Month-to-month or lease',
      'Quiet Kathleen, GA neighborhood',
    ],
  },
];

const STATUS_LABEL = { available: 'Available Now', soon: 'Coming Soon', rented: 'Rented' };
const STATUS_CLASS  = { available: '', soon: 'soon', rented: 'gone' };

function renderRooms(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.innerHTML = ROOMS.map(r => `
    <article class="room">
      <div class="ph">${r.img ? `<img src="${r.img}" alt="${r.name}">` : 'Photo coming soon'}
        <span class="badge ${STATUS_CLASS[r.status]}">${STATUS_LABEL[r.status]}</span>
      </div>
      <div class="body">
        <h3>${r.name}</h3>
        <div class="price">$${r.price}<small> / mo · utilities included</small></div>
        <ul>${r.features.map(f => `<li>${f}</li>`).join('')}</ul>
        <a class="btn accent" href="/apply/?room=${encodeURIComponent(r.name)}">Inquire About This Room</a>
      </div>
    </article>`).join('');
}

/* ---- nav ---- */
function toggleNav() {
  const l = document.getElementById('nav-links');
  if (l) l.classList.toggle('open');
}

/* ---- copy-to-clipboard for payment handles ---- */
function copyHandle(text, btn) {
  navigator.clipboard?.writeText(text).then(() => {
    const old = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = old; }, 1500);
  });
}

/* ---- inquiry form ---- */
function initInquiryForm() {
  const form = document.getElementById('inquiryForm');
  if (!form) return;

  // prefill room from ?room=
  const room = new URLSearchParams(location.search).get('room');
  if (room) {
    const rf = form.querySelector('[name="room"]');
    if (rf) rf.value = room;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('formMsg');
    const btn = form.querySelector('button[type="submit"]');
    if (form.querySelector('[name="company"]').value) return; // honeypot
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const data = Object.fromEntries(new FormData(form).entries());
      const res = await fetch('/api/inquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('bad status ' + res.status);
      form.reset();
      msg.className = 'form-msg ok';
      msg.textContent = "Thanks — Caden got your message and will reach out soon. For the fastest reply, text (769) 203-1122.";
    } catch (err) {
      msg.className = 'form-msg err';
      msg.innerHTML = 'Something went wrong sending that. Please text Caden at <b>(769) 203-1122</b> or email <b>cadenoutlaw12@icloud.com</b>.';
    } finally {
      btn.disabled = false; btn.textContent = 'Send Inquiry';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderRooms('roomGrid');
  initInquiryForm();
});
