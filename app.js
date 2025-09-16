
// Simple PWA CRM app (vanilla JS) — stores data in localStorage
const STORAGE_KEY = 'detailing_pwa_orders_v1';
const SERVICES = [
  {key:'wash', title:'Мойка кузова', price:1000},
  {key:'polish', title:'Полировка кузова', price:5000},
  {key:'clean', title:'Химчистка салона', price:7000},
  {key:'head', title:'Полировка фар', price:1500},
  {key:'cer', title:'Покрытие керамикой', price:20000},
  {key:'engine', title:'Чистка двигателя', price:3000},
  {key:'scratch', title:'Удаление царапин', price:4000},
  {key:'ppf', title:'Защита пленкой', price:15000},
];

let orders = loadOrders();
let selectedId = null;

// DOM refs
const ordersList = document.getElementById('ordersList');
const countEl = document.getElementById('count');
const searchEl = document.getElementById('search');
const newBtn = document.getElementById('newBtn');
const exportBtn = document.getElementById('exportBtn');
const saveBtn = document.getElementById('saveBtn');
const deleteBtn = document.getElementById('deleteBtn');
const reportsBtn = document.getElementById('reportsBtn');
const reportsCard = document.getElementById('reportsCard');
const reportsEl = document.getElementById('reports');

const fio = document.getElementById('fio');
const phone = document.getElementById('phone');
const car = document.getElementById('car');
const year = document.getElementById('year');
const servicesEl = document.getElementById('services');
const status = document.getElementById('status');
const notes = document.getElementById('notes');
const photoBefore = document.getElementById('photoBefore');
const photoAfter = document.getElementById('photoAfter');
const preview = document.getElementById('preview');
const formTitle = document.getElementById('formTitle');

function loadOrders(){ try{ const raw = localStorage.getItem(STORAGE_KEY); return raw? JSON.parse(raw): []; }catch(e){return []} }
function saveOrders(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(orders)); renderOrders(); updateCount(); }
function updateCount(){ countEl.textContent = orders.length; }

function renderServices(){ SERVICES.forEach(s=>{ const b = document.createElement('button'); b.className='chip'; b.textContent = s.title + ' — ' + s.price + '₽'; b.dataset.key = s.key; b.onclick = ()=> { b.classList.toggle('selected'); }; servicesEl.appendChild(b); }) }
renderServices();

function renderOrders(q=''){
  ordersList.innerHTML='';
  const filtered = orders.filter(o=>{
    if(!q) return true;
    q = q.toLowerCase();
    return (o.fio||'').toLowerCase().includes(q) || (o.phone||'').toLowerCase().includes(q) || (o.car||'').toLowerCase().includes(q);
  });
  filtered.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));
  filtered.forEach(o=>{
    const el = document.createElement('div'); el.className='order'; if(o.id===selectedId) el.classList.add('active');
    el.innerHTML = '<div><strong>'+ (o.fio||'—') +'</strong><div class="small">'+(o.car||'')+' · '+(o.phone||'')+'</div></div>';
    el.onclick = ()=> selectOrder(o.id);
    ordersList.appendChild(el);
  });
  if(filtered.length===0) ordersList.innerHTML = '<div class="small">Нет заказов</div>';
  updateCount();
}

function selectOrder(id){
  const o = orders.find(x=>x.id===id); if(!o) return;
  selectedId = id;
  fio.value = o.fio||''; phone.value=o.phone||''; car.value=o.car||''; year.value=o.year||''; status.value=o.status||'Новый'; notes.value=o.notes||'';
  // set chips
  document.querySelectorAll('.chip').forEach(c=> c.classList.remove('selected'));
  (o.services||[]).forEach(k=>{ const c = document.querySelector('.chip[data-key="'+k+'"]'); if(c) c.classList.add('selected'); });
  // photos shown in preview
  renderPreview();
  formTitle.textContent = 'Редактирование заказа — '+o.id;
  deleteBtn.style.display = 'inline-block';
  reportsCard.style.display = 'none';
}

