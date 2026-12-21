// ===== ui.js — সব পেজে ব্যবহৃত সাধারণ ফাংশন (নেভবার, ফুটার, টোস্ট ইত্যাদি) =====
const CATEGORIES = [
  { id: 'veg', bn: 'শাকসবজি', emoji: '🥬', img: './images/categories/veg.jpg' },
  { id: 'fruit', bn: 'ফলমূল', emoji: '🥭', img: './images/categories/fruit.jpg' },
  { id: 'rice', bn: 'ধান ও চাল', emoji: '🌾', img: './images/categories/rice.jpg' },
  { id: 'fish', bn: 'মাছ', emoji: '🐟', img: './images/categories/fish.jpg' },
  { id: 'meat', bn: 'মাংস', emoji: '🍖', img: './images/categories/meat.jpg' },
  { id: 'dairy', bn: 'ডেইরি ও ডিম', emoji: '🥚', img: './images/categories/dairy.jpg' },
  { id: 'spice', bn: 'মসলা', emoji: '🌶️', img: './images/categories/spice.jpg' },
];
const UNITS = { kg: 'কেজি', mon: 'মণ', dozen: 'ডজন', piece: 'পিস', ton: 'টন' };
const DISTRICTS = ['ঢাকা','গাজীপুর','নারায়ণগঞ্জ','নরসিংদী','মানিকগঞ্জ','মুন্সীগঞ্জ','কিশোরগঞ্জ','টাঙ্গাইল','ফরিদপুর','গোপালগঞ্জ','মাদারীপুর','রাজবাড়ী','শরীয়তপুর','চট্টগ্রাম','কক্সবাজার','কুমিল্লা','ফেনী','ব্রাহ্মণবাড়িয়া','নোয়াখালী','চাঁদপুর','লক্ষ্মীপুর','খাগড়াছড়ি','রাঙ্গামাটি','বান্দরবান','রাজশাহী','নাটোর','নওগাঁ','চাঁপাইনবাবগঞ্জ','পাবনা','সিরাজগঞ্জ','বগুড়া','জয়পুরহাট','খুলনা','বাগেরহাট','সাতক্ষীরা','যশোর','ঝিনাইদহ','মাগুরা','নড়াইল','কুষ্টিয়া','চুয়াডাঙ্গা','মেহেরপুর','বরিশাল','ভোলা','পটুয়াখালী','পিরোজপুর','বরগুনা','ঝালকাঠি','সিলেট','মৌলভীবাজার','হবিগঞ্জ','সুনামগঞ্জ','রংপুর','দিনাজপুর','গাইবান্ধা','কুড়িগ্রাম','লালমনিরহাট','নীলফামারী','পঞ্চগড়','ঠাকুরগাঁও','ময়মনসিংহ','জামালপুর','শেরপুর','নেত্রকোনা'];
const ORDER_STATUS = {
  pending: ['অপেক্ষমাণ', 'chip-amber'], accepted: ['কৃষক নিশ্চিত করেছেন', 'chip-green'],
  shipped: ['পরিবহনে আছে', 'chip-green'], delivered: ['ডেলিভারি সম্পন্ন', 'chip-green'],
  rejected: ['কৃষক বাতিল করেছেন', 'chip-red'], cancelled: ['ক্রেতা বাতিল করেছেন', 'chip-gray'],
};

// ---- ছোট হেল্পার ----
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bn = n => Number(n).toLocaleString('bn-BD', { maximumFractionDigits: 1 });
const taka = n => '৳' + bn(n);
const catOf = id => CATEGORIES.find(c => c.id === id) || CATEGORIES[0];
const fmtDate = d => new Date(d).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long' });
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const districtOptions = (sel = '', first = 'সব জেলা') =>
  `<option value="">${first}</option>` + DISTRICTS.map(d => `<option ${d === sel ? 'selected' : ''}>${d}</option>`).join('');

function toast(msg, isErr = false) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.toggle('err', isErr);
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200);
}

// ছবি আপলোডের আগে ছোট করা (ডাটা সাশ্রয়ী — কৃষকের মোবাইল নেটের জন্য জরুরি)
function resizeImage(file, max = 1000) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = img.width * r; c.height = img.height * r;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => b ? res(b) : rej(new Error('ছবি প্রসেস হয়নি')), 'image/jpeg', 0.82);
    };
    img.onerror = () => rej(new Error('ছবিটি পড়া যায়নি'));
    img.src = URL.createObjectURL(file);
  });
}

