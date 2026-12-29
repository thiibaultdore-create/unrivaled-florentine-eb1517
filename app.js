const API='/api';let category='EX',adminToken=sessionStorage.getItem('qz_admin')||'',editingId=null,showSold=false,cards=[];
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function money(v){return new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(Number(v)||0)}
async function request(path,opts={}){const headers={...(opts.headers||{})};if(adminToken)headers['x-admin-token']=adminToken;const r=await fetch(API+path,{...opts,headers});let data={};try{data=await r.json()}catch{}if(!r.ok)throw new Error(data.error||'Une erreur est survenue.');return data}
async function load(){try{const d=await request('/cards');cards=d.cards||[]}catch(e){cards=[];console.warn(e)}render()}
function render(){const visible=cards.filter(c=>c.category===category&&c.visible&&c.status!=='sold').sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));$('#category-title').textContent=category==='DP'?'Diamant & Perle / Platine':category==='AUTRE'?'Autre':'EX';$('#card-count').textContent=visible.length+' article'+(visible.length>1?'s':'');$('#cards').innerHTML=visible.map(c=>`<article class="card" data-open="${esc(c.id)}"><h3 class="card-title">${esc(c.title)}</h3><div class="media-wrap">${c.front_url?`<img class="card-image" src="${esc(c.front_url)}" alt="${esc(c.title)}" loading="lazy">`:'<div class="card-image"></div>'}<span class="status ${c.status==='reserved'?'reserved':''}">${c.status==='reserved'?'Réservée':'Disponible'}</span></div><p class="price">${money(c.price)}</p></article>`).join('');$('#empty').classList.toggle('hidden',visible.length>0)}
document.querySelectorAll('.category').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.category').forEach(x=>x.classList.toggle('active',x===b));category=b.dataset.category;render()}));
let activeMagnifier=null;

function moveMagnifier(wrap,x,y){
  const img=wrap.querySelector('.card-image');
  if(!img||!img.src)return;

  const rect=wrap.getBoundingClientRect();
  const size=116;
  const scale=3;
  const lensX=Math.max(size/2,Math.min(x-rect.left,rect.width-size/2));
  const lensY=Math.max(size/2,Math.min(y-rect.top,rect.height-size/2));

  let lens=wrap.querySelector('.card-magnifier');
  if(!lens){
    lens=document.createElement('div');
    lens.className='card-magnifier';
    const zoom=document.createElement('img');
    zoom.src=img.src;
    lens.appendChild(zoom);
    wrap.appendChild(lens);
  }

  lens.style.left=(lensX-size/2)+'px';
  lens.style.top=(lensY-size/2)+'px';

  const zoom=lens.querySelector('img');
  const imageRect=img.getBoundingClientRect();
  const offsetX=rect.left+ lensX-imageRect.left;
  const offsetY=rect.top+ lensY-imageRect.top;

  zoom.style.width=(imageRect.width*scale)+'px';
  zoom.style.height=(imageRect.height*scale)+'px';
  zoom.style.left=(-(offsetX*scale)+size/2)+'px';
  zoom.style.top=(-(offsetY*scale)+size/2)+'px';
}

  x=Math.max(0,Math.min(x-rect.left,rect.width));
  y=Math.max(0,Math.min(y-rect.top,rect.height));

  lens.style.left=Math.max(0,Math.min(x-size/2,rect.width-size))+'px';
  lens.style.top=Math.max(0,Math.min(y-size/2,rect.height-size))+'px';

  const zoom=lens.querySelector('img');
  zoom.style.left=(size/2-x*3)+'px';
  zoom.style.top=(size/2-y*3)+'px';
}

$('#cards').addEventListener('pointerdown',e=>{
  const wrap=e.target.closest('.media-wrap');
  if(!wrap||e.target.closest('.status'))return;
  activeMagnifier=wrap;
  moveMagnifier(wrap,e.clientX,e.clientY);
});

$('#cards').addEventListener('pointermove',e=>{
  if(activeMagnifier)moveMagnifier(activeMagnifier,e.clientX,e.clientY);
});

function stopMagnifier(){
  if(activeMagnifier){
    activeMagnifier.querySelector('.card-magnifier')?.remove();
    activeMagnifier=null;
  }
}

document.addEventListener('pointerup',stopMagnifier);
document.addEventListener('pointercancel',stopMagnifier);