function clearForm(){ selectedId=null; formTitle.textContent='Новый заказ'; fio.value=''; phone.value=''; car.value=''; year.value=''; notes.value=''; status.value='Новый'; document.querySelectorAll('.chip').forEach(c=> c.classList.remove('selected')); preview.innerHTML=''; deleteBtn.style.display='none'; }

function getSelectedServices(){ const arr = []; document.querySelectorAll('.chip.selected').forEach(c=> arr.push(c.dataset.key)); return arr; }

photoBefore.addEventListener('change', async (e)=>{ const files = Array.from(e.target.files); for(const f of files){ const d = await toDataURLResize(f); addPreviewImage(d,'before'); } photoBefore.value=''; });
photoAfter.addEventListener('change', async (e)=>{ const files = Array.from(e.target.files); for(const f of files){ const d = await toDataURLResize(f); addPreviewImage(d,'after'); } photoAfter.value=''; });

function addPreviewImage(dataUrl, type){
  const wrapper = document.createElement('div'); wrapper.style.display='inline-block'; wrapper.style.marginRight='8px';
  const img = document.createElement('img'); img.src = dataUrl; img.className='preview-photo';
  const caption = document.createElement('div'); caption.style.fontSize='12px'; caption.style.textAlign='center'; caption.textContent = type==='before'?'До':'После';
  wrapper.appendChild(img); wrapper.appendChild(caption);
  preview.appendChild(wrapper);
}

async function toDataURLResize(file, maxWidth=1200, quality=0.75){
  return new Promise((resolve,reject)=>{
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = ()=>{
      const scale = Math.min(1, maxWidth / img.width); const w = Math.round(img.width*scale); const h = Math.round(img.height*scale);
      const canvas = document.createElement('canvas'); canvas.width=w; canvas.height=h; const ctx=canvas.getContext('2d'); ctx.drawImage(img,0,0,w,h);
      const data = canvas.toDataURL('image/jpeg', quality); URL.revokeObjectURL(url); resolve(data);
    }
    img.onerror = reject; img.src = url;
  })
}

function collectPreviewImages(){
  const imgs = preview.querySelectorAll('img'); return Array.from(imgs).map(i=>i.src);
}

function renderPreview(){
  preview.innerHTML='';
  if(selectedId){
    const o = orders.find(x=>x.id===selectedId);
    if(o.photoBefore) o.photoBefore.forEach(src=> addPreviewImage(src,'before'));
    if(o.photoAfter) o.photoAfter.forEach(src=> addPreviewImage(src,'after'));
  }
}

function saveOrder(){
  const fioV = fio.value.trim(); if(!fioV){ alert('Введите ФИО'); fio.focus(); return; }
  const item = {
    id: selectedId || ('ORD'+Date.now()),
    createdAt: new Date().toISOString(),
    fio: fioV,
    phone: phone.value.trim(),
    car: car.value.trim(),
    year: year.value.trim(),
    services: getSelectedServices(),
    notes: notes.value.trim(),
    status: status.value,
    photoBefore: [],
    photoAfter: []
  };
  // collect images from preview by captions
  const wrappers = preview.querySelectorAll('div');
  wrappers.forEach(w=>{
    const cap = w.querySelector('div'); // caption exists, but structure differs; fallback: use images present
  });
  // Instead: maintain stored images by reading stored data in selected order and current preview images
  if(selectedId){
    const existing = orders.find(o=>o.id===selectedId);
    item.photoBefore = existing.photoBefore || [];
    item.photoAfter = existing.photoAfter || [];
  }
  // Append any new images that user added by checking preview images and merging (simple approach)
  // For simplicity, collect current preview images and split roughly: first half before, second half after if selected changed - but to keep robust, when adding images we appended with caption text
  const imgs = preview.querySelectorAll('img');
  // Determine mapping by alt text? We didn't set alt - use surrounding caption text
  const parentDivs = preview.querySelectorAll('div');
  parentDivs.forEach(pd=>{
    const img = pd.querySelector('img'); const cap = pd.querySelector('div');
    if(img && cap){
      const type = cap.textContent.toLowerCase().includes('до') ? 'before' : 'after';
      if(type==='before') item.photoBefore.push(img.src); else item.photoAfter.push(img.src);
    }
  });
  // if no preview images but previous order had images, keep them
  if(selectedId && item.photoBefore.length===0){
    const existing = orders.find(o=>o.id===selectedId);
    item.photoBefore = existing.photoBefore || [];
  }
  if(selectedId && item.photoAfter.length===0){
    const existing = orders.find(o=>o.id===selectedId);
    item.photoAfter = existing.photoAfter || [];
  }
  // merge into orders
  if(selectedId){
    orders = orders.map(o=> o.id===selectedId ? {...o,...item} : o);
  } else {
    orders.unshift(item); selectedId = item.id;
  }
  saveOrders(); renderOrders(); alert('Заказ сохранён (локально)');
  formTitle.textContent = 'Редактирование заказа — '+selectedId; deleteBtn.style.display='inline-block';
}

