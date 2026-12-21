// ===== admin.js — অ্যাডমিন প্যানেল =====
(async function () {
  const ctx = await requireRole(['admin']);
  if (!ctx) return;

  $$('#side button').forEach(b => b.onclick = () => {
    $$('#side button').forEach(x => x.classList.toggle('on', x === b));
    ['users', 'crops', 'orders', 'prices'].forEach(t => $('#tab-' + t).hidden = t !== b.dataset.tab);
  });
  $('#pDist').innerHTML = districtOptions('ঢাকা', 'বাজার বেছে নিন');
  $('#pUnit').innerHTML = Object.entries(UNITS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  const ROLE = { farmer: '👨‍🌾 কৃষক', buyer: '🛒 ক্রেতা', admin: '🛡️ অ্যাডমিন' };

  async function load() {
    const [users, crops, orders, prices] = await Promise.all([API.allProfiles(), API.allCrops(), API.allOrders(), API.listPrices()]);
    const nm = Object.fromEntries(users.map(u => [u.id, u.full_name]));

    $('#stats').innerHTML = `
      <div class="stat"><b class="num">${bn(users.filter(u => u.role === 'farmer').length)}</b><span>কৃষক</span></div>
      <div class="stat"><b class="num">${bn(users.filter(u => u.role === 'buyer').length)}</b><span>ক্রেতা</span></div>
      <div class="stat"><b class="num">${bn(crops.filter(c => c.status === 'active').length)}</b><span>চালু বিজ্ঞাপন</span></div>
      <div class="stat"><b class="num">${bn(orders.length)}</b><span>মোট অর্ডার</span></div>`;

    $('#uBody').innerHTML = users.map(u => `<tr>
      <td><b>${esc(u.full_name)}</b></td><td>${ROLE[u.role]}</td><td>${esc(u.phone || '-')}</td><td>${esc(u.district || '-')}</td>
      <td>${u.is_blocked ? '<span class="chip chip-red">ব্লক</span>' : u.is_verified ? '<span class="chip chip-green">✔ যাচাইকৃত</span>' : '<span class="chip chip-gray">যাচাই বাকি</span>'}</td>
      <td>${u.role === 'admin' ? '' : `
        <button class="btn btn-ghost btn-sm" data-u="${u.id}" data-patch='${JSON.stringify({ is_verified: !u.is_verified })}'>${u.is_verified ? 'যাচাই বাতিল' : 'যাচাই করুন'}</button>
        <button class="btn btn-danger btn-sm" data-u="${u.id}" data-patch='${JSON.stringify({ is_blocked: !u.is_blocked })}'>${u.is_blocked ? 'আনব্লক' : 'ব্লক'}</button>`}</td></tr>`).join('');

    $('#cBody').innerHTML = crops.map(c => `<tr>
      <td><a href="./crop.html?id=${c.id}"><b>${esc(c.name)}</b></a></td><td>${esc(nm[c.farmer_id] || c.farmer_name || '-')}</td>
      <td class="num">${taka(c.price)}/${UNITS[c.unit]}</td><td>${esc(c.district)}</td>
      <td><span class="chip ${c.status === 'active' ? 'chip-green' : 'chip-gray'}">${c.status}</span></td>
      <td><button class="btn btn-ghost btn-sm" data-c="${c.id}" data-st="${c.status === 'hidden' ? 'active' : 'hidden'}">${c.status === 'hidden' ? 'দেখান' : 'লুকান'}</button>
          <button class="btn btn-danger btn-sm" data-cdel="${c.id}">মুছুন</button></td></tr>`).join('') || '<tr><td colspan="6">কিছু নেই</td></tr>';

    $('#oBody').innerHTML = orders.map(o => `<tr><td>${esc(o.crop_name)}</td><td>${esc(o.buyer_name)}</td>
      <td class="num">${bn(o.quantity)} ${UNITS[o.unit] || ''}</td><td class="num">${taka(o.total)}</td>
      <td><span class="chip ${ORDER_STATUS[o.status][1]}">${ORDER_STATUS[o.status][0]}</span></td><td>${fmtDate(o.created_at)}</td></tr>`).join('') || '<tr><td colspan="6">কিছু নেই</td></tr>';

    $('#pBody').innerHTML = prices.map(p => `<tr><td><b>${esc(p.crop_name)}</b></td><td>${esc(p.district)}</td>
      <td class="num">${taka(p.price)}/${UNITS[p.unit] || p.unit}</td>
      <td><button class="btn btn-danger btn-sm" data-pdel="${p.id}">মুছুন</button></td></tr>`).join('');
  }

  // একটি ক্লিক হ্যান্ডলারে সব অ্যাকশন (event delegation)
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.u) await API.updateProfile(b.dataset.u, JSON.parse(b.dataset.patch));
      else if (b.dataset.c) await API.updateCrop(b.dataset.c, { status: b.dataset.st });
      else if (b.dataset.cdel) { if (!confirm('মুছে ফেলবেন?')) return; await API.deleteCrop(b.dataset.cdel); }
      else if (b.dataset.pdel) await API.deletePrice(b.dataset.pdel);
      else return;
      toast('✅ সম্পন্ন'); load();
    } catch (err) { toast(err.message, true); }
  });

  $('#priceForm').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    try {
      await API.savePrice({ crop_name: f.crop_name.value.trim(), district: f.district.value, price: +f.price.value, unit: f.unit.value });
      toast('✅ বাজারদর যোগ হয়েছে'); f.reset(); load();
    } catch (err) { toast(err.message, true); }
  };
  load().catch(err => toast(err.message, true));
})();
