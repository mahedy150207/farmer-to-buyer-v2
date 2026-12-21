// ===== buyer.js — ক্রেতার অর্ডার ট্র্যাকিং ও বিকাশ/নগদ পেমেন্ট =====
(async function () {
  const ctx = await requireRole(['buyer']);
  if (!ctx) return;

  const STEPS = ['অনুরোধ পাঠানো', 'কৃষক নিশ্চিত', 'পরিবহনে', 'ডেলিভারি'];
  const STAGE = { pending: 0, accepted: 1, shipped: 2, delivered: 3 };
  let orders = [], farmers = {};

  async function load() {
    orders = await API.buyerOrders(ctx.profile.id);
    farmers = await API.profilesByIds([...new Set(orders.map(o => o.farmer_id).filter(Boolean))]);
    $('#orders').innerHTML = orders.length ? orders.map(card).join('')
      : '<div class="empty">এখনো কোনো অর্ডার করেননি। <a href="./market.html" style="color:var(--green);font-weight:600">বাজারে যান →</a></div>';
  }

  function card(o) {
    const [label, cls] = ORDER_STATUS[o.status];
    const dead = o.status === 'rejected' || o.status === 'cancelled';
    const stage = STAGE[o.status] ?? -1, f = farmers[o.farmer_id], pm = PAY[o.payment_method], ps = PAY_STATUS[o.payment_status];
    const canPay = !dead && o.payment_method !== 'cod' && o.payment_status === 'unpaid' && o.status !== 'pending';
    return `<div class="box">
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div><b style="font-size:19px">${esc(o.crop_name)}</b>
          <div class="meta num">${bn(o.quantity)} ${UNITS[o.unit] || ''} × ${taka(o.unit_price)} = <b>${taka(o.total)}</b></div>
          <div class="meta">${f ? `👨‍🌾 ${esc(f.full_name)} · <a href="tel:${esc(f.phone || '')}" style="color:var(--green);font-weight:600">📞 ${esc(f.phone || '')}</a>` : ''} · ${fmtDate(o.created_at)}</div>
          <div class="meta" style="margin-top:6px">${pm.icon} ${pm.bn} · <span class="chip ${ps[1]}">${o.payment_method === 'cod' ? 'ডেলিভারির সময় দিন' : ps[0]}</span></div></div>
        <div><span class="chip ${cls}">${label}</span></div>
      </div>
      ${dead ? '' : `<div class="tracker">${STEPS.map((s, i) => `<div class="t-step ${i <= stage ? 'done' : ''}"><i>${i <= stage ? '✓' : i + 1}</i>${s}</div>`).join('')}</div>`}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        ${canPay ? `<button class="btn btn-primary btn-sm" data-pay="${o.id}">${pm.icon} ${pm.bn}-এ পেমেন্ট করুন</button>` : ''}
        ${o.status === 'pending' ? `<button class="btn btn-danger btn-sm" data-cancel="${o.id}">অর্ডার বাতিল করুন</button>` : ''}
      </div></div>`;
  }

  // ---- পেমেন্ট মোডাল: কৃষকের নম্বরে Send Money → TrxID জমা ----
  function payModal(o) {
    const f = farmers[o.farmer_id] || {}, key = o.payment_method;
    const num = key === 'bkash' ? f.bkash_number : f.nagad_number, pm = PAY[key];
    const m = document.createElement('div'); m.className = 'modal'; document.body.appendChild(m);
    const close = () => m.remove();
    m.innerHTML = `<div class="modal-bg" data-x></div><div class="modal-box">
      <div class="modal-head"><div style="flex:1"><b style="font-size:19px">${pm.icon} ${pm.bn}-এ পেমেন্ট</b><div class="meta">${esc(o.crop_name)} · মোট ${taka(o.total)}</div></div><button class="xbtn" data-x>✕</button></div>
      <div class="modal-body">
        ${num ? `<div class="paybox ${key}">
          <div class="hint">কৃষকের ${pm.bn} নম্বর (${esc(f.full_name || '')})</div>
          <div class="numline num"><span>${esc(num)}</span><button class="btn btn-ghost btn-sm" data-copy="${esc(num)}">কপি</button></div>
          <ol><li>${pm.bn} অ্যাপে <b>Send Money</b> চাপুন</li><li>উপরের নম্বরে <b class="num">${taka(o.total)}</b> পাঠান</li><li>মেসেজে আসা <b>TrxID</b> নিচে লিখে জমা দিন</li></ol></div>
        <form id="trxForm">
          <div class="fg"><label>আপনি যে নম্বর থেকে পাঠিয়েছেন</label><input class="input" name="sender" inputmode="numeric" pattern="01[3-9][0-9]{8}" required placeholder="01XXXXXXXXX"></div>
          <div class="fg"><label>Transaction ID (TrxID)</label><input class="input" name="trx" required minlength="6" maxlength="20" placeholder="যেমন: 8N7A6D5EX2" style="text-transform:uppercase"></div>
          <button class="btn btn-primary btn-block" type="submit">পেমেন্ট জমা দিন</button>
          <p class="hint" style="margin-top:8px">কৃষক TrxID মিলিয়ে নিশ্চিত করলে পেমেন্ট "সম্পন্ন" হবে।</p>
        </form>` : `<div class="empty">কৃষক এখনো ${pm.bn} নম্বর যুক্ত করেননি। কৃষককে ফোন করে জানান বা ক্যাশ অন ডেলিভারিতে দিন।</div>`}
      </div></div>`;
    m.addEventListener('click', e => {
      if (e.target.closest('[data-x]')) return close();
      const c = e.target.closest('[data-copy]'); if (c) { navigator.clipboard?.writeText(c.dataset.copy); toast('নম্বর কপি হয়েছে'); }
    });
    const tf = $('#trxForm', m);
    if (tf) tf.onsubmit = async e => {
      e.preventDefault();
      try {
        await API.updateOrder(o.id, { payment_status: 'submitted', payment_trx: tf.trx.value.trim().toUpperCase(), payment_sender: tf.sender.value.trim() });
        toast('✅ জমা হয়েছে — কৃষকের নিশ্চিতকরণের অপেক্ষা'); close(); load();
      } catch (err) { toast(err.message, true); }
    };
  }

  $('#orders').onclick = async e => {
    const p = e.target.closest('[data-pay]'); if (p) return payModal(orders.find(x => x.id === p.dataset.pay));
    const b = e.target.closest('[data-cancel]'); if (!b || !confirm('অর্ডারটি বাতিল করবেন?')) return;
    try { await API.setOrderStatus(b.dataset.cancel, 'cancelled'); toast('অর্ডার বাতিল হয়েছে'); load(); } catch (err) { toast(err.message, true); }
  };
  load().catch(err => toast(err.message, true));
})();
