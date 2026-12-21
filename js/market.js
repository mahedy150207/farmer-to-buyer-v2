// ===== market.js — ফসল বাজার (ক্যাটাগরি পিল, ফিল্টার, সাজানো) =====
(async function () {
  await initPage('market');
  const form = $('#filterForm'), params = new URLSearchParams(location.search);
  let cat = params.get('category') || '';
  $('#fDist').innerHTML = districtOptions(params.get('district') || '', 'সব জেলা');
  if (params.get('q')) form.q.value = params.get('q');

  const drawPills = () => {
    $('#pills').innerHTML = [{ id: '', bn: 'সব', img: './images/logo.png' }, ...CATEGORIES]
      .map(c => `<button class="${cat === c.id ? 'on' : ''}" data-c="${c.id}"><img src="${c.img}" alt="">${c.bn}</button>`).join('');
  };
  $('#pills').onclick = e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; drawPills(); run(); };

  async function run() {
    const f = {
      q: form.q.value.trim(), category: cat, district: form.district.value, sort: $('#sortSel').value,
      maxPrice: +form.maxPrice.value || 0, minQty: +form.minQty.value || 0,
    };
    $('#results').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    try {
      const list = await API.listCrops(f);
      $('#count').textContent = `(${bn(list.length)})`;
      $('#results').innerHTML = list.length ? list.map(cropCard).join('')
        : '<div class="empty" style="grid-column:1/-1">😕 কোনো ফসল পাওয়া যায়নি। ফিল্টার বদলে দেখুন।</div>';
    } catch (e) { $('#results').innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(e.message)}</div>`; }
  }
  form.onsubmit = e => { e.preventDefault(); run(); };
  $('#sortSel').onchange = run;
  drawPills(); run();
})();
