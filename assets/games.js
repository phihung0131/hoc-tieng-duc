(() => {
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('dt-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('dt-'+k,JSON.stringify(v))}catch(e){}}};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const day=()=>new Date().toISOString().slice(0,10);
const GOAL=50, MAXH=3, ROUNDS=10;
let P=Object.assign({xp:0,streak:0,last:'',today:{d:'',xp:0},games:0,best:0,perfect:0,badges:[],upto:5,stats:{}},store.get('game',{}));
const save=()=>store.set('game',P);
const lvl=x=>Math.floor(Math.sqrt(x/40))+1, lvBase=l=>40*(l-1)*(l-1);
const BADGES=[['first','🎯','Trận đầu tiên',p=>p.games>=1],['g10','🎮','10 trận',p=>p.games>=10],['xp100','⭐','100 XP',p=>p.xp>=100],['xp500','🌟','500 XP',p=>p.xp>=500],['xp2000','👑','2000 XP',p=>p.xp>=2000],['s3','🔥','Chuỗi 3 ngày',p=>p.streak>=3],['s7','🔥🔥','Chuỗi 7 ngày',p=>p.streak>=7],['c8','⚡','Combo 8',p=>p.best>=8],['perf','💎','Trận hoàn hảo',p=>p.perfect>=1]];
function toast(t){const e=document.createElement('div');e.className='toast';e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),2600)}
function addXP(n){
  if(P.today.d!==day())P.today={d:day(),xp:0};
  const before=lvl(P.xp);P.xp+=n;P.today.xp+=n;
  if(P.last!==day()){const y=new Date(Date.now()-864e5).toISOString().slice(0,10);P.streak=P.last===y?P.streak+1:1;P.last=day();}
  if(lvl(P.xp)>before)toast('🎉 Lên cấp '+lvl(P.xp)+'!');
  checkBadges();save();
}
function checkBadges(){for(const [id,ic,nm,f] of BADGES)if(!P.badges.includes(id)&&f(P)){P.badges.push(id);toast(ic+' Huy hiệu mới: '+nm)}}
let voice=null;
function speak(t){if(!('speechSynthesis' in window)||!t)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.startsWith('de'));if(v)u.voice=v;u.rate=.9;speechSynthesis.speak(u)}
const pool=()=>GV.filter(v=>v[0]<=P.upto);
const nouns=()=>pool().filter(v=>/^(der|die|das) /.test(v[1]));
const clean=s=>s.replace(/\s*\(.*?\)/g,'');

