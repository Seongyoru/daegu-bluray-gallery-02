const $=s=>document.querySelector(s);
let key,photos=[],visible=[],position=0,ticket=0,largeUrl;
const urls=new Set(), labels={all:'전체',scene:'현장과 사람들',detail:'이미지 컷',group:'단체사진',crop:'클로즈업'};
async function file(path){const r=await fetch(path);if(!r.ok)throw Error('network');return r.arrayBuffer()}
async function decode(path){const a=new Uint8Array(await file(path));return crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},key,a.slice(12))}
async function unlock(e){
 e.preventDefault();$('#unlock').disabled=true;$('#msg').textContent='갤러리를 여는 중…';
 try{const salt=await file('salt.bin');const material=await crypto.subtle.importKey('raw',new TextEncoder().encode($('#pw').value),'PBKDF2',false,['deriveKey']);
 key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
 photos=JSON.parse(new TextDecoder().decode(await decode('catalog.bin?visit='+crypto.randomUUID())));$('#pw').value='';$('#gate').hidden=true;$('main').hidden=false;filter('all')}
 catch(err){$('#msg').textContent=err.name==='OperationError'?'암호를 다시 확인해 주세요.':'갤러리를 불러오지 못했습니다. 연결을 확인해 주세요.'}finally{$('#unlock').disabled=false}
}
let generation=0;const queue=[];let running=0;
function pump(){while(running<5&&queue.length){const {img,gen}=queue.shift();if(gen!==generation)continue;running++;
 decode(img.dataset.path).then(bytes=>{if(gen!==generation)return;const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));urls.add(url);img.src=url}).catch(()=>img.alt='미리보기 오류 · 사진 열기').finally(()=>{running--;pump()})}}
const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);queue.push({img:entry.target,gen:generation})}pump()},{rootMargin:'400px'});
function filter(cat){
 generation++;observer.disconnect();queue.length=0;for(const url of urls)URL.revokeObjectURL(url);urls.clear();visible=photos.filter(p=>cat==='all'||p.cat===cat);
 $('nav').replaceChildren(...Object.entries(labels).filter(([value])=>value==='all'||photos.some(p=>p.cat===value)).map(([value,label])=>{const b=document.createElement('button');b.textContent=label+' '+(value==='all'?photos.length:photos.filter(p=>p.cat===value).length);b.setAttribute('aria-pressed',String(cat===value));b.onclick=()=>filter(value);return b}));
 $('#grid').replaceChildren(...visible.map((p,i)=>{const b=document.createElement('button'),img=new Image();b.className='tile';b.onclick=()=>show(i);img.width=p.w;img.height=p.h;img.style.aspectRatio=p.w+'/'+p.h;img.alt=labels[p.cat]+' · '+p.name;img.dataset.path='media/'+p.id+'.t';b.append(img);observer.observe(img);return b}))
}
async function show(i){
 const version=++ticket;position=(i+visible.length)%visible.length;const p=visible[position];if(!$('dialog').open)$('dialog').showModal();
 const download = $('#download');
 if (largeUrl) URL.revokeObjectURL(largeUrl);
 largeUrl = null;
 $('#big').removeAttribute('src');
 $('#big').alt = labels[p.cat]+' · '+p.name;
 $('#filename').textContent = p.name+'.jpg';
 $('#counter').textContent = (position+1)+' / '+visible.length+'장';
 download.removeAttribute('href');
 download.setAttribute('aria-disabled','true');
 $('#status').hidden = false;
 $('#status').textContent = '사진 불러오는 중…';
 try {
   const bytes = await decode('media/'+p.id+'.p');
   if (ticket !== version) return;
   largeUrl = URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
   $('#big').src = largeUrl;
   download.href = largeUrl;
   download.download = p.name+'.jpg';
   download.removeAttribute('aria-disabled');
   $('#status').hidden = true;
 } catch {
   if (ticket === version) $('#status').textContent = '사진을 불러오지 못했습니다. 다시 열어 주세요.';
 }
}
$('form').onsubmit=unlock;$('#lock').onclick=()=>location.reload();$('#close').onclick=()=>$('dialog').close();$('dialog').onclose=()=>{ticket++;if(largeUrl)URL.revokeObjectURL(largeUrl)};$('#prev').onclick=()=>show(position-1);$('#next').onclick=()=>show(position+1);
document.addEventListener('keydown', e => {
  if (!$('dialog').open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  show(position + (e.key === 'ArrowLeft' ? -1 : 1));
});
