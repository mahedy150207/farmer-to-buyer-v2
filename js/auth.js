// ===== auth.js — লগইন ও নিবন্ধন =====
(async function () {
  const { profile } = await initPage('');
  const params = new URLSearchParams(location.search);
  const next = params.get('next');

  // আগে থেকেই লগইন থাকলে ড্যাশবোর্ডে পাঠানো
  if (profile) { location.href = next || dashLink(profile); return; }

  $('#regDist').innerHTML = districtOptions('', 'জেলা বেছে নিন');
  let role = params.get('role') === 'buyer' ? 'buyer' : 'farmer';

  const showReg = reg => {
    $('#loginForm').hidden = reg; $('#regForm').hidden = !reg;
    $('#tabLogin').classList.toggle('on', !reg); $('#tabReg').classList.toggle('on', reg);
  };
  $('#tabLogin').onclick = () => showReg(false);
  $('#tabReg').onclick = () => showReg(true);
  if (params.get('role')) showReg(true);

  const syncRole = () => $$('#roleSeg button').forEach(b => b.classList.toggle('on', b.dataset.role === role));
  $$('#roleSeg button').forEach(b => b.onclick = () => { role = b.dataset.role; syncRole(); });
  syncRole();

  // লগইন
  $('#loginForm').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      const { user } = await API.signIn(f.email.value.trim(), f.password.value);
      const p = await API.getProfile(user.id);
      location.href = next || dashLink(p);
    } catch (err) {
      toast(err.message.includes('Invalid') ? 'ইমেইল বা পাসওয়ার্ড ভুল' : err.message, true); btn.disabled = false;
    }
  };

  // নিবন্ধন
  $('#regForm').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      const res = await API.signUp({
        email: f.email.value.trim(), password: f.password.value, role,
        full_name: f.full_name.value.trim(), phone: f.phone.value.trim(), district: f.district.value,
      });
      if (res.session) { toast('✅ অ্যাকাউন্ট তৈরি হয়েছে'); setTimeout(() => location.href = next || (role === 'farmer' ? './farmer.html' : './buyer.html'), 900); }
      else { toast('✅ ইমেইলে একটি কনফার্মেশন লিংক গেছে — লিংকে ক্লিক করে তারপর লগইন করুন'); btn.disabled = false; }
    } catch (err) { toast(err.message, true); btn.disabled = false; }
  };
})();