$('#cards').addEventListener('click',e=>{
  if(e.target.closest('.card-magnifier'))return;
  const el=e.target.closest('[data-open]');
  if(el)openDetail(el.dataset.open);
});
function openDetail(id){const c=cards.find(x=>x.id===id);if(!c)return;const media=[c.front_url,c.back_url].filter(Boolean).map(u=>`<img src="${esc(u)}" alt="${esc(c.title)}">`).join('')+(c.video_url?`<video src="${esc(c.video_url)}" controls playsinline preload="metadata"></video>`:'');const psa=c.psa_url?`<a class="psa-button" href="${esc(c.psa_url)}" target="_blank" rel="noopener noreferrer">↗ Consulter le scan PSA</a>`:'';$('#detail-content').innerHTML=`<p class="eyebrow">${c.status==='reserved'?'RÉSERVÉE':'DISPONIBLE'}</p><h2 class="detail-title">${esc(c.title)}</h2><p class="detail-price">${money(c.price)}</p><div class="detail-gallery">${media}</div>${psa}<a class="contact-button" href="https://www.instagram.com/quazahrr_/" target="_blank" rel="noopener">Me contacter sur Instagram ↗</a>`;$('#detail').classList.remove('hidden')}
document.querySelectorAll('[data-close]').forEach(x=>x.addEventListener('click',()=>x.closest('.modal').classList.add('hidden')));
function openAdmin(){if(adminToken){loadAdmin();$('#admin').classList.remove('hidden')}else $('#admin-login').classList.remove('hidden')}
$('#login-form').addEventListener('submit',async e=>{e.preventDefault();const token=$('#admin-secret').value;try{const r=await fetch(API+'/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({secret:token})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Code incorrect');adminToken=token;sessionStorage.setItem('qz_admin',token);$('#admin-login').classList.add('hidden');$('#login-error').textContent='';loadAdmin();$('#admin').classList.remove('hidden')}catch(err){$('#login-error').textContent=err.message}});
$('#admin-close').onclick=()=>$('#admin').classList.add('hidden');$('#logout').onclick=()=>{adminToken='';sessionStorage.removeItem('qz_admin');$('#admin').classList.add('hidden')};$('#add-card').onclick=()=>editCard();$('#show-sold').onclick=()=>{showSold=!showSold;$('#show-sold').textContent=showSold?'Voir les disponibles':'Voir les vendues';loadAdmin()};
function loadAdmin(){const list=cards.filter(c=>showSold?c.status==='sold':c.status!=='sold').sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));$('#admin-list').innerHTML=list.map(c=>`<div class="admin-row"><img src="${esc(c.front_url||'')}" alt=""><div class="admin-row-info"><strong>${esc(c.title)}</strong><small>${money(c.price)} · ${c.status==='reserved'?'Réservée':c.status==='sold'?'Vendue':'Disponible'} · ${c.visible?'Visible':'Masquée'}</small></div><button data-edit="${esc(c.id)}">Modifier</button><button data-eye="${esc(c.id)}">${c.visible?'Masquer':'Afficher'}</button></div>`).join('')||'<p class="muted">Aucun article dans cette vue.</p>';$('#admin-list').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editCard(b.dataset.edit));$('#admin-list').querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>toggleVisibility(b.dataset.eye))}
async function toggleVisibility(id){const c=cards.find(x=>x.id===id);try{await request('/cards/'+id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({visible:!c.visible})});await load();loadAdmin()}catch(e){alert(e.message)}}
function editCard(id){editingId=id||null;const c=cards.find(x=>x.id===id)||{};$('#editor-title').textContent=id?'Modifier la carte':'Ajouter une carte';$('#f-category').value=c.category||'EX';$('#f-title').value=c.title||'';$('#f-price').value=c.price??'';$('#f-status').value=c.status||'available';$('#f-psa').value=c.psa_url||'';['front','back','video'].forEach(k=>$('#f-'+k).value='');$('#form-error').textContent='';$('#editor').classList.remove('hidden')}
async function upload(file){if(!file)return null;const fd=new FormData();fd.append('file',file);const d=await request('/upload',{method:'POST',body:fd});return d.url}
$('#card-form').addEventListener('submit',async e=>{e.preventDefault();const btn=$('#save-card');btn.disabled=true;btn.textContent='Enregistrement…';$('#form-error').textContent='';try{const old=cards.find(x=>x.id===editingId)||{};const [front,back,video]=await Promise.all([upload($('#f-front').files[0]),upload($('#f-back').files[0]),upload($('#f-video').files[0])]);const payload={category:$('#f-category').value,title:$('#f-title').value.trim(),price:$('#f-price').value.replace(',','.'),status:$('#f-status').value,visible:old.visible??true,front_url:front||old.front_url||null,back_url:back||old.back_url||null,video_url:video||old.video_url||null,psa_url:$('#f-psa').value.trim()||null};await request(editingId?'/cards/'+editingId:'/cards',{method:editingId?'PATCH':'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});$('#editor').classList.add('hidden');await load();loadAdmin()}catch(err){$('#form-error').textContent=err.message}finally{btn.disabled=false;btn.textContent='Enregistrer'}});
// Admin shortcut: append ?admin to the URL. The public link never displays management controls.
if(new URLSearchParams(location.search).has('admin'))openAdmin();load();setInterval(load,45000);