function home(){
  if(P.today.d!==day())P.today={d:day(),xp:0};
  const L=lvl(P.xp),lo=lvBase(L),hi=lvBase(L+1),pct=Math.min(100,(P.xp-lo)/(hi-lo)*100);
  const gp=Math.min(100,P.today.xp/GOAL*100);
  const streakAlive=P.last===day()||P.last===new Date(Date.now()-864e5).toISOString().slice(0,10);
  app.innerHTML=`<a href="index.html">← Sổ tay</a><h1>🎮 Sân chơi tiếng Đức</h1>
  <div class="sub">Chơi 5 phút mỗi ngày, nhớ từ lâu hơn học thuộc lòng.</div>
  <div class="hud"><div><b>Cấp ${L}</b><span>${P.xp} XP</span></div><div><b>🔥 ${streakAlive?P.streak:0}</b><span>ngày liên tiếp</span></div><div><b>${P.today.xp}/${GOAL}</b><span>XP hôm nay</span></div></div>
  <div class="sub">Lên cấp ${L+1}: còn ${hi-P.xp} XP</div><div class="bar"><i style="width:${pct}%"></i></div>
  <div class="sub">Mục tiêu hôm nay ${gp>=100?'✅ đạt rồi!':''}</div><div class="bar"><i style="width:${gp}%;background:var(--ok)"></i></div>
  <div class="row">Từ vựng đã học đến: <select id="upto">${Array.from({length:25},(_,i)=>`<option value="${i+1}" ${P.upto===i+1?'selected':''}>Bài ${i+1}</option>`).join('')}</select><span class="sub">(${pool().length} từ, ${nouns().length} danh từ có giống)</span></div>
  <div class="cards">
   <button class="gc" data-g="art"><b>🎯 Der, die hay das?</b><span>Đoán giống của danh từ. Combo càng cao XP càng nhiều.</span><em>${P.stats.art?'Kỷ lục: '+P.stats.art+' XP':''}</em></button>
   <button class="gc" data-g="listen"><b>🎧 Nghe & chọn nghĩa</b><span>Nghe từ tiếng Đức, chọn nghĩa tiếng Việt.</span><em>${P.stats.listen?'Kỷ lục: '+P.stats.listen+' XP':''}</em></button>
   <button class="gc" data-g="trans"><b>⚡ Dịch nhanh</b><span>Thấy nghĩa tiếng Việt, chọn từ tiếng Đức.</span><em>${P.stats.trans?'Kỷ lục: '+P.stats.trans+' XP':''}</em></button>
   <button class="gc" data-g="match"><b>🧩 Ghép cặp</b><span>Ghép 6 từ Đức với nghĩa. Nhanh hơn thì nhiều XP hơn.</span><em>${P.stats.match?'Kỷ lục: '+P.stats.match+' XP':''}</em></button>
   <button class="gc" data-g="write"><b>✍️ Viết từ</b><span>Nhìn nghĩa, tự gõ tiếng Đức, có nút ä ö ü ß. Luyện chính tả.</span><em>${P.stats.write?'Kỷ lục: '+P.stats.write+' XP':''}</em></button>
   <button class="gc" data-g="order"><b>🧱 Xếp câu</b><span>Sắp các từ thành câu đúng, luyện vị trí động từ.</span><em>${P.stats.order?'Kỷ lục: '+P.stats.order+' XP':''}</em></button>
  </div>
  <h3>🏅 Huy hiệu (${P.badges.length}/${BADGES.length})</h3>
  <div class="badges">${BADGES.map(([id,ic,nm])=>`<span class="bd ${P.badges.includes(id)?'on':''}">${ic} ${nm}</span>`).join('')}</div>`;
  $('#upto').onchange=e=>{P.upto=+e.target.value;save();home()};
  app.querySelectorAll('.gc').forEach(b=>b.onclick=()=>start(b.dataset.g));
}

