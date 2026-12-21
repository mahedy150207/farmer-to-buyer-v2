// ===== home.js — হোম পেজের লজিক =====
(async function () {
  await initPage('home');

  // সার্চ বারের ড্রপডাউন ভরা
  $('#hsDistrict').innerHTML = districtOptions('', 'সব জেলা');
  // ছবিসহ কাস্টম ক্যাটাগরি ড্রপডাউন
  const cdItems = [{ id: '', bn: 'সব ক্যাটাগরি', img: './images/logo.png' }, ...CATEGORIES];
  const cdBtn = $('#cdBtn'), cdList = $('#cdList');
  const cdPick = c => { $('#hsCat').value = c.id; $('#cdLabel').innerHTML = `<img src="${c.img}" alt="">${c.bn}`; cdList.hidden = true; cdBtn.setAttribute('aria-expanded', 'false'); };
  cdList.innerHTML = cdItems.map((c, i) => `<li role="option" data-i="${i}"><img src="${c.img}" alt="">${c.bn}</li>`).join('');
  cdPick(cdItems[0]);
  cdBtn.onclick = () => { cdList.hidden = !cdList.hidden; cdBtn.setAttribute('aria-expanded', String(!cdList.hidden)); };
  cdList.onclick = e => { const li = e.target.closest('li'); if (li) cdPick(cdItems[+li.dataset.i]); };
  document.addEventListener('click', e => { if (!e.target.closest('#hsCatBox')) cdList.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cdList.hidden = true; });

  // সার্চ সাবমিট করলে market.html এ ফিল্টারসহ পাঠানো
  $('#heroSearch').addEventListener('submit', e => {
    e.preventDefault();
    const p = new URLSearchParams();
    new FormData(e.target).forEach((v, k) => v && p.set(k, v));
    location.href = './market.html?' + p.toString();
  });

  // ক্যাটাগরি কার্ড
  $('#cats').innerHTML = CATEGORIES.map(c => `<a class="cat" href="./market.html?category=${c.id}"><span class="cat-img"><img src="${c.img}" alt="${c.bn}" loading="lazy"></span><b>${c.bn}</b></a>`).join('');

  // হিরোর ক্যাটাগরি চিপ
  $('#heroChips').innerHTML = CATEGORIES.map(c => `<a href="./market.html?category=${c.id}"><img src="${c.img}" alt="${c.bn}" loading="lazy"><span>${c.bn}</span></a>`).join('');

  // সর্বশেষ ৮টি ফসল
  try {
    const crops = await API.listCrops({ limit: 12 });
    // সক্রিয় কৃষকদের তালিকা (বিজ্ঞাপন থেকে)
    const fm = {};
    crops.forEach(c => { const k = c.farmer_id || c.farmer_name || 'কৃষক'; (fm[k] = fm[k] || { id: c.farmer_id, n: c.farmer_name || 'কৃষক', d: c.district, a: c.farmer_avatar, v: c.farmer_verified, c: 0 }).c++; });
    $('#farmerList').innerHTML = Object.values(fm).slice(0, 12).map(f => `<a class="fcard" href="./farmer-profile.html?id=${encodeURIComponent(f.id || '')}" title="${esc(f.n)} — প্রোফাইল দেখুন">
      <div class="fphoto">${f.a ? `<img src="${esc(f.a)}" alt="${esc(f.n)}" loading="lazy">` : `<span class="av">${esc(f.n[0])}</span>`}</div>
      <div class="fbody"><b>${esc(f.n)}</b><div class="meta" style="justify-content:center"><img class="pin" src="./images/pin.png" alt=""> ${esc(f.d)}</div>
      <div style="margin-top:8px">${f.v ? '<span class="chip chip-green">🛡️ যাচাইকৃত</span> ' : ''}<span class="chip chip-gray">${bn(f.c)}টি বিজ্ঞাপন</span></div><span class="fview">প্রোফাইল দেখুন →</span></div></a>`).join('');
    $('#latest').innerHTML = crops.length ? crops.map(cropCard).join('')
      : '<div class="empty" style="grid-column:1/-1">এখনো কোনো ফসল যোগ হয়নি। প্রথম বিজ্ঞাপনটি আপনিই দিন!</div>';
  } catch (e) { $('#latest').innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(e.message)}</div>`; }

  // বাজারদর
  try {
    const prices = await API.listPrices();
    $('#priceBody').innerHTML = prices.length ? prices.map(p => `
      <tr><td><b>${esc(p.crop_name)}</b></td><td>${esc(p.district)}</td>
      <td class="num"><b>${taka(p.price)}</b> / ${UNITS[p.unit] || p.unit}</td><td>${fmtDate(p.updated_at)}</td></tr>`).join('')
      : '<tr><td colspan="4">এখনো বাজারদর যোগ করা হয়নি</td></tr>';
  } catch (e) { $('#priceBody').innerHTML = `<tr><td colspan="4">${esc(e.message)}</td></tr>`; }
})();
