const API='/api';let category='EX',adminToken=sessionStorage.getItem('qz_admin')||'',editingId=null,showSold=false,cards=[];
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function money(v){return new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(Number(v)||0)}
async function request(path,opts={}){const headers={...(opts.headers||{})};if(adminToken)headers['x-admin-token']=adminToken;const r=await fetch(API+path,{...opts,headers});let data={};try{data=await r.json()}catch{}if(!r.ok)throw new Error(data.error||'Une erreur est survenue.');return data}
async function load(){try{const d=await request('/cards');cards=d.cards||[]}catch(e){cards=[];console.warn(e)}render()}
function render(){const visible=cards.filter(c=>c.category===category&&c.visible&&c.status!=='sold').sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));$('#category-title').textContent=category==='DP'?'Diamant & Perle / Platine':category==='AUTRE'?'Autre':'EX';$('#card-count').textContent=visible.length+' article'+(visible.length>1?'s':'');$('#cards').innerHTML=visible.map(c=>`<article class="card" data-open="${esc(c.id)}"><h3 class="card-title">${esc(c.title)}</h3><div class="media-wrap">${c.front_url?`<img class="card-image" src="${esc(c.front_url)}" alt="${esc(c.title)}" loading="lazy">`:'<div class="card-image"></div>'}<span class="status ${c.status==='reserved'?'reserved':''}">${c.status==='reserved'?'Réservée':'Disponible'}</span></div><p class="price">${money(c.price)}</p></article>`).join('');$('#empty').classList.toggle('hidden',visible.length>0)}
document.querySelectorAll('.category').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.category').forEach(x=>x.classList.toggle('active',x===b));category=b.dataset.category;render()}));

$('#cards').addEventListener('click',e=>{
  if(e.target.closest('.card-magnifier'))return;
  const el=e.target.closest('[data-open]');
  if(el)openDetail(el.dataset.open);
});
function openDetail(id){
  const c=cards.find(x=>x.id===id);
  if(!c)return;

  const media=[
    c.front_url?`<div class="viewer-item" data-view="${esc(c.front_url)}" data-type="image"><img src="${esc(c.front_url)}" alt="Recto"></div>`:'',
    c.back_url?`<div class="viewer-item" data-view="${esc(c.back_url)}" data-type="image"><img src="${esc(c.back_url)}" alt="Verso"></div>`:'',
    c.video_url?`<div class="viewer-item" data-view="${esc(c.video_url)}" data-type="video"><video src="${esc(c.video_url)}" controls playsinline preload="metadata"></video></div>`:''
  ].filter(Boolean).join('');

  const psa=c.psa_url?`<a class="psa-button" href="${esc(c.psa_url)}" target="_blank" rel="noopener noreferrer">↗ Consulter le scan PSA</a>`:'';

  $('#detail-content').innerHTML=`
    <p class="eyebrow">${c.status==='reserved'?'RÉSERVÉE':'DISPONIBLE'}</p>
    <h2 class="detail-title">${esc(c.title)}</h2>
    <p class="detail-price">${money(c.price)}</p>
    <div class="detail-gallery">${media}</div>
    <div class="single-view hidden" id="single-view">
      <button type="button" id="back-gallery">← Retour aux médias</button>
      <div id="single-media"></div>
    </div>
    ${psa}
    <a class="contact-button" href="https://www.instagram.com/quazahrr_/" target="_blank" rel="noopener">Me contacter sur Instagram ↗</a>`;

  const gallery=$('#detail-content .detail-gallery');
  gallery.querySelectorAll('.viewer-item').forEach(item=>{
    item.addEventListener('click',()=>{
      const single=$('#single-view');
      const target=$('#single-media');
      const url=item.dataset.view;

      target.innerHTML=item.dataset.type==='video'
        ?`<video src="${esc(url)}" controls autoplay playsinline></video>`
        :`<div class="zoom-area"><img id="zoom-image" src="${esc(url)}" alt="${esc(c.title)}"></div>`;

      gallery.classList.add('hidden');
      single.classList.remove('hidden');

      if(item.dataset.type==='image')enableDetailZoom();
    });
  });

  $('#back-gallery').addEventListener('click',()=>{
    const video=$('#single-media video');
    if(video)video.pause();
    $('#single-media').innerHTML='';
    $('#single-view').classList.add('hidden');
    gallery.classList.remove('hidden');
  });

  $('#detail').classList.remove('hidden');
}

function enableDetailZoom(){
  const area=document.querySelector('.zoom-area');
  const img=$('#zoom-image');
  if(!area||!img)return;

  let active=false;
  let startX=0,startY=0;

  area.addEventListener('pointerdown',e=>{
  e.preventDefault();
  e.stopPropagation();
    active=true;
    startX=e.clientX;
    startY=e.clientY;
    img.style.transformOrigin=`${startX-area.getBoundingClientRect().left}px ${startY-area.getBoundingClientRect().top}px`;
    img.style.transform='scale(3)';
  });

  area.addEventListener('pointermove',e=>{
  e.preventDefault();
  e.stopPropagation();
    if(!active)return;
    const rect=area.getBoundingClientRect();
    img.style.transformOrigin=`${e.clientX-rect.left}px ${e.clientY-rect.top}px`;
  });
  const stop=()=>{
    active=false;
    img.style.transform='scale(1)';
  };

  area.addEventListener('pointerup',stop);
  area.addEventListener('pointercancel',stop);
}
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
