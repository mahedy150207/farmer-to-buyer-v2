// ===== farmer-profile.js — কৃষকের পূর্ণ প্রোফাইল (ছবিতে ক্লিক করলে এই পেজ খোলে) =====
(async function () {
  const { user } = await initPage('');
  const id = new URLSearchParams(location.search).get('id');
  const page = $('#page');
  const notFound = () => page.innerHTML = '<div class="empty">কৃষকের তথ্য পাওয়া যায়নি। <a href="./index.html#farmers" style="color:var(--green);font-weight:600">ফিরে যান</a></div>';
  if (!id) return notFound();

  const crops = await API.cropsByFarmer(id).catch(() => []);
  let f = await API.getFarmer(id).catch(() => null);
  // লগইন ছাড়া প্রোফাইল টেবিল পড়া যায় না — তখন বিজ্ঞাপন থেকে মূল তথ্য নেওয়া হয়
  if (!f && crops.length) {
    const c = crops[0];
    f = { id, full_name: c.farmer_name, district: c.district, upazila: c.upazila, avatar_url: c.farmer_avatar, is_verified: c.farmer_verified, created_at: crops[crops.length - 1].created_at };
  }
  if (!f) return notFound();

  const since = f.created_at ? new Date(f.created_at).toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' }) : '';
  const cats = [...new Set(crops.map(c => c.category))].map(catOf);
  const totalStock = crops.length;
  const phone = f.phone ? String(f.phone) : '';
  const wa = phone.replace(/\D/g, '').replace(/^88/, '');
  const next = encodeURIComponent('./farmer-profile.html?id=' + id);

  page.innerHTML = `
  <nav class="hint" style="margin-bottom:14px"><a href="./index.html" style="color:var(--green)">হোম</a> › <a href="./index.html#farmers" style="color:var(--green)">সক্রিয় কৃষক</a> › ${esc(f.full_name)}</nav>
  <section class="fp-head">
    <div class="fp-photo">${f.avatar_url ? `<img src="${esc(f.avatar_url)}" alt="${esc(f.full_name)}">` : `<span class="av" style="width:100%;height:100%;border-radius:0;font-size:72px">${esc((f.full_name || 'ক')[0])}</span>`}</div>
    <div class="fp-info">
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <h1 style="font-size:clamp(26px,4vw,38px)">${esc(f.full_name)}</h1>
        ${f.is_verified ? '<span class="chip chip-green">🛡️ যাচাইকৃত কৃষক</span>' : '<span class="chip chip-gray">যাচাই চলছে</span>'}
      </div>
      <p class="meta" style="margin:8px 0;font-size:16px"><img class="pin" src="./images/pin.png" alt=""> ${esc(f.district || '')}${f.upazila ? ' - ' + esc(f.upazila) : ''}${since ? ` &nbsp;·&nbsp; 🗓️ ${since} থেকে সদস্য` : ''}</p>
      <p class="fp-bio">${esc(f.bio || 'এই কৃষক এখনো নিজের সম্পর্কে কিছু লেখেননি।')}</p>
      <div class="fp-stats">
        <div><b class="num">${bn(totalStock)}</b><span>চালু বিজ্ঞাপন</span></div>
        <div><b class="num">${bn(cats.length)}</b><span>ক্যাটাগরি</span></div>
        <div><b>${f.is_verified ? '✔' : '…'}</b><span>${f.is_verified ? 'যাচাই সম্পন্ন' : 'যাচাই বাকি'}</span></div>
      </div>
      ${cats.length ? `<div class="fp-cats">${cats.map(c => `<a href="./market.html?category=${c.id}"><img src="${c.img}" alt="">${c.bn}</a>`).join('')}</div>` : ''}
    </div>
    <aside class="fp-contact box">
      <h3 style="margin-bottom:10px">📞 যোগাযোগ</h3>
      ${phone ? `<a class="btn btn-primary btn-block" href="tel:${esc(phone)}">কল করুন · ${esc(phone)}</a>
        <a class="btn btn-ghost btn-block" style="margin-top:8px" target="_blank" rel="noopener" href="https://wa.me/88${esc(wa)}">💬 WhatsApp</a>`
      : user ? '<p class="hint">এই কৃষক এখনো ফোন নম্বর দেননি।</p>'
      : `<p class="hint" style="margin-bottom:10px">🔒 ফোন নম্বর দেখতে লগইন করুন।</p><a class="btn btn-primary btn-block" href="./login.html?next=${next}">লগইন করুন</a>`}
      ${f.bkash_number || f.nagad_number ? `<div style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap">${f.bkash_number ? '<span class="chip chip-bkash">🟣 বিকাশ গ্রহণ করেন</span>' : ''}${f.nagad_number ? '<span class="chip chip-nagad">🟠 নগদ গ্রহণ করেন</span>' : ''}</div>` : ''}
      <p class="hint" style="margin-top:12px">সরাসরি কথা বলে দাম ঠিক করুন — কোনো মধ্যস্বত্বভোগী নেই।</p>
    </aside>
  </section>

  <section style="margin-top:36px">
    <div class="section-head"><div><h2 class="section-title" style="font-size:26px">${esc(f.full_name)} এর ফসল</h2><p class="section-sub">বর্তমানে বিক্রির জন্য আছে</p></div></div>
    <div class="grid four" id="fcrops">${crops.length ? crops.map(cropCard).join('') : '<div class="empty" style="grid-column:1/-1">এই মুহূর্তে কোনো বিজ্ঞাপন নেই।</div>'}</div>
  </section>`;
  document.title = `${f.full_name} — কৃষকের প্রোফাইল`;
})();