// ---- পেমেন্ট পদ্ধতি ----
const PAY = {
  cod: { bn: 'ক্যাশ অন ডেলিভারি', cls: 'chip-gray', icon: '💵' },
  bkash: { bn: 'বিকাশ', cls: 'chip-bkash', icon: '🟣' },
  nagad: { bn: 'নগদ', cls: 'chip-nagad', icon: '🟠' },
};
const PAY_STATUS = { unpaid: ['পেমেন্ট বাকি', 'chip-amber'], submitted: ['যাচাই অপেক্ষমাণ', 'chip-amber'], paid: ['পেমেন্ট সম্পন্ন ✔', 'chip-green'] };

// ---- ক্রপ কার্ড (হোম ও মার্কেটে একই ডিজাইন) ----
const CROP_MAP = {};
function freshTag(c) {
  const d = Math.floor((Date.now() - new Date(c.created_at)) / 864e5);
  return d <= 0 ? ['আজকের তাজা', 'fresh'] : d <= 3 ? [`${bn(d)} দিন আগে`, 'ok'] : [`${bn(d)} দিন আগে`, 'old'];
}
function cropCard(c) {
  CROP_MAP[c.id] = c;
  const cat = catOf(c.category), u = UNITS[c.unit] || c.unit, ft = freshTag(c);
  const href = `./crop.html?id=${encodeURIComponent(c.id)}`;
  return `<article class="card">
    <a class="card-img g-${esc(c.category)}" href="${href}">
      ${cat.emoji}<img loading="lazy" src="${esc(c.image_url || cat.img)}" alt="${esc(c.name)}" onerror="this.remove()">
      <span class="tag ${ft[1]}">🕒 ${ft[0]}</span>
    </a>
    <div class="card-body">
      <h3><a href="${href}">${esc(c.name)}</a></h3>
      <div class="meta"><a class="flink" href="./farmer-profile.html?id=${encodeURIComponent(c.farmer_id || '')}">${c.farmer_avatar ? `<img class="mini-av" loading="lazy" src="${esc(c.farmer_avatar)}" alt="">` : ''}${esc(c.farmer_name || 'কৃষক')}</a> ${c.farmer_verified ? '<span class="vf">🛡️ যাচাইকৃত</span>' : '<span class="pd">যাচাই চলছে</span>'}</div>
      <div class="meta"><img class="pin" src="./images/pin.png" alt=""> ${esc(c.district)}${c.upazila ? ' - ' + esc(c.upazila) : ''}</div>
      <div class="price-row">
        <div class="price num">${taka(c.price)}<small> / ${u}</small></div>
        <div class="stock">মজুত<br><b class="num">${bn(c.quantity)} ${u}</b></div>
      </div>
      <div class="card-acts">
        <button class="btn btn-primary" data-buy="${esc(c.id)}">সরাসরি কিনুন</button>
        <button class="btn btn-outline-amber" data-offer="${esc(c.id)}">দরদাম করুন</button>
      </div>
    </div></article>`;
}

