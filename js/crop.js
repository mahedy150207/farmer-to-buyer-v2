// ===== crop.js — ফসলের বিবরণ, কৃষকের সাথে যোগাযোগ, অর্ডার/দরদাম =====
(async function () {
  const { user, profile } = await initPage('market');
  const id = new URLSearchParams(location.search).get('id');
  const page = $('#page');
  const crop = id ? await API.getCrop(id) : null;
  if (!crop) { page.innerHTML = '<div class="empty" style="margin:40px 0">ফসলটি পাওয়া যায়নি। <a href="./market.html" style="color:var(--green)">বাজারে ফিরুন</a></div>'; return; }

  const cat = catOf(crop.category), unit = UNITS[crop.unit] || crop.unit;

  // কৃষকের যোগাযোগ (শুধু লগইন করা ইউজার দেখবে)
  let farmer = null;
  if (user && crop.farmer_id) farmer = (await API.profilesByIds([crop.farmer_id]))[crop.farmer_id];

  // বাজারদরের সাথে তুলনা
  let marketHint = '';
  try {
    const prices = await API.listPrices();
    const m = prices.find(p => p.unit === crop.unit && (crop.name.includes(p.crop_name) || p.crop_name.includes(crop.name)));
    if (m) {
      const diff = crop.price - m.price;
      marketHint = `<div class="box" style="background:var(--amber-soft);border-color:#fde68a">
        📊 <b>বাজারদর:</b> ${esc(m.district)} এ ${taka(m.price)}/${unit}।
        এই ফসলের দাম বাজারের চেয়ে <b>${taka(Math.abs(diff))} ${diff <= 0 ? 'কম ✅' : 'বেশি'}</b>।</div>`;
    }
  } catch (_) {}

  const isOwner = profile && profile.id === crop.farmer_id;
  const canOrder = profile && profile.role === 'buyer';

  page.innerHTML = `
  <div class="detail">
    <div>
      <div class="detail-img g-${esc(crop.category)}">${cat.emoji}<img src="${esc(crop.image_url || cat.img)}" alt="${esc(crop.name)}" onerror="this.remove()"></div>
      <div class="box" style="margin-top:18px">
        <h3 style="margin-bottom:8px">বিবরণ</h3>
        <p style="color:var(--mute)">${esc(crop.description || 'কৃষক কোনো বিবরণ দেননি।')}</p>
      </div>
    </div>
    <div>
      <span class="chip chip-green">${cat.emoji} ${cat.bn}</span>
      <h1 style="font-size:34px;margin:10px 0 6px">${esc(crop.name)}</h1>
      <div class="price num" style="font-size:36px">${taka(crop.price)}<small> / ${unit}</small></div>
      <p class="meta" style="margin:8px 0">📦 মজুত: <b class="num">${bn(crop.quantity)} ${unit}</b> &nbsp;·&nbsp; <img class="pin" src="./images/pin.png" alt=""> ${esc(crop.district)}${crop.upazila ? ' - ' + esc(crop.upazila) : ''}</p>
      ${marketHint}

      <div class="box">
        <h3 style="margin-bottom:10px">👨‍🌾 কৃষক</h3>
        <a href="./farmer-profile.html?id=${encodeURIComponent(crop.farmer_id || '')}" style="display:flex;align-items:center;gap:12px">${crop.farmer_avatar ? `<img src="${esc(crop.farmer_avatar)}" alt="" style="width:56px;height:56px;border-radius:50%;object-fit:cover">` : ''}<b>${esc(crop.farmer_name || 'কৃষক')}</b>${crop.farmer_verified ? ' <span class="vf">🛡️ যাচাইকৃত</span>' : ''}</a>
        ${farmer ? `<div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">
            <a class="btn btn-primary btn-sm" href="tel:${esc(farmer.phone || '')}">📞 কল করুন ${esc(farmer.phone || '')}</a>
            <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/88${esc((farmer.phone || '').replace(/\D/g, '').replace(/^88/, ''))}">💬 WhatsApp</a></div>`
          : `<p class="hint" style="margin-top:8px">🔒 ফোন নম্বর দেখতে <a href="./login.html?next=${encodeURIComponent('./' + location.pathname.split('/').pop() + location.search)}" style="color:var(--green);font-weight:600">লগইন করুন</a></p>`}
      </div>

      <div class="box" id="orderBox">
        ${isOwner ? '<p>এটি আপনার নিজের বিজ্ঞাপন।</p>'
        : !user ? `<a class="btn btn-primary btn-block" href="./login.html?next=${encodeURIComponent('./' + location.pathname.split('/').pop() + location.search)}">অর্ডার করতে লগইন করুন</a>`
        : !canOrder ? '<p class="hint">অর্ডার করতে ক্রেতা অ্যাকাউন্ট প্রয়োজন।</p>'
        : `<h3 style="margin-bottom:14px">🛒 অর্ডার / দরদাম</h3>
          <form id="orderForm">
            <div class="row2">
              <div class="fg"><label>পরিমাণ (${unit})</label><input class="input num" type="number" name="qty" min="1" max="${crop.quantity}" step="any" value="1" required></div>
              <div class="fg"><label>আপনার প্রস্তাবিত দর (৳/${unit})</label><input class="input num" type="number" name="price" min="1" step="any" value="${crop.price}" required></div>
            </div>
            <div class="fg"><label>ডেলিভারি</label><select class="input" name="mode"><option value="pickup">নিজে সংগ্রহ করব</option><option value="delivery">কৃষক/পরিবহনে পাঠাবেন</option></select></div>
            <div class="fg"><label>পেমেন্ট পদ্ধতি</label><select class="input" name="pay"><option value="cod">💵 ক্যাশ অন ডেলিভারি</option><option value="bkash">🟣 বিকাশ</option><option value="nagad">🟠 নগদ</option></select><span class="hint">বিকাশ/নগদ বাছলে কৃষক গ্রহণ করার পর পেমেন্ট করতে হবে।</span></div>
            <div class="fg"><label>কৃষকের জন্য বার্তা (ঐচ্ছিক)</label><textarea class="input" name="note" placeholder="যেমন: কাল সকালে নিতে চাই"></textarea></div>
            <div class="total-box"><span>মোট দাম</span><b class="num" id="total">${taka(crop.price)}</b></div>
            <button class="btn btn-primary btn-block" type="submit">অর্ডার অনুরোধ পাঠান</button>
            <p class="hint" style="margin-top:8px">দাম কমিয়ে লিখলে সেটি দরদামের প্রস্তাব হিসেবে যাবে। কৃষক গ্রহণ বা বাতিল করবেন।</p>
          </form>`}
      </div>
    </div>
  </div>`;

  const form = $('#orderForm');
  if (!form) return;
  const upd = () => { $('#total').textContent = taka((+form.qty.value || 0) * (+form.price.value || 0)); };
  form.qty.oninput = form.price.oninput = upd;

  form.onsubmit = async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      if (+form.qty.value > crop.quantity) throw new Error('মজুতের চেয়ে বেশি পরিমাণ দেওয়া যাবে না');
      await API.createOrder({
        crop_id: crop.id, buyer_id: profile.id, quantity: +form.qty.value,
        unit_price: +form.price.value, delivery_mode: form.mode.value, payment_method: form.pay.value, note: form.note.value.trim() || null,
      });
      toast('✅ অর্ডার অনুরোধ পাঠানো হয়েছে');
      setTimeout(() => location.href = './buyer.html', 1200);
    } catch (err) { toast(err.message, true); btn.disabled = false; }
  };
})();
