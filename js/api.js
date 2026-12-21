// ===== api.js — ডাটাবেসের সাথে সব যোগাযোগ এই ফাইলে =====
const cfg = window.APP_CONFIG || {};
const DEMO = !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY;
const sb = DEMO ? null : supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

// ---- ডেমো ডাটা (Supabase সংযোগ না থাকলে এগুলো দেখাবে) ----
const DEMO_CROPS = [
  { id:'d1', name:'আলু (দেশি)', category:'veg', quantity:1800, unit:'kg', price:32, district:'কুমিল্লা', upazila:'বরুড়া', farmer_id:'f-abdul-karim', farmer_name:'আব্দুল করিম', farmer_avatar:'./images/farmers/abdul-karim.jpg', farmer_verified:true, description:'নিজের জমির তাজা আলু, রাসায়নিক সার কম।', image_url:'./images/products/potato.jpg', created_at:new Date(Date.now()-0*864e5).toISOString() },
  { id:'d2', name:'টমেটো', category:'veg', quantity:640, unit:'kg', price:45, district:'কুমিল্লা', upazila:'সদর', farmer_id:'f-rahima-begum', farmer_name:'রহিমা বেগম', farmer_avatar:'./images/farmers/rahima-begum.jpg', farmer_verified:true, description:'আজ সকালে তোলা লাল টমেটো।', image_url:'./images/products/tomato.jpg', created_at:new Date(Date.now()-0*864e5).toISOString() },
  { id:'d3', name:'ফুলকপি', category:'veg', quantity:420, unit:'kg', price:38, district:'যশোর', upazila:'সদর', farmer_id:'f-shafiqul-islam', farmer_name:'শফিকুল ইসলাম', farmer_avatar:'./images/farmers/shafiqul-islam.jpg', farmer_verified:true, description:'কচি ও সতেজ ফুলকপি, বাছাই করা।', image_url:'./images/products/cauliflower.jpg', created_at:new Date(Date.now()-1*864e5).toISOString() },
  { id:'d4', name:'তাজা মাছ (বরফে)', category:'fish', quantity:420, unit:'kg', price:280, district:'ময়মনসিংহ', upazila:'ত্রিশাল', farmer_id:'f-nurul-haque', farmer_name:'নুরুল হক', farmer_avatar:'./images/farmers/nurul-haque.jpg', farmer_verified:false, description:'বরফে সংরক্ষিত তাজা মাছ।', image_url:'./images/products/fish.jpg', created_at:new Date(Date.now()-0*864e5).toISOString() },
  { id:'d5', name:'গরুর মাংস', category:'meat', quantity:120, unit:'kg', price:780, district:'বগুড়া', upazila:'সদর', farmer_id:'f-anwar-hossain', farmer_name:'আনোয়ার হোসেন', farmer_avatar:'./images/farmers/anwar-hossain.jpg', farmer_verified:true, description:'খামারের তাজা গরুর মাংস।', image_url:'./images/products/beef.jpg', created_at:new Date(Date.now()-0*864e5).toISOString() },
  { id:'d6', name:'ব্রয়লার মুরগি', category:'meat', quantity:200, unit:'kg', price:190, district:'গাজীপুর', upazila:'কালিয়াকৈর', farmer_id:'f-motaleb-hossain', farmer_name:'মোতালেব হোসেন', farmer_avatar:'./images/farmers/motaleb-hossain.jpg', farmer_verified:true, description:'খামারের স্বাস্থ্যসম্মত ব্রয়লার মুরগি।', image_url:'./images/products/chicken.jpg', created_at:new Date(Date.now()-2*864e5).toISOString() },
  { id:'d7', name:'হিমসাগর আম', category:'fruit', quantity:1200, unit:'kg', price:110, district:'রাজশাহী', upazila:'বাগমারা', farmer_id:'f-shafiqul-islam', farmer_name:'শফিকুল ইসলাম', farmer_avatar:'./images/farmers/shafiqul-islam.jpg', farmer_verified:true, description:'গাছপাকা হিমসাগর, ফরমালিন মুক্ত।', image_url:'', created_at:new Date(Date.now()-1*864e5).toISOString() },
  { id:'d8', name:'মিনিকেট চাল', category:'rice', quantity:90, unit:'mon', price:2650, district:'বগুড়া', upazila:'সদর', farmer_id:'f-jahangir-alam', farmer_name:'জাহাঙ্গীর আলম', farmer_avatar:'./images/farmers/jahangir-alam.jpg', farmer_verified:true, description:'নতুন মৌসুমের পরিষ্কার চাল।', image_url:'', created_at:new Date(Date.now()-5*864e5).toISOString() },
  { id:'d9', name:'দেশি মুরগির ডিম', category:'dairy', quantity:150, unit:'dozen', price:420, district:'কুমিল্লা', upazila:'সদর', farmer_id:'f-salma-akter', farmer_name:'সালমা আক্তার', farmer_avatar:'./images/farmers/salma-akter.jpg', farmer_verified:true, description:'খামারের দেশি ডিম।', image_url:'./images/products/eggs.jpg', created_at:new Date(Date.now()-0*864e5).toISOString() },
  { id:'d10', name:'কাঁচা মরিচ', category:'spice', quantity:220, unit:'kg', price:90, district:'ঝিনাইদহ', upazila:'সদর', farmer_id:'f-farida-khatun', farmer_name:'ফরিদা খাতুন', farmer_avatar:'./images/farmers/farida-khatun.jpg', farmer_verified:false, description:'ঝাল বেশি, বাছাই করা মরিচ।', image_url:'./images/products/chilli.jpg', created_at:new Date(Date.now()-3*864e5).toISOString() },
];
const DEMO_FARMERS = [
  { id:'f-abdul-karim', full_name:'আব্দুল করিম', district:'কুমিল্লা', upazila:'বরুড়া', bio:'২০ বছরের অভিজ্ঞ সবজি চাষি। আলু, বেগুন ও মৌসুমি সবজি চাষ করি। রাসায়নিক সার কম ব্যবহার করি এবং সরাসরি ক্রেতার কাছে বিক্রি করতে পছন্দ করি।', avatar_url:'./images/farmers/abdul-karim.jpg', is_verified:true, phone:null, created_at:'2023-02-10' },
  { id:'f-rahima-begum', full_name:'রহিমা বেগম', district:'কুমিল্লা', upazila:'সদর', bio:'বাড়ির পাশের জমিতে টমেটো, লাউ ও শাকসবজি চাষ করি। প্রতিদিন সকালে তাজা সবজি তুলে বিক্রির জন্য প্রস্তুত করি।', avatar_url:'./images/farmers/rahima-begum.jpg', is_verified:true, phone:null, created_at:'2023-06-21' },
  { id:'f-shafiqul-islam', full_name:'শফিকুল ইসলাম', district:'রাজশাহী', upazila:'বাগমারা', bio:'আমবাগান ও সবজির খামারের মালিক। হিমসাগর, ল্যাংড়া আম এবং শীতকালীন সবজি সরবরাহ করি। ফরমালিনমুক্ত ফলের নিশ্চয়তা দিই।', avatar_url:'./images/farmers/shafiqul-islam.jpg', is_verified:true, phone:null, created_at:'2022-11-05' },
  { id:'f-nurul-haque', full_name:'নুরুল হক', district:'ময়মনসিংহ', upazila:'ত্রিশাল', bio:'পুকুরে মাছ চাষ করি। রুই, কাতলা ও তেলাপিয়া চাহিদা অনুযায়ী তাজা সরবরাহ করা হয়।', avatar_url:'./images/farmers/nurul-haque.jpg', is_verified:false, phone:null, created_at:'2024-01-14' },
  { id:'f-anwar-hossain', full_name:'আনোয়ার হোসেন', district:'বগুড়া', upazila:'সদর', bio:'গরু ও ছাগলের খামার আছে। স্বাস্থ্যসম্মতভাবে পালিত পশুর তাজা মাংস সরবরাহ করি।', avatar_url:'./images/farmers/anwar-hossain.jpg', is_verified:true, phone:null, created_at:'2023-09-02' },
  { id:'f-motaleb-hossain', full_name:'মোতালেব হোসেন', district:'গাজীপুর', upazila:'কালিয়াকৈর', bio:'ব্রয়লার ও দেশি মুরগির খামার। খামার থেকে সরাসরি তাজা মুরগি সরবরাহ করি, বড় অর্ডারে বিশেষ দাম।', avatar_url:'./images/farmers/motaleb-hossain.jpg', is_verified:true, phone:null, created_at:'2024-03-18' },
  { id:'f-jahangir-alam', full_name:'জাহাঙ্গীর আলম', district:'বগুড়া', upazila:'সদর', bio:'তিন প্রজন্মের ধান চাষি। মিনিকেট ও স্বর্ণা চাল নিজেই প্রক্রিয়াজাত করে বিক্রি করি।', avatar_url:'./images/farmers/jahangir-alam.jpg', is_verified:true, phone:null, created_at:'2022-08-30' },
  { id:'f-salma-akter', full_name:'সালমা আক্তার', district:'কুমিল্লা', upazila:'সদর', bio:'দেশি মুরগি ও হাঁসের ডিম এবং খাঁটি দুধ সরবরাহ করি। খামারের সব কাজ নিজে দেখাশোনা করি।', avatar_url:'./images/farmers/salma-akter.jpg', is_verified:true, phone:null, created_at:'2023-04-07' },
  { id:'f-farida-khatun', full_name:'ফরিদা খাতুন', district:'ঝিনাইদহ', upazila:'সদর', bio:'কাঁচা মরিচ, হলুদ ও আদা সহ মসলার চাষ করি। বাছাই করা মানসম্মত মসলা সরবরাহ করা আমার বৈশিষ্ট্য।', avatar_url:'./images/farmers/farida-khatun.jpg', is_verified:true, phone:null, created_at:'2023-12-01' },
];
const DEMO_PRICES = [
  { crop_name:'আলু', district:'ঢাকা', price:34, unit:'kg', updated_at:new Date().toISOString() },
  { crop_name:'টমেটো', district:'ঢাকা', price:52, unit:'kg', updated_at:new Date().toISOString() },
  { crop_name:'বেগুন', district:'ঢাকা', price:44, unit:'kg', updated_at:new Date().toISOString() },
  { crop_name:'মিনিকেট চাল', district:'ঢাকা', price:2800, unit:'mon', updated_at:new Date().toISOString() },
  { crop_name:'কাঁচা মরিচ', district:'ঢাকা', price:95, unit:'kg', updated_at:new Date().toISOString() },
  { crop_name:'রুই মাছ', district:'ঢাকা', price:290, unit:'kg', updated_at:new Date().toISOString() },
];
const demoErr = () => { throw new Error('ডেমো মোড: আগে js/config.js এ Supabase সংযোগ দিন'); };
const must = r => { if (r.error) throw new Error(r.error.message); return r.data; };