// ---- অর্ডার / দরদাম মোডাল (কার্ডের বাটন থেকে খোলে) ----
function openOrderModal(crop, mode) {
  const { user, profile } = window.CTX || {};
  if (!DEMO && !user) { location.href = './login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search); return; }
  if (!DEMO && profile.role !== 'buyer') { toast('অর্ডার করতে ক্রেতা অ্যাকাউন্ট লাগবে', true); return; }
  const u = UNITS[crop.unit] || crop.unit;
  const step = crop.unit === 'mon' ? 1 : crop.unit === 'dozen' ? 5 : crop.unit === 'piece' ? 5 : 10;
  const st = { tab: mode, qty: Math.min(crop.quantity, crop.unit === 'mon' ? 5 : step * 5), offer: Math.round(crop.price * 0.93), pay: 'cod', delivery: 'pickup' };
  const m = document.createElement('div'); m.className = 'modal';
  document.body.appendChild(m); document.body.style.overflow = 'hidden';
  const close = () => { m.remove(); document.body.style.overflow = ''; };
  const render = () => {
    const unit = st.tab === 'offer' ? st.offer : crop.price, total = st.qty * unit;
    m.innerHTML = `<div class="modal-bg" data-x></div><div class="modal-box">
      <div class="modal-head"><div class="th g-${esc(crop.category)}">${catOf(crop.category).emoji}<img src="${esc(crop.image_url || catOf(crop.category).img)}" alt="" onerror="this.remove()"></div>
        <div style="flex:1;min-width:0"><b style="font-size:19px">${esc(crop.name)}</b><div class="meta">${esc(crop.farmer_name || '')} · ${taka(crop.price)}/${u}</div></div>
        <button data-x class="xbtn" aria-label="বন্ধ">✕</button></div>
      <div class="modal-body">
        <div class="seg"><button data-tab="direct" class="${st.tab === 'direct' ? 'on' : ''}">সরাসরি কিনুন</button><button data-tab="offer" class="${st.tab === 'offer' ? 'on amber' : ''}">দরদাম করুন</button></div>
        <div class="fg"><label>পরিমাণ (${u}) — মজুত ${bn(crop.quantity)}</label>
          <div class="stepper"><button data-q="-${step}">−</button><input class="num" type="number" id="mQty" value="${st.qty}" min="1" max="${crop.quantity}"><button data-q="${step}">＋</button></div></div>
        ${st.tab === 'offer' ? `<div class="fg"><label>আপনার প্রস্তাবিত দর (৳/${u})</label><div class="stepper"><button data-o="-1">−</button><input class="num" type="number" id="mOffer" value="${st.offer}" min="1"><button data-o="1">＋</button></div>
          <span class="hint">${st.offer < crop.price ? `আপনি মোট ${taka((crop.price - st.offer) * st.qty)} সাশ্রয়ী দর চাইছেন` : 'দাম কমিয়ে প্রস্তাব দিন'}</span></div>` : ''}
        <div class="fg"><label>ডেলিভারি</label><div class="radios">
          <label class="${st.delivery === 'pickup' ? 'on' : ''}"><input type="radio" name="mDel" value="pickup" ${st.delivery === 'pickup' ? 'checked' : ''}>🏪 নিজে সংগ্রহ</label>
          <label class="${st.delivery === 'delivery' ? 'on' : ''}"><input type="radio" name="mDel" value="delivery" ${st.delivery === 'delivery' ? 'checked' : ''}>🚚 পাঠাতে হবে</label></div></div>
        <div class="fg"><label>পেমেন্ট পদ্ধতি</label><div class="radios three">
          ${Object.entries(PAY).map(([k, v]) => `<label class="${st.pay === k ? 'on' : ''}"><input type="radio" name="mPay" value="${k}" ${st.pay === k ? 'checked' : ''}>${v.icon} ${v.bn}</label>`).join('')}</div>
          ${st.pay !== 'cod' ? '<span class="hint">কৃষক অর্ডার গ্রহণ করলে "আমার অর্ডার" পেজ থেকে পেমেন্ট সম্পন্ন করবেন।</span>' : ''}</div>
        <div class="total-box"><span>মোট</span><b class="num">${taka(total)}</b></div>
        <button class="btn btn-primary btn-block" data-go>${st.tab === 'offer' ? 'দরদামের প্রস্তাব পাঠান' : 'অর্ডার নিশ্চিত করুন'}</button>
      </div></div>`;
  };
  const sync = () => { const q = $('#mQty', m); if (q) st.qty = Math.max(1, Math.min(crop.quantity, +q.value || 1)); const o = $('#mOffer', m); if (o) st.offer = Math.max(1, +o.value || 1); };
  m.addEventListener('click', async e => {
    const t = e.target; sync();
    if (t.closest('[data-x]')) return close();
    if (t.dataset.tab) { st.tab = t.dataset.tab; return render(); }
    if (t.dataset.q) { st.qty = Math.max(1, Math.min(crop.quantity, st.qty + +t.dataset.q)); return render(); }
    if (t.dataset.o) { st.offer = Math.max(1, st.offer + +t.dataset.o * Math.max(1, Math.round(crop.price * 0.01))); return render(); }
    if (t.closest('[data-go]')) {
      try {
        if (DEMO) demoErr();
        await API.createOrder({ crop_id: crop.id, buyer_id: profile.id, quantity: st.qty, unit_price: st.tab === 'offer' ? st.offer : crop.price,
          delivery_mode: st.delivery, payment_method: st.pay, note: st.tab === 'offer' ? 'দরদামের প্রস্তাব' : null });
        toast('✅ অনুরোধ পাঠানো হয়েছে'); setTimeout(() => location.href = './buyer.html', 900);
      } catch (err) { toast(err.message, true); }
    }
  });
  m.addEventListener('input', e => { if (e.target.id === 'mQty' || e.target.id === 'mOffer') { /* টাইপ করার সময় রি-রেন্ডার নয় */ } });
  m.addEventListener('change', e => {
    sync();
    if (e.target.name === 'mDel') st.delivery = e.target.value;
    if (e.target.name === 'mPay') st.pay = e.target.value;
    if (e.target.id === 'mQty' || e.target.id === 'mOffer' || e.target.name) render();
  });
  render();
}
function bindCropActions() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-buy],[data-offer]'); if (!b || b.closest('.modal')) return;
    const id = b.dataset.buy || b.dataset.offer; const c = CROP_MAP[id]; if (c) openOrderModal(c, b.dataset.buy ? 'direct' : 'offer');
  });
}

// ---- নেভবার ও ফুটার ----
function dashLink(profile) {
  if (!profile) return './login.html';
  return profile.role === 'admin' ? './admin.html' : profile.role === 'farmer' ? './farmer.html' : './buyer.html';
}