let S;
function start(g){
  const need=g==='art'?nouns().length:g==='order'?GS.filter(s=>s[0]<=P.upto).length:pool().length;
  if(need<(g==='match'||g==='listen'||g==='trans'?6:4)){toast('Chưa đủ từ. Chọn "đã học đến" bài cao hơn nhé.');return}
  S={g,i:0,h:MAXH,xp:0,combo:0,maxc:0,right:0,t0:Date.now()};
  g==='match'?matchGame():next();
}
function frame(inner){
  app.innerHTML=`<div class="top"><a href="#" id="quit">✕ Thoát</a><span>${'❤️'.repeat(S.h)}${'🖤'.repeat(MAXH-S.h)}</span><span>Combo ×${S.combo} · ${S.xp} XP</span></div>
  <div class="bar"><i style="width:${S.i/ROUNDS*100}%"></i></div><div class="stage">${inner}</div>`;
  $('#quit').onclick=e=>{e.preventDefault();speechSynthesis.cancel&&speechSynthesis.cancel();home()};
}
function answered(ok,detail,onNext){
  if(ok){S.combo++;S.maxc=Math.max(S.maxc,S.combo);S.right++;const g=10+Math.min(S.combo-1,5)*2;S.xp+=g;$('.fb').innerHTML=`<span style="color:var(--ok)">✔ Đúng! +${g} XP ${S.combo>=3?'🔥':''}</span> ${detail||''}`}
  else{S.combo=0;S.h--;$('.fb').innerHTML=`<span style="color:var(--bad)">✘ Chưa đúng.</span> ${detail||''}`}
  S.i++;const hud=document.querySelector('.top');if(hud){hud.children[1].textContent='❤️'.repeat(S.h)+'🖤'.repeat(MAXH-S.h);hud.children[2].textContent=`Combo ×${S.combo} · ${S.xp} XP`}
  setTimeout(()=>{(S.h<=0||S.i>=ROUNDS)?end():next()},ok?900:1700);
}
function choices(correct,list,key){const o=shuf(list.filter(x=>key(x)!==key(correct))).slice(0,3);return shuf(o.concat([correct]))}
function next(){
  if(S.g==='art'){
    const w=shuf(nouns())[0],[art,...rest]=w[1].split(' '),word=rest.join(' ');
    frame(`<div class="sub">Danh từ này giống nào?</div><div class="q">${esc(clean(word))}</div><div class="sub">${esc(w[3])} · ${esc(w[2])}</div>
    <div class="opts">${['der','die','das'].map(a=>`<button class="opt ${a}" data-a="${a}">${a}</button>`).join('')}</div><div class="fb"></div>`);
    app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(S.lock)return;S.lock=1;const ok=b.dataset.a===art;b.classList.add(ok?'ok':'bad');if(!ok)app.querySelector(`.opt[data-a=${art}]`).classList.add('ok');speak(w[1]);answered(ok,`<b>${esc(w[1])}</b>`);setTimeout(()=>S.lock=0,900)});
  } else if(S.g==='listen'||S.g==='trans'){
    const w=shuf(pool())[0],opts=choices(w,pool(),x=>x[1]),L=S.g==='listen';
    frame((L?`<div class="sub">Nghe và chọn nghĩa đúng</div><button class="btn" id="pl">🔊 Nghe lại</button>`:`<div class="sub">Từ tiếng Đức nào có nghĩa là</div><div class="q">${esc(w[3])}</div><div class="sub">${esc(w[2])}</div>`)
      +`<div class="opts">${opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(clean(L?o[3]:o[1]))}</button>`).join('')}</div><div class="fb"></div>`);
    if(L){$('#pl').onclick=()=>speak(clean(w[1]));setTimeout(()=>speak(clean(w[1])),250)}
    app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(S.lock)return;S.lock=1;const ok=opts[+b.dataset.i]===w;b.classList.add(ok?'ok':'bad');if(!ok)app.querySelectorAll('.opt').forEach((x,i)=>{if(opts[i]===w)x.classList.add('ok')});if(!L||ok||1)speak(clean(w[1]));answered(ok,`<b>${esc(w[1])}</b> = ${esc(w[3])}`);setTimeout(()=>S.lock=0,900)});
  } else if(S.g==='write'){
    const w=shuf(pool())[0],ans=DTWrite.clean(w[1]).trim();let hint=0;
    frame(`<div class="sub">Viết bằng tiếng Đức</div><div class="q" style="font-size:26px">${esc(w[3])}</div><div class="sub">${esc(w[2])}</div>
      <div class="wr-mask" id="mk">${esc(DTWrite.mask(ans,0))}</div><div id="wi-box"></div><div id="wb-box"></div>
      <div class="wr-btns"><button type="button" class="btn sec" id="sy">🔊 Nghe</button><button type="button" class="btn sec" id="ht">💡 Gợi ý</button><button type="button" class="btn" id="ck">Kiểm tra</button></div><div class="fb"></div><p class="wr-tip">Gõ nhanh: <kbd>Alt</kbd>+<kbd>a</kbd>/<kbd>o</kbd>/<kbd>u</kbd>/<kbd>s</kbd> hoặc gõ <b>a:</b> <b>o:</b> <b>u:</b> <b>s:</b> ra ä ö ü ß · <kbd>Enter</kbd> kiểm tra</p>`);
    const inp=DTWrite.field();$('#wi-box').appendChild(inp);$('#wb-box').appendChild(DTWrite.bar(inp));inp.focus();
    $('#sy').onclick=()=>{speak(ans);inp.focus()};
    $('#ht').onclick=()=>{hint=Math.min(hint+1,Math.max(1,ans.replace(/ /g,'').length-1));$('#mk').textContent=DTWrite.mask(ans,hint);inp.focus()};
    const go=()=>{if(S.lock)return;const r=DTWrite.check(inp.value,ans);if(r.kind==='empty'){$('.fb').textContent='Bạn chưa viết gì.';return}
      S.lock=1;inp.readOnly=true;speak(ans);answered(r.ok,r.ok?(r.msg||''):`<b>${esc(ans)}</b> ${r.msg||''}`);setTimeout(()=>S.lock=0,900)};
    $('#ck').onclick=go;inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go()}});
  } else if(S.g==='order'){
    const s=shuf(GS.filter(x=>x[0]<=P.upto))[0],words=s[1].replace(/[.!?]$/,'').split(/\s+/),sol=words.join(' ');
    let bank=shuf(words.map((w,i)=>({w,i}))),built=[];
    const draw=()=>{frame(`<div class="sub">Sắp xếp thành câu đúng</div><div class="q" style="font-size:20px">${esc(s[3])}</div><div class="sub">${esc(s[2])}</div>
      <div class="chips" id="bt">${built.map((c,k)=>`<button class="chip" data-k="${k}">${esc(c.w)}</button>`).join('')}</div>
      <div class="chips" style="border:0">${bank.map((c,k)=>`<button class="chip" data-b="${k}">${esc(c.w)}</button>`).join('')}</div>
      <button class="btn" id="ck" ${bank.length?'disabled style="opacity:.4"':''}>Kiểm tra</button><div class="fb"></div>`);
      app.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{built.push(bank.splice(+b.dataset.b,1)[0]);draw()});
      app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{bank.push(built.splice(+b.dataset.k,1)[0]);draw()});
      $('#ck').onclick=()=>{if(bank.length||S.lock)return;S.lock=1;const ok=built.map(c=>c.w).join(' ')===sol;speak(s[1]);answered(ok,`<b>${esc(s[1])}</b>`);setTimeout(()=>S.lock=0,900)}};
    draw();
  }
}
function matchGame(){
  const ws=shuf(pool()).slice(0,6);
  let tiles=shuf(ws.flatMap(w=>[{id:w[1],t:clean(w[1]),de:1},{id:w[1],t:clean(w[3]),de:0}])),sel=null,left=6,miss=0;S.t0=Date.now();
  frame(`<div class="sub">Ghép từ tiếng Đức với nghĩa tiếng Việt</div><div class="grid">${tiles.map((t,i)=>`<button class="tile" data-i="${i}">${esc(t.t)}</button>`).join('')}</div><div class="fb"></div>`);
  document.querySelector('.bar i').style.width='0';
  const el=[...app.querySelectorAll('.tile')];
  el.forEach((b,i)=>b.onclick=()=>{
    const t=tiles[i];if(t.de)speak(t.t);
    if(sel==null){sel=i;b.classList.add('sel');return}
    if(sel===i){b.classList.remove('sel');sel=null;return}
    const a=tiles[sel],ea=el[sel];ea.classList.remove('sel');
    if(a.id===t.id&&a.de!==t.de){ea.classList.add('done');b.classList.add('done');left--;document.querySelector('.bar i').style.width=(6-left)/6*100+'%';if(!left){const sec=(Date.now()-S.t0)/1000;S.xp=Math.max(20,Math.round(90-sec*1.2-miss*8));S.right=6-Math.min(miss,5);S.maxc=0;S.i=ROUNDS;end(true)}}
    else{miss++;[ea,b].forEach(x=>x.classList.add('bad'));setTimeout(()=>[ea,b].forEach(x=>x.classList.remove('bad')),400)}
    sel=null;
  });
}
function end(won){
  const alive=S.h>0,perfect=S.g!=='match'&&S.i>=ROUNDS&&S.right===ROUNDS;
  const bonus=perfect?30:0;S.xp+=bonus;
  P.games++;P.best=Math.max(P.best,S.maxc);if(perfect)P.perfect++;P.stats[S.g]=Math.max(P.stats[S.g]||0,S.xp);
  addXP(S.xp);
  const stars=S.g==='match'?(S.xp>=70?3:S.xp>=45?2:1):(S.right>=ROUNDS?3:S.right>=7?2:S.right>=4?1:0);
  app.innerHTML=`<div class="stage"><div class="big pop">${alive?'🎉':'💔'}</div><h2>${alive?'Hoàn thành!':'Hết mạng rồi'}</h2>
  <div class="q">${'⭐'.repeat(stars)||'💪'}</div><div class="sub">+${S.xp} XP${bonus?' (gồm 30 XP thưởng hoàn hảo 💎)':''} · Combo cao nhất ×${S.maxc}</div>
  <div class="sub">Hôm nay: ${P.today.xp}/${GOAL} XP · Tổng ${P.xp} XP · Cấp ${lvl(P.xp)}</div>
  <button class="btn" id="again">Chơi lại</button><button class="btn sec" id="hm">Về Sân chơi</button></div>`;
  const g=S.g;$('#again').onclick=()=>start(g);$('#hm').onclick=home;
}
if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=()=>{};
home();
})();
