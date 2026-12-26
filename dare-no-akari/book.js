{
const $=id=>document.getElementById(id), book=$('book'), stage=$('stage'), calm=matchMedia('(prefers-reduced-motion:reduce)').matches; // the device asks for less motion: no page sliding, no snow. Curtains and animals are the book itself, so they always move
// ---- the story. Each window: dark -> light and shadow -> curtain opens
const NAMES={rabbit:'うさぎさん',elephant:'ぞうさん',cat:'ねこさん',bear:'くまさん',chicks:'ひよこさん'};
const DOES={rabbit:'はみがき しゃか しゃか。',elephant:'おふろ ちゃぷ ちゃぷ。',cat:'ミルク ごく ごく。',bear:'えほん ぱら ぱら。',chicks:'もう ねんね。すう すう。'};
// how long each of the 8 little pictures stays (ms); chicks breathe, so theirs melt into each other
const LOOP={rabbit:[135,135,135,135,135,135,135,135],elephant:[230,230,230,230,230,230,230,230],cat:[1000,105,105,105,1100,120,120,120],bear:[1700,105,105,105,105,105,105,105],chicks:[480,480,480,480,480,480,480,480]};
const WHO=Object.keys(NAMES);
const PAGES=[{k:'cover'},{k:'dark'},...WHO.map(w=>({k:'win',who:w})),{k:'night'}];
const META={"townP":{"rabbit":{"box":[507,528,843,771],"hot":[830,636,929,809]},"elephant":{"box":[0,1005,891,1024],"hot":[359,1115,477,1296]},"cat":{"box":[520,1037,819,992],"hot":[864,1156,966,1299]},"bear":{"box":[300,531,824,769],"hot":[419,732,515,782]},"chicks":{"box":[193,1212,1028,808],"hot":[655,1311,723,1419]},"g-rabbit":{"box":[505,519,845,795],"hot":[824,633,949,806]},"g-elephant":{"box":[0,998,898,1031],"hot":[344,1116,509,1292]},"g-cat":{"box":[516,1026,834,1003],"hot":[866,1144,992,1295]},"g-bear":{"box":[289,516,1035,795],"hot":[405,631,537,778]},"g-chicks":{"box":[181,1204,1043,815],"hot":[646,1313,732,1417]}},"townL":{"rabbit":{"box":[437,499,823,1077],"hot":[826,601,944,809]},"elephant":{"box":[0,595,1402,983],"hot":[407,693,535,891]},"cat":{"box":[458,653,1307,925],"hot":[1176,762,1284,911]},"bear":{"box":[1215,512,885,1066],"hot":[1596,725,1694,787]},"chicks":{"box":[896,842,1057,726],"hot":[1521,922,1585,1024]},"g-rabbit":{"box":[430,490,829,1086],"hot":[820,597,971,805]},"g-elephant":{"box":[0,588,1890,990],"hot":[388,692,575,886]},"g-cat":{"box":[437,646,1331,932],"hot":[1175,747,1310,907]},"g-bear":{"box":[1213,504,887,1074],"hot":[1553,606,1719,769]},"g-chicks":{"box":[899,831,1059,736],"hot":[1511,923,1595,1023]}},"rabbit":{"crop":[630,105,840,826]},"elephant":{"crop":[630,105,840,826]},"cat":{"crop":[630,105,840,826]},"bear":{"crop":[630,105,840,826]},"chicks":{"crop":[630,105,840,826]}};
const WIN={w:2100,h:1400,ext:224,need:765,text:1062}; // picture units; need = width that must stay in view
const TOWN={P:{w:1350,h:1800,ext:234,need:980,text:1545},L:{w:2100,h:1400,ext:182,need:1680,text:1215}};
let form='P', cur=0, taught=0;
const el=(t,c,p)=>{const e=document.createElement(t); if(c)e.className=c; if(p)p.append(e); return e};
const src=n=>'img/'+n+'.webp';
// ---- sound: small and soft, made on the spot
let ac,quiet=false; try{quiet=localStorage.getItem('dare-quiet')==='1'}catch{}
function note(f,t=0,v=.07,d=1.1){ if(quiet)return; v*=1.5; try{
  ac??=new(window.AudioContext||window.webkitAudioContext)(); if(ac.state==='suspended')ac.resume();
  const t0=ac.currentTime+.02+t,g=ac.createGain(),lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=1800; g.connect(lp).connect(ac.destination);
  g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(v,t0+.025); g.gain.exponentialRampToValueAtTime(.0004,t0+d);
  for(const[m,a]of[[1,1],[2,.28],[4,.06]]){const o=ac.createOscillator(),b=ac.createGain(); o.type='sine'; o.frequency.value=f*m; b.gain.value=a; o.connect(b).connect(g); o.start(t0); o.stop(t0+d+.05)}
 }catch{} }
const SCALE=[392,440,523.25,587.33,659.25];
const light=i=>note(SCALE[i%5],0,.08,1.3), open_=i=>[0,2,4].forEach((s,k)=>note(SCALE[(i+s)%5]*(i+s>4?2:1),k*.13,.055,1.4)), off=i=>{note(SCALE[4-i%5]/1,0,.06,1.6);note(SCALE[4-i%5]/2,.16,.05,1.9)};
// ---- build the pages
PAGES.forEach((p,i)=>{
  const s=p.el=el('section','pg',book); s.setAttribute('aria-label',(i+1)+' / '+PAGES.length);
  p.art=el('button','art',s); p.art.type='button'; p.words=el('div','words',s); p.words.setAttribute('aria-live','polite'); p.st=0; p.imgs=[];
  if(p.k==='cover'){const h=el('h1','',s); h.innerHTML='だれの<br>あかり？'; p.h=h}
  p.art.addEventListener('click',e=>tap(p,i,e));
  el('i',i?'':'on',$('dots'));
});
function layer(p,name,cls,box){ const m=new Image; m.alt=''; m.className=cls; m.decoding=p.k==='win'?'sync':'async'; if(box){const S=p.spec; Object.assign(m.style,{left:box[0]+'px',top:box[1]+'px',width:box[2]+'px',height:box[3]+'px'})} m.dataset.n=name; p.art.append(m); p.imgs.push(m); return m }
function dress(p){ // put the pictures of a page in place (again when the screen turns)
  p.art.textContent=''; p.imgs=[]; p.loaded=0; p.fr=null; p.lay={};
  p.spec=p.k==='win'?WIN:TOWN[form]; const S=p.spec; p.art.style.width=S.w+'px'; p.art.style.height=S.h+S.ext+'px';
  if(p.k==='win'){ p.a=layer(p,p.who+'-dark','f'); p.b=layer(p,p.who+'-closed','f ly'); p.c=layer(p,p.who+'-open','f ly');
    const c=META[p.who].crop; p.cv=el('canvas','',p.art); p.cv.width=c[2]; p.cv.height=c[3]; Object.assign(p.cv.style,{left:c[0]+'px',top:c[1]+'px'});
    p.ring=el('div','ring',p.art); p.ring.style.left='1050px'; p.ring.style.top='560px'; p.art.setAttribute('aria-label','まどを さわる'); }
  else if(p.k==='cover'){ layer(p,'town-'+form+'-glow','f'); p.art.setAttribute('aria-label','よみはじめる') }
  else { layer(p,'town-'+form+'-dark','f'); const set=p.k==='dark'?'g-':''; for(const w of WHO)p.lay[w]=layer(p,'town-'+form+'-'+set+w,'ly',META['town'+form][set+w].box); p.art.setAttribute('aria-label',p.k==='dark'?'まちの まどを さわる':'あかりを けす') }
  show(p,true);
}
// ---- pictures come in just before they are needed and leave when far away
const FR=['op0','op1','op2','op3','lp1','lp2','lp3','lp4','lp5','lp6','lp7'];
const get=async(m,s,want)=>{ // one picture; if it does not come, wait a little and ask again
  for(let k=0;k<5;k++){ if(k){await new Promise(r=>setTimeout(r,350*2**k)); if(want())m.removeAttribute('src')} if(!want())return false; // Safari asks again only after src is taken away
    if(await new Promise(r=>{m.onload=()=>r(m.naturalWidth>0);m.onerror=()=>r(false);m.src=s}))return true }
  m.removeAttribute('src'); return false };
function load(p,frames){ let q=[]; for(const m of p.imgs){ if(!m.src){m.away=false; m.come=get(m,src(m.dataset.n),()=>m.isConnected&&!m.away)} q.push(m.come) }
  if(p.k==='win'&&frames){ const F=p.fr??={}, W=p.way??={}; for(const n of FR)if(!F[n])q.push(W[n]??=(async()=>{ const m=new Image; m.decoding='sync'; if(await get(m,src(p.who+'-'+n),()=>p.fr===F))F[n]=m; delete W[n] })()) }
  return Promise.all(q) }
function free(p){ for(const m of p.imgs)if(m.src){m.away=true;m.removeAttribute('src')} p.fr=p.way=null }
async function around(){ const c=cur; await load(PAGES[c],true); if(c!==cur)return; for(const d of[1,-1,2]){const p=PAGES[c+d]; if(p){await load(p,d<2); if(c!==cur)return}} PAGES.forEach((p,i)=>{if(Math.abs(i-c)>2)free(p)}) }
// ---- words
function say(p,html){ if(p.said===html)return; p.said=html; const w=p.words; if(w.innerHTML===''){w.innerHTML=html;return} w.classList.add('sw'); clearTimeout(p.wt); p.wt=setTimeout(()=>{w.innerHTML=html;w.classList.remove('sw')},200) }
function show(p,now){
  if(p.k==='cover')say(p,'<p class="s">まどを さわると、<br>あかりが つくよ。</p>');
  if(p.k==='dark'){ p.lit??=new Set; for(const w of WHO)p.lay[w]?.classList.toggle('on',p.lit.has(w)); say(p,'<p>ゆきの よる。</p><p>まちは まっくら。</p>') }
  if(p.k==='win'){ const s=p.st; p.b?.classList.toggle('on',s>=1); p.c?.classList.toggle('on',s===2); p.el.classList.toggle('hint',(s===0&&taught<2)||(s===1&&taught<2));
    say(p,s===0?'<p>まっくらな まど。</p>':s===1?'<p>ぽっ！</p><p>だれの あかり？</p>':`<p>${NAMES[p.who]}！</p><p>${DOES[p.who]}</p>`) }
  if(p.k==='night'){ p.lit??=new Set(WHO); for(const w of WHO)p.lay[w]?.classList.toggle('on',p.lit.has(w));
    say(p,p.lit.size===5?'<p>みんなの あかり。</p><p>ぽか ぽか。</p>':p.lit.size?`<p>${NAMES[p.last]}、</p><p>おやすみ。</p>`:p.end?'<p>みんな、おやすみ。</p><p class="s n">おうちの あかりも けそうね。</p>':`<p>${NAMES[p.last]}、</p><p>おやすみ。</p>`) }
}
// ---- touch
function hit(p,e){ const S=p.spec,r=p.art.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*S.w,y=(e.clientY-r.top)/r.height*(S.h+S.ext); let best=null,bd=1e9;
  if(e.detail===0&&!e.clientX)return null; const t=META['town'+form]; for(const w of WHO){const h=t[w].hot,cx=(h[0]+h[2])/2,cy=(h[1]+h[3])/2,rx=(h[2]-h[0])/2+40,ry=(h[3]-h[1])/2+45,d=Math.hypot((x-cx)/rx,(y-cy)/ry); if(d<1.15&&d<bd){bd=d;best=w}} return best }
function tap(p,i,e){
  const k=WHO.indexOf(p.who); load(p,true); // anything that failed to come is asked for again
  if(p.k==='cover'){light(2); go(1); return}
  if(p.k==='dark'){ const w=hit(p,e)||WHO.find(w=>!p.lit.has(w)); if(!w){p.lit.clear();off(2)} else if(p.lit.has(w)){p.lit.delete(w);off(WHO.indexOf(w))} else {p.lit.add(w);light(WHO.indexOf(w))} show(p); return }
  if(p.k==='win'){ if(p.busy)return; p.st=(p.st+1)%3; if(p.st===1){light(k);taught++;p.busy=1;setTimeout(()=>p.busy=0,450)} if(p.st===2){taught++;open_(k);curtain(p)} if(p.st===0){off(k);stop(p)} show(p); return }
  if(p.k==='night'){ if(!p.lit.size){ p.lit=new Set(WHO); p.end=0; p.last=null; light(2); show(p); return }
    const h=hit(p,e), w=h&&p.lit.has(h)?h:[...p.lit][0]; p.lit.delete(w); p.last=w; off(WHO.indexOf(w)); show(p);
    if(!p.lit.size){clearTimeout(p.et);p.et=setTimeout(()=>{if(!p.lit.size){p.end=1;show(p);[4,2,0].forEach((s,j)=>note(SCALE[s]/2,j*.42,.05,2.4))}},2300)} }
}
// ---- the curtain and the little movements
function stop(p){ cancelAnimationFrame(p.raf); p.run=0; p.cv?.getContext('2d').clearRect(0,0,p.cv.width,p.cv.height) }
function curtain(p,late){ stop(p); const F=p.fr||{},g=p.cv.getContext('2d'),W=p.cv.width,H=p.cv.height,T=LOOP[p.who],ms=T.reduce((a,b)=>a+b),mix=p.who==='chicks',run=p.run=Symbol();
  if(!FR.every(n=>F[n])&&!late){ p.busy=0; const t=performance.now(); load(p,true).then(()=>setTimeout(()=>{ if(p.run===run&&p.st===2&&p.fr)curtain(p,true) },Math.max(0,800-performance.now()+t))); return } // the little pictures are still on their way: the window opens now and starts to move when they are here
  p.busy=1; const D=820,t0=performance.now()-(late?D+300:0); const L=[null,F.lp1,F.lp2,F.lp3,F.lp4,F.lp5,F.lp6,F.lp7],O=[F.op0,F.op1,F.op2,F.op3,null];
  const put=(m,a)=>{ if(m&&a>0){g.globalAlpha=a; g.drawImage(m,0,0,W,H)} };
  const step=t=>{ if(p.run!==run)return; const e=t-t0; g.clearRect(0,0,W,H);
    if(e<D){ const u=e/D, x=(1-(1-u)**1.7)*4, k=Math.min(3,x|0), f=x-k; if(k<3){put(O[k],1); put(O[k+1],f)} else put(O[3],1-f) }
    else { p.busy=0; let q=(e-D-500)%ms,k=0; if(e>D+500&&!document.hidden){ while(q>=T[k])q-=T[k++]; if(mix){ const f=q/T[k]; if(k===7)put(L[7],1-f); else{put(L[k],1);put(L[k+1],f)} } else put(L[k],1) } }
    p.raf=requestAnimationFrame(step) };
  p.raf=requestAnimationFrame(step) }
function reset(p){ if(p.k==='win'){p.st=0;p.busy=0;stop(p)} if(p.k==='dark')p.lit=new Set; if(p.k==='night'){p.lit=new Set(WHO);p.end=0;p.last=null;clearTimeout(p.et)} show(p,true) }
// ---- fit every picture to the screen: always fill it, never cut the window
function fit(){ const W=stage.clientWidth,H=stage.clientHeight; if(!W||!H)return; const f=W/H<.95?'P':'L'; const turn=f!==form||!PAGES[0].spec; form=f;
  if(turn)for(const p of PAGES)if(p.k!=='win'||!p.spec)dress(p);
  const land=W/H>=.95, big=land?Math.min(H*.058,W*.036):Math.min(W*.083,H*.052,58); stage.style.setProperty('--big',big+'px'); stage.style.setProperty('--mid',(land?big:big*.94)+'px'); stage.style.setProperty('--sml',Math.max(17,big*.66)+'px');
  for(const p of PAGES){ const S=p.spec; let s=Math.max(W/S.w,H/S.h); if(W/s<S.need)s=W/S.need; if((S.h+S.ext)*s<H)s=H/(S.h+S.ext); const top=S.h*s>=H?(H-S.h*s)*(land&&p.k!=="win"?.45:1):0,left=(W-S.w*s)/2;
    p.art.style.transform=`translate(${left}px,${top}px) scale(${s})`; p.words.style.top=top+S.text*s+'px'; p.words.classList.toggle('row',land&&p.k!=='win'); p.words.style.paddingBottom=!land&&p.k==='win'?'66px':''; if(!land&&p.k!=='win'){const b=Math.min(big,(H-top-S.text*s-24)/2.62); p.words.style.setProperty('--big',b+'px'); p.words.style.setProperty('--mid',b+'px')} else {p.words.style.removeProperty('--big'); p.words.style.removeProperty('--mid')}
    if(p.h){ p.h.innerHTML=land?'だれの あかり？':'だれの<br>あかり？'; const ts=land?Math.min(H*.115,W*.085):Math.min(W*.155,H*.082); stage.style.setProperty('--ts',ts+'px'); stage.style.setProperty('--tx',land?W*.17+'px':W*.07+'px'); stage.style.setProperty('--ty',land?H*.028+'px':H*.032+'px') } }
  book.scrollLeft=cur*W; if(turn)around(); flakes() }
// ---- turning
function go(i){ i=Math.max(0,Math.min(PAGES.length-1,i)); const far=Math.abs(i-cur)>2; const move=()=>book.scrollTo({left:i*stage.clientWidth,behavior:calm||far?'instant':'smooth'}); far?load(PAGES[i]).then(move):move() }
const ARROW='<svg viewBox="0 0 24 24"><path d="m9 4 8 8-8 8"/></svg>',AGAIN='<svg viewBox="0 0 24 24"><path d="M5 5v5h5M5.5 10a8 8 0 1 1-1 5"/></svg>';
const SND=['<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10zM17 9q2 3 0 6"/></svg>','<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4m0-4-4 4"/></svg>'];
function mark(){ $('prev').hidden=cur===0; $('snd').hidden=cur!==0; const last=cur===PAGES.length-1; shelfButton(cur===0,last); $('next').innerHTML=last?AGAIN:ARROW; $('next').setAttribute('aria-label',last?'さいしょから よむ':'つぎの ページ'); [...$('dots').children].forEach((d,i)=>d.classList.toggle('on',i===cur));
  PAGES.forEach((p,i)=>{p.art.tabIndex=i===cur?0:-1}) }
function arrived(i){ if(i===cur)return; const old=PAGES[cur]; cur=i; mark(); around(); setTimeout(()=>{if(PAGES[cur]!==old)reset(old)},500) }
let sc; book.addEventListener('scroll',()=>{ clearTimeout(sc); sc=setTimeout(()=>arrived(Math.round(book.scrollLeft/stage.clientWidth)),90) },{passive:true});
$('next').onclick=()=>go(cur===PAGES.length-1?0:cur+1); $('prev').onclick=()=>go(cur-1);
addEventListener('keydown',e=>{ if(e.key==='ArrowRight'){go(cur+1);e.preventDefault()} if(e.key==='ArrowLeft'){go(cur-1);e.preventDefault()} });
const sndUI=()=>{ $('snd').innerHTML=SND[+quiet]; $('snd').setAttribute('aria-label',quiet?'おとを だす':'おとを けす') };
$('snd').onclick=()=>{ quiet=!quiet; sndUI(); try{localStorage.setItem('dare-quiet',quiet?'1':'0')}catch{} light(2) }; sndUI();
addEventListener('contextmenu',e=>e.preventDefault());
// ---- quiet snowfall in front of the pictures
let fl=[],cx=$('snow').getContext('2d'); function flakes(){ const c=$('snow'),d=Math.min(2,devicePixelRatio||1); c.width=stage.clientWidth*d; c.height=stage.clientHeight*d; cx.setTransform(d,0,0,d,0,0); if(!fl.length)fl=Array.from({length:42},()=>({x:Math.random(),y:Math.random(),r:.8+Math.random()**2*2.6,p:Math.random()*6.3})) }
let lt=0; function fall(t){ requestAnimationFrame(fall); if(document.hidden||t-lt<30)return; const dt=Math.min(.1,(t-lt)/1000); lt=t; const W=stage.clientWidth,H=stage.clientHeight,sx=book.scrollLeft; cx.clearRect(0,0,W,H); cx.fillStyle='#f4f6ff';
  for(const f of fl){ f.y+=dt*(.018+f.r*.012); if(f.y>1.02){f.y=-.02;f.x=Math.random()} const x=(((f.x*W+Math.sin(t/2600+f.p)*14-sx*.12*f.r/2)%W)+W)%W; cx.globalAlpha=.28+.12*f.r; cx.beginPath(); cx.arc(x,f.y*H,f.r,0,6.3); cx.fill() } } if(!calm)requestAnimationFrame(fall);
// ---- begin
mark(); fit(); const ro=new ResizeObserver(fit); ro.observe(stage);
load(PAGES[0]).then(()=>{ $('bar').style.setProperty('--p','60%'); return load(PAGES[1]) }).then(()=>{ $('bar').style.setProperty('--p','100%'); setTimeout(()=>$('wait').classList.add('off'),250); around() });
window.__book={PAGES,go,tap,get cur(){return cur}};
}