async function initPage(active = '') {
  if (!document.querySelector('link[rel=icon]')) document.head.insertAdjacentHTML('beforeend', '<link rel="icon" type="image/png" href="./images/logo.png">');
  const user = await API.getUser();
  const profile = user ? await API.getProfile(user.id) : null;
  const nav = `
  ${DEMO ? '<div class="demo-banner">🧪 ডেমো মোড চালু — Supabase সংযোগ দিলে লগইন ও পোস্ট কাজ করবে (js/config.js দেখুন)</div>' : ''}
  <header class="nav"><div class="container nav-in">
    <a href="./index.html" class="logo"><img class="logo-img" src="./images/logo.png" alt="লোগো"><span class="logo-text">Farmer-to-Buyer<small>Agricultural Marketplace</small></span></a>
    <button class="nav-toggle" aria-label="মেনু" onclick="document.querySelector('.nav-links').classList.toggle('open')">☰</button>
    <nav class="nav-links">
      <a class="link ${active === 'home' ? 'active' : ''}" href="./index.html">হোম</a>
      <a class="link ${active === 'market' ? 'active' : ''}" href="./market.html">ফসল বাজার</a>
      <a class="link" href="./index.html#prices">বাজারদর</a>
      <a class="link" href="./index.html#farmers">কৃষক</a>
      <a class="link" href="./index.html#about">আমাদের কথা</a>
      ${profile
        ? `<a class="link ${active === 'dash' ? 'active' : ''}" href="${dashLink(profile)}">আমার ড্যাশবোর্ড</a>
           <button class="btn btn-ghost btn-sm" id="logoutBtn">লগআউট</button>`
        : `<a class="link" href="./login.html">লগইন</a>
           <a class="btn btn-amber btn-sm" href="./login.html?role=farmer">কৃষক হিসেবে যোগ দিন</a>`}
    </nav></div></header>`;
  const foot = `
  <footer class="footer"><div class="container">
    <div class="footer-grid">
      <div><div class="logo" style="color:#fff"><img class="logo-img" src="./images/logo.png" alt="লোগো"><span class="logo-text">Farmer-to-Buyer<small>Agricultural Marketplace</small></span></div>
        <p style="margin-top:12px;max-width:300px">মধ্যস্বত্বভোগী ছাড়াই কৃষক ও ক্রেতার সরাসরি যোগাযোগ — ন্যায্য দাম, তাজা ফসল।</p></div>
      <div><h4>বাজার</h4><a href="./market.html">সব ফসল</a><a href="./market.html?category=veg">সবজি</a><a href="./market.html?category=fruit">ফল</a><a href="./market.html?category=fish">মাছ</a><a href="./market.html?category=meat">মাংস</a></div>
      <div><h4>কৃষকদের জন্য</h4><a href="./login.html?role=farmer">নিবন্ধন করুন</a><a href="./farmer.html">বিজ্ঞাপন দিন</a><a href="./index.html#prices">আজকের বাজারদর</a></div>
      <div><h4>সহায়তা</h4><a href="#">কীভাবে কাজ করে</a><a href="#">গোপনীয়তা নীতি</a><a href="#">যোগাযোগ</a></div>
    </div>
    <div class="copy">© ${new Date().getFullYear()} Farmer-to-Buyer Agricultural Marketplace। সর্বস্বত্ব সংরক্ষিত।</div>
  </div></footer>`;
  document.body.insertAdjacentHTML('afterbegin', nav);
  document.body.insertAdjacentHTML('beforeend', foot);
  const lo = $('#logoutBtn');
  if (lo) lo.onclick = async () => { await API.signOut(); location.href = './index.html'; };

  // স্ক্রল করলে সেকশন ধীরে ধীরে ভেসে ওঠার অ্যানিমেশন
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .1 });
  $$('.reveal').forEach(el => io.observe(el));
  window.CTX = { user, profile }; bindCropActions();
  return { user, profile };
}

// শুধু নির্দিষ্ট ভূমিকার লোক ঢুকতে পারবে
async function requireRole(roles, active = 'dash') {
  const ctx = await initPage(active);
  if (DEMO) { toast('ডেমো মোড: Supabase সংযোগ ছাড়া ড্যাশবোর্ড চলবে না', true); }
  if (!ctx.profile) { location.href = './login.html'; return null; }
  if (!roles.includes(ctx.profile.role)) { location.href = dashLink(ctx.profile); return null; }
  if (ctx.profile.is_blocked) { document.body.innerHTML = '<div class="container section"><h2>আপনার অ্যাকাউন্ট সাময়িকভাবে বন্ধ আছে।</h2></div>'; return null; }
  return ctx;
}
