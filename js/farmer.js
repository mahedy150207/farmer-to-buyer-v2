// ===== farmer.js — কৃষক ড্যাশবোর্ড =====
(async function () {
  const ctx = await requireRole(['farmer']);
  if (!ctx) return;
  const { profile } = ctx;

  // ---- ট্যাব পরিবর্তন ----
  $$('#side button').forEach(b => b.onclick = () => {
    $$('#side button').forEach(x => x.classList.toggle('on', x === b));
    ['new', 'mine', 'orders', 'prices', 'profile'].forEach(t => $('#tab-' + t).hidden = t !== b.dataset.tab);
  });

  // ---- ফর্মের ড্রপডাউন ----
  $('#cCat').innerHTML = CATEGORIES.map(c => `<option value="${c.id}">${c.emoji} ${c.bn}</option>`).join('');
  $('#cUnit').innerHTML = Object.entries(UNITS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('#cDist').innerHTML = districtOptions(profile.district, 'জেলা বেছে নিন');

  // ---- ছবি প্রিভিউ ----
  let photoFile = null;
  $('#photoInput').onchange = e => {
    photoFile = e.target.files[0] || null;
    $('#preview').innerHTML = photoFile ? `<img src="${URL.createObjectURL(photoFile)}" alt="প্রিভিউ">` : '';
  };

  // ---- বাজারদর ----
  const prices = await API.listPrices().catch(() => []);
  $('#pBody').innerHTML = prices.map(p => `<tr><td><b>${esc(p.crop_name)}</b></td><td>${esc(p.district)}</td><td class="num">${taka(p.price)} / ${UNITS[p.unit] || p.unit}</td></tr>`).join('') || '<tr><td colspan="3">কোনো তথ্য নেই</td></tr>';

  // নাম লিখলে বাজারদর ইঙ্গিত দেখানো — ন্যায্য দাম ঠিক করতে সাহায্য করে
  const form = $('#cropForm');
  form.name.oninput = form.unit.onchange = () => {
    const m = prices.find(p => p.unit === form.unit.value && form.name.value.length > 1 && (form.name.value.includes(p.crop_name) || p.crop_name.includes(form.name.value)));
    $('#priceHint').textContent = m ? `💡 বাজারদর: ${taka(m.price)}/${UNITS[m.unit]} (${m.district})` : '';
  };

  // ---- বিজ্ঞাপন প্রকাশ ----
  form.onsubmit = async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'প্রকাশ হচ্ছে…';
    try {
      let image_url = null;
      if (photoFile) image_url = await API.uploadImage(profile.id, await resizeImage(photoFile));
      await API.createCrop({
        farmer_id: profile.id, farmer_name: profile.full_name,
        name: form.name.value.trim(), category: form.category.value,
        quantity: +form.quantity.value, unit: form.unit.value, price: +form.price.value,
        district: form.district.value, upazila: form.upazila.value.trim() || null,
        description: form.description.value.trim() || null, image_url,
      });
      toast('✅ বিজ্ঞাপন প্রকাশিত হয়েছে');
      form.reset(); photoFile = null; $('#preview').innerHTML = '';
      $('#cDist').value = profile.district || '';
      await load(); $('#side button[data-tab=mine]').click();
    } catch (err) { toast(err.message, true); }
    btn.disabled = false; btn.textContent = 'বিজ্ঞাপন প্রকাশ করুন';
  };

  // ---- আমার বিজ্ঞাপনের তালিকা ----
  function thumb(c) { return c.image_url ? `<img src="${esc(c.image_url)}" alt="" onerror="this.remove()">` : catOf(c.category).emoji; }
  function renderMine(crops) {
    $('#mineList').innerHTML = crops.length ? crops.map(c => `
      <div class="list-item">
        <div class="th g-${esc(c.category)}">${thumb(c)}</div>
        <div class="info"><b>${esc(c.name)}</b>
          <div class="meta num">${taka(c.price)}/${UNITS[c.unit]} · মজুত ${bn(c.quantity)} · ${esc(c.district)}</div>
          <span class="chip ${c.status === 'active' ? 'chip-green' : 'chip-gray'}">${c.status === 'active' ? 'চালু' : c.status === 'sold' ? 'বিক্রি শেষ' : 'লুকানো'}</span></div>
        <div class="acts">
          <button class="btn btn-ghost btn-sm" data-act="price" data-id="${c.id}" data-price="${c.price}">দাম বদলান</button>
          <button class="btn btn-ghost btn-sm" data-act="sold" data-id="${c.id}">${c.status === 'sold' ? 'আবার চালু' : 'বিক্রি শেষ'}</button>
          <button class="btn btn-danger btn-sm" data-act="del" data-id="${c.id}">মুছুন</button>
        </div></div>`).join('') : '<div class="empty">এখনো কোনো বিজ্ঞাপন নেই</div>';
  }
  $('#mineList').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.act === 'del') { if (!confirm('বিজ্ঞাপনটি মুছে ফেলবেন?')) return; await API.deleteCrop(b.dataset.id); }
      if (b.dataset.act === 'sold') { const c = mine.find(x => x.id === b.dataset.id); await API.updateCrop(c.id, { status: c.status === 'sold' ? 'active' : 'sold' }); }
      if (b.dataset.act === 'price') { const p = +prompt('নতুন দাম (৳):', b.dataset.price); if (!p) return; await API.updateCrop(b.dataset.id, { price: p }); }
      toast('✅ আপডেট হয়েছে'); load();
    } catch (err) { toast(err.message, true); }
  };

  // ---- আসা অর্ডার ----
  const NEXT = { pending: ['accepted', 'গ্রহণ করুন'], accepted: ['shipped', 'পাঠানো হয়েছে'], shipped: ['delivered', 'ডেলিভারি সম্পন্ন'] };
  async function renderOrders(orders) {
    const buyers = await API.profilesByIds([...new Set(orders.map(o => o.buyer_id))]);
    $('#ordersList').innerHTML = orders.length ? orders.map(o => {
      const [label, cls] = ORDER_STATUS[o.status]; const b = buyers[o.buyer_id]; const n = NEXT[o.status];
      return `<div class="list-item"><div class="info">
          <b>${esc(o.crop_name)}</b> — ${bn(o.quantity)} ${UNITS[o.unit] || ''}
          <div class="meta num">প্রস্তাবিত দর ${taka(o.unit_price)} · মোট <b>${taka(o.total)}</b> · ${o.delivery_mode === 'delivery' ? '🚚 ডেলিভারি' : '🏪 নিজে নেবেন'}</div>
          <div class="meta">👤 ${esc(o.buyer_name)} ${b && b.phone ? `· <a href="tel:${esc(b.phone)}" style="color:var(--green);font-weight:600">📞 ${esc(b.phone)}</a>` : ''}</div>
          ${o.note ? `<div class="meta">💬 ${esc(o.note)}</div>` : ''}
          <div class="meta">${PAY[o.payment_method].icon} <b>${PAY[o.payment_method].bn}</b> · <span class="chip ${PAY_STATUS[o.payment_status][1]}">${PAY_STATUS[o.payment_status][0]}</span></div>
          ${o.payment_trx ? `<div class="meta">TrxID: <b class="num">${esc(o.payment_trx)}</b> · প্রেরক: <span class="num">${esc(o.payment_sender || '-')}</span></div>` : ''}
          <span class="chip ${cls}">${label}</span> <span class="hint">${fmtDate(o.created_at)}</span></div>
        <div class="acts">
          ${n ? `<button class="btn btn-primary btn-sm" data-os="${n[0]}" data-id="${o.id}">${n[1]}</button>` : ''}
          ${o.status === 'pending' ? `<button class="btn btn-danger btn-sm" data-os="rejected" data-id="${o.id}">বাতিল</button>` : ''}
          ${o.payment_status === 'submitted' ? `<button class="btn btn-primary btn-sm" data-pay="paid" data-id="${o.id}">✔ টাকা পেয়েছি</button><button class="btn btn-danger btn-sm" data-pay="unpaid" data-id="${o.id}">ভুল TrxID</button>` : ''}
        </div></div>`;
    }).join('') : '<div class="empty">এখনো কোনো অর্ডার আসেনি</div>';
  }
  $('#ordersList').onclick = async e => {
    const b = e.target.closest('button[data-os],button[data-pay]'); if (!b) return;
    try {
      if (b.dataset.pay) await API.updateOrder(b.dataset.id, b.dataset.pay === 'unpaid' ? { payment_status: 'unpaid' } : { payment_status: 'paid' });
      else await API.setOrderStatus(b.dataset.id, b.dataset.os);
      toast('✅ আপডেট হয়েছে'); load();
    } catch (err) { toast(err.message, true); }
  };

  // ---- পেমেন্ট নম্বর সংরক্ষণ ----
  const pf = $('#payForm'); pf.bkash_number.value = profile.bkash_number || ''; pf.nagad_number.value = profile.nagad_number || ''; pf.bio.value = profile.bio || ''; pf.upazila.value = profile.upazila || '';
  pf.onsubmit = async e => {
    e.preventDefault();
    try { await API.updateProfile(profile.id, { bkash_number: pf.bkash_number.value.trim() || null, nagad_number: pf.nagad_number.value.trim() || null, bio: pf.bio.value.trim() || null, upazila: pf.upazila.value.trim() || null }); toast('✅ সংরক্ষিত হয়েছে'); }
    catch (err) { toast(err.message, true); }
  };

  // ---- প্রোফাইল ছবি আপলোড ----
  if (profile.avatar_url) { $('#avPrev').src = profile.avatar_url; $('#avPrev').style.display = 'block'; }
  $('#avInput').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const url = await API.uploadImage(profile.id, await resizeImage(f, 480));
      await API.updateProfile(profile.id, { avatar_url: url });
      profile.avatar_url = url; $('#avPrev').src = url; $('#avPrev').style.display = 'block'; toast('✅ ছবি সংরক্ষিত হয়েছে');
    } catch (err) { toast(err.message, true); }
  };

  // ---- ডাটা লোড ----
  let mine = [];
  async function load() {
    mine = await API.myCrops(profile.id);
    const orders = await API.farmerOrders(profile.id);
    const pend = orders.filter(o => o.status === 'pending').length;
    $('#pendBadge').innerHTML = pend ? `<span class="chip chip-amber">${bn(pend)}</span>` : '';
    const earned = orders.filter(o => o.status === 'delivered').reduce((s, o) => s + Number(o.total), 0);
    $('#stats').innerHTML = `
      <div class="stat"><b class="num">${bn(mine.filter(c => c.status === 'active').length)}</b><span>চালু বিজ্ঞাপন</span></div>
      <div class="stat"><b class="num">${bn(orders.length)}</b><span>মোট অর্ডার</span></div>
      <div class="stat"><b class="num">${bn(pend)}</b><span>অপেক্ষমাণ</span></div>
      <div class="stat"><b class="num">${taka(earned)}</b><span>মোট বিক্রি</span></div>`;
    renderMine(mine); renderOrders(orders);
  }
  load().catch(err => toast(err.message, true));
})();
