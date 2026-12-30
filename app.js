const API='/api';let category='ALL',adminToken=sessionStorage.getItem('qz_admin')||'',editingId=null,showSold=false,cards=[];
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function money(v){return new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(Number(v)||0)}
async function request(path,opts={}){const headers={...(opts.headers||{})};if(adminToken)headers['x-admin-token']=adminToken;const r=await fetch(API+path,{...opts,headers});let data={};try{data=await r.json()}catch{}if(!r.ok)throw new Error(data.error||'Une erreur est survenue.');return data}
async function load(){try{const d=await request('/cards');cards=d.cards||[]}catch(e){cards=[];console.warn(e)}render()}
function render(){
  const visible=cards.filter(c=>(category==='ALL'||c.category===category)&&c.visible&&c.status!=='sold').sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  const names={ALL:'Toutes les cartes',EX:'Bloc ex','DP':'Diamant & Perle / Platine',AUTRE:'Autres blocs'};
  $('#category-title').textContent=names[category]||'Toutes les cartes';
  $('#card-count').textContent=visible.length+' article'+(visible.length>1?'s':'');
  $('#cards').innerHTML=visible.map(c=>`<article class="card" data-open="${esc(c.id)}"><h3 class="card-title">${esc(c.title)}</h3><div class="media-wrap">${c.front_url?`<img class="card-image" src="${esc(c.front_url)}" alt="${esc(c.title)}" loading="lazy">`:'<div class="card-image"></div>'}<span class="status ${c.status==='reserved'?'reserved':''}">${c.status==='reserved'?'Réservée':'Disponible'}</span></div><p class="price">${money(c.price)}</p></article>`).join('');
  $('#empty').classList.toggle('hidden',visible.length>0);
}
function showHome(){
  $('#home-categories').classList.remove('hidden');$('#catalogue-view').classList.add('hidden');
  $('#page-title').textContent='La collection';$('#page-copy').textContent='Explore les cartes disponibles.';
  category='ALL';window.scrollTo({top:0,behavior:'smooth'});
}
function showCategory(next){
  category=next;$('#home-categories').classList.add('hidden');$('#catalogue-view').classList.remove('hidden');
  $('#page-title').textContent=({ALL:'Toutes les cartes',EX:'Bloc ex',DP:'Diamant & Perle / Platine',AUTRE:'Autres blocs'})[next];
  $('#page-copy').textContent='Découvre les cartes de cette sélection.';render();window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('.category-tile').forEach(b=>b.addEventListener('click',()=>showCategory(b.dataset.category)));
$('#home-logo').addEventListener('click',e=>{e.preventDefault();showHome()});
$('#back-home').addEventListener('click',showHome);
$('#cards').addEventListener('click',e=>{const el=e.target.closest('[data-open]');if(el)openDetail(el.dataset.open)});
function openDetail(id){
  const c=cards.find(x=>x.id===id);if(!c)return;
  const media=[];
  if(c.front_url)media.push({url:c.front_url,type:'image',label:'Recto'});
  if(c.back_url)media.push({url:c.back_url,type:'image',label:'Verso'});
  if(c.video_url)media.push({url:c.video_url,type:'video',label:'Vidéo'});
  let current=0,zoomScale=1,panX=0,panY=0;
  const psa=c.psa_url?`<a class="psa-button" href="${esc(c.psa_url)}" target="_blank" rel="noopener noreferrer">↗ Consulter le scan PSA</a>`:'';
  $('#detail-content').innerHTML=`
    <p class="eyebrow">${c.status==='reserved'?'RÉSERVÉE':'DISPONIBLE'}</p><h2 class="detail-title">${esc(c.title)}</h2><p class="detail-price">${money(c.price)}</p>
    <div class="detail-viewer" id="detail-viewer"><button type="button" class="viewer-arrow viewer-prev" id="viewer-prev" aria-label="Média précédent">‹</button><div class="viewer-stage" id="viewer-stage"></div><button type="button" class="viewer-arrow viewer-next" id="viewer-next" aria-label="Média suivant">›</button></div>
    <div class="media-thumbnails" id="media-thumbnails"></div>${psa}`;
  const stage=$('#viewer-stage'),thumbs=$('#media-thumbnails');
  function updateZoom(){
  const img=stage.querySelector('img');
  if(!img)return;

  if(zoomScale<=1.02){
    zoomScale=1;
    panX=0;
    panY=0;
  }else{
    const area=stage.querySelector('.zoom-area');
    if(area){
      const maxX=(area.clientWidth*(zoomScale-1))/2;
      const maxY=(area.clientHeight*(zoomScale-1))/2;
      panX=Math.max(-maxX,Math.min(maxX,panX));
      panY=Math.max(-maxY,Math.min(maxY,panY));
    }
  }

  img.style.transform=`translate(${panX}px,${panY}px) scale(${zoomScale})`;
}
  function showMedia(index){
    if(!media.length){stage.innerHTML='<p class="muted">Aucun média disponible.</p>';return}
    current=(index+media.length)%media.length;zoomScale=1;panX=0;panY=0;
    const m=media[current];
    stage.innerHTML=m.type==='video'?`<video src="${esc(m.url)}" controls autoplay playsinline preload="metadata"></video>`:`<div class="zoom-area" id="zoom-area"><img src="${esc(m.url)}" alt="${esc(c.title)} – ${m.label}" draggable="false"></div>`;
    thumbs.querySelectorAll('.media-thumb').forEach((t,i)=>t.classList.toggle('active',i===current));
    $('#viewer-prev').classList.toggle('hidden',media.length<2);$('#viewer-next').classList.toggle('hidden',media.length<2);
    const area=$('#zoom-area');if(area){
      // iPhone: native touch events keep pinch and pan gestures separate.
      let pinchStartDistance=0,pinchStartScale=1,lastTouchX=0,lastTouchY=0;
      const touchDistance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
      area.addEventListener('touchstart',e=>{
        e.preventDefault();
        if(e.touches.length===2){pinchStartDistance=touchDistance(e.touches);pinchStartScale=zoomScale;}
        else if(e.touches.length===1){lastTouchX=e.touches[0].clientX;lastTouchY=e.touches[0].clientY;}
      },{passive:false});
      area.addEventListener('touchmove',e=>{
        if(e.touches.length===2){
          e.preventDefault();
          const d=touchDistance(e.touches);
          if(pinchStartDistance>0)zoomScale=Math.min(5,Math.max(1,pinchStartScale*d/pinchStartDistance));
          updateZoom();
        }else if(e.touches.length===1){
          e.preventDefault();
          const t=e.touches[0];
          if(zoomScale>1){panX+=t.clientX-lastTouchX;panY+=t.clientY-lastTouchY;updateZoom();}
          lastTouchX=t.clientX;lastTouchY=t.clientY;
        }
      },{passive:false});
      const finishTouch=e=>{
        if(e.touches.length===1){lastTouchX=e.touches[0].clientX;lastTouchY=e.touches[0].clientY;pinchStartDistance=0;}
        else if(e.touches.length===0)pinchStartDistance=0;
      };
      area.addEventListener('touchend',finishTouch,{passive:false});
      area.addEventListener('touchcancel',finishTouch,{passive:false});
      // Desktop fallback: wheel zoom and mouse drag while enlarged.
      let mouseDown=false,lastMouseX=0,lastMouseY=0;
      area.addEventListener('mousedown',e=>{mouseDown=true;lastMouseX=e.clientX;lastMouseY=e.clientY;});
      window.addEventListener('mouseup',()=>{mouseDown=false;});
      area.addEventListener('mousemove',e=>{if(!mouseDown||zoomScale<=1)return;panX+=e.clientX-lastMouseX;panY+=e.clientY-lastMouseY;lastMouseX=e.clientX;lastMouseY=e.clientY;updateZoom();});
      area.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zoomScale=Math.min(5,Math.max(1,zoomScale*(e.deltaY<0?1.12:.9)));updateZoom()}},{passive:false});
    }

  }
  thumbs.innerHTML=media.map((m,i)=>`<button type="button" class="media-thumb ${i===0?'active':''}" data-thumb="${i}" aria-label="${m.label}">${m.type==='video'?'<span class="video-thumb">▶</span>':`<img src="${esc(m.url)}" alt="${m.label}">`}<small>${m.label}</small></button>`).join('');
  thumbs.querySelectorAll('[data-thumb]').forEach(b=>b.addEventListener('click',()=>showMedia(Number(b.dataset.thumb))));
  $('#viewer-prev').onclick=()=>showMedia(current-1);$('#viewer-next').onclick=()=>showMedia(current+1);
  showMedia(0);$('#detail').classList.remove('hidden');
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