const API = {
  // ---------- অথ ----------
  async getUser() {
    if (DEMO) return null;
    const { data } = await sb.auth.getSession();
    return data.session ? data.session.user : null;
  },
  async getProfile(uid) {
    if (DEMO) return null;
    const { data } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
    return data;
  },
  async signUp({ email, password, full_name, phone, role, district }) {
    if (DEMO) demoErr();
    const r = await sb.auth.signUp({ email, password, options: { data: { full_name, phone, role, district } } });
    return must(r);
  },
  async signIn(email, password) {
    if (DEMO) demoErr();
    return must(await sb.auth.signInWithPassword({ email, password }));
  },
  async signOut() { if (!DEMO) await sb.auth.signOut(); },

  // ---------- ফসল ----------
  async listCrops(f = {}) {
    if (DEMO) {
      let l = DEMO_CROPS.filter(c =>
        (!f.q || (c.name + c.farmer_name).includes(f.q)) &&
        (!f.category || c.category === f.category) &&
        (!f.district || c.district === f.district) &&
        (!f.minPrice || c.price >= f.minPrice) && (!f.maxPrice || c.price <= f.maxPrice) &&
        (!f.minQty || c.quantity >= f.minQty));
      if (f.sort === 'low') l.sort((a, b) => a.price - b.price);
      if (f.sort === 'high') l.sort((a, b) => b.price - a.price);
      return l.slice(0, f.limit || 100);
    }
    let q = sb.from('crops').select('*').eq('status', 'active');
    if (f.q) q = q.ilike('name', `%${f.q.replace(/[%,]/g, '')}%`);
    if (f.category) q = q.eq('category', f.category);
    if (f.district) q = q.eq('district', f.district);
    if (f.minPrice) q = q.gte('price', f.minPrice);
    if (f.maxPrice) q = q.lte('price', f.maxPrice);
    if (f.minQty) q = q.gte('quantity', f.minQty);
    if (f.sort === 'low') q = q.order('price', { ascending: true });
    else if (f.sort === 'high') q = q.order('price', { ascending: false });
    else q = q.order('created_at', { ascending: false });
    return must(await q.limit(f.limit || 100));
  },
  async getCrop(id) {
    if (DEMO) return DEMO_CROPS.find(c => c.id === id) || null;
    const { data } = await sb.from('crops').select('*').eq('id', id).maybeSingle();
    return data;
  },
  async getFarmer(id) {
    if (DEMO) return DEMO_FARMERS.find(f => f.id === id) || null;
    const { data } = await sb.from('profiles').select('id,full_name,phone,district,upazila,bio,avatar_url,is_verified,created_at,bkash_number,nagad_number,role').eq('id', id).maybeSingle();
    return data;
  },
  async cropsByFarmer(id) {
    if (DEMO) return DEMO_CROPS.filter(c => c.farmer_id === id);
    return must(await sb.from('crops').select('*').eq('farmer_id', id).eq('status', 'active').order('created_at', { ascending: false }));
  },
  async myCrops(uid) { if (DEMO) return []; return must(await sb.from('crops').select('*').eq('farmer_id', uid).order('created_at', { ascending: false })); },
  async createCrop(row) { if (DEMO) demoErr(); return must(await sb.from('crops').insert(row).select().single()); },
  async updateCrop(id, patch) { if (DEMO) demoErr(); return must(await sb.from('crops').update(patch).eq('id', id)); },
  async deleteCrop(id) { if (DEMO) demoErr(); return must(await sb.from('crops').delete().eq('id', id)); },

  async uploadImage(uid, blob) {
    if (DEMO) demoErr();
    const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const r = await sb.storage.from('crop-images').upload(path, blob, { contentType: 'image/jpeg' });
    if (r.error) throw new Error(r.error.message);
    return sb.storage.from('crop-images').getPublicUrl(path).data.publicUrl;
  },

  // ---------- অর্ডার ----------
  async createOrder(row) { if (DEMO) demoErr(); return must(await sb.from('orders').insert(row).select().single()); },
  async buyerOrders(uid) { if (DEMO) return []; return must(await sb.from('orders').select('*').eq('buyer_id', uid).order('created_at', { ascending: false })); },
  async farmerOrders(uid) { if (DEMO) return []; return must(await sb.from('orders').select('*').eq('farmer_id', uid).order('created_at', { ascending: false })); },
  async setOrderStatus(id, status) { return API.updateOrder(id, { status }); },
  async updateOrder(id, patch) { if (DEMO) demoErr(); return must(await sb.from('orders').update(patch).eq('id', id)); },
  async profilesByIds(ids) {
    if (DEMO || !ids.length) return {};
    const rows = must(await sb.from('profiles').select('id,full_name,phone,district,bkash_number,nagad_number').in('id', ids));
    return Object.fromEntries(rows.map(r => [r.id, r]));
  },

  // ---------- বাজারদর ----------
  async listPrices() {
    if (DEMO) return DEMO_PRICES;
    return must(await sb.from('market_prices').select('*').order('crop_name'));
  },
  async savePrice(row) { if (DEMO) demoErr(); return must(await sb.from('market_prices').upsert({ ...row, updated_at: new Date().toISOString() })); },
  async deletePrice(id) { if (DEMO) demoErr(); return must(await sb.from('market_prices').delete().eq('id', id)); },

  // ---------- অ্যাডমিন ----------
  async allProfiles() { if (DEMO) return []; return must(await sb.from('profiles').select('*').order('created_at', { ascending: false })); },
  async updateProfile(id, patch) { if (DEMO) demoErr(); return must(await sb.from('profiles').update(patch).eq('id', id)); },
  async allCrops() { if (DEMO) return []; return must(await sb.from('crops').select('*').order('created_at', { ascending: false })); },
  async allOrders() { if (DEMO) return []; return must(await sb.from('orders').select('*').order('created_at', { ascending: false })); },
};