function onDelete(){
  if(!selectedId) return; if(!confirm('Удалить заказ?')) return; orders = orders.filter(o=>o.id!==selectedId); selectedId=null; clearForm(); saveOrders(); renderOrders();
}

function clearForm(){ selectedId=null; formTitle.textContent='Новый заказ'; fio.value=''; phone.value=''; car.value=''; year.value=''; notes.value=''; status.value='Новый'; document.querySelectorAll('.chip').forEach(c=>c.classList.remove('selected')); preview.innerHTML=''; deleteBtn.style.display='none'; }

searchEl.addEventListener('input', ()=> renderOrders(searchEl.value));
newBtn.addEventListener('click', ()=> clearForm());
saveBtn.addEventListener('click', ()=> saveOrder());
deleteBtn.addEventListener('click', ()=> onDelete());
exportBtn.addEventListener('click', ()=> {
  const blob = new Blob([JSON.stringify(orders, null, 2)], {type:'application/json'});
  const a = document.createElement('a'); a.href=URL.createObjectURL(blob); a.download = 'detailing_export_'+ (new Date().toISOString().slice(0,10)) + '.json'; a.click();
});
reportsBtn.addEventListener('click', ()=> {
  if(reportsCard.style.display === 'none' || reportsCard.style.display === ''){ renderReports(); reportsCard.style.display='block'; reportsBtn.textContent='Скрыть отчёты' } else { reportsCard.style.display='none'; reportsBtn.textContent='Отчёты' }
});

function renderReports(){
  const total = orders.length;
  let revenue = 0; const serviceCount = {};
  orders.forEach(o=>{ (o.services||[]).forEach(k=>{ const s = SERVICES.find(x=>x.key===k); if(s){ revenue+=s.price; serviceCount[s.title] = (serviceCount[s.title]||0)+1 } }) });
  const byStatus = orders.reduce((acc,o)=>{ acc[o.status] = (acc[o.status]||0)+1; return acc }, {});
  reportsEl.innerHTML = '<div>Total orders: '+total+'</div><div>Revenue: '+revenue+' ₽</div><h4>By status</h4>'+ Object.entries(byStatus).map(([k,v])=>'<div>'+k+': '+v+'</div>').join('') + '<h4>Top services</h4>' + Object.entries(serviceCount).sort((a,b)=>b[1]-a[1]).map(([n,c])=>'<div>'+n+': '+c+'</div>').join('');
}

function renderOrders(q){ renderOrdersList(q); } // alias to satisfy previous reference
function renderOrdersList(q){ renderOrders(q); } // preserve naming

// initial render
renderOrdersList(); updateCount();

// Service worker prompt for PWA install handled by browser automatically

