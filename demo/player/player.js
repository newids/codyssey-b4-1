/* 재생기: 기록을 화면 단위(frame)로 펼치고, 앞 화면과 비교해 움직임을 붙인다. */
const $=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion:reduce)');
const TONE={fail:'fail',warn:'warn'},SPEEDS=[1,1.5,2,3,.5,.75],PROGRAMS=DATA.programs;
PROGRAMS.forEach(p=>{p.frames=[];p.chapters.forEach((c,ci)=>{
  c.at=p.frames.length;p.frames.push({c,ci,m:c.cmds[0],mi:0,st:c.cmds[0].steps[0],intro:true});
  c.cmds.forEach((m,mi)=>m.steps.forEach((st,si)=>p.frames.push({c,ci,m,mi,st,first:!si,last:si===m.steps.length-1})));
  c.n=p.frames.length-c.at})});
let P=PROGRAMS[0],i=0,playing=false,timer=0,pace=0,stepMode=false;

/* ---- 앞 위치에서 새 위치로 움직이기(FLIP) ---- */
const box=e=>e.getBoundingClientRect();
const arc=(x,y,lift,op)=>[0,.25,.5,.75,1].map(q=>({transform:`translate(${x*(1-q)}px,${y*(1-q)+lift*4*q*(1-q)}px)`,opacity:Math.min(1,op+q*3)}));
function move(html,scene,st,animate){
  const stage=$('#stage'),same=stage.dataset.scene===scene,old=new Map,bars={};
  stage.querySelectorAll('[data-k]').forEach(e=>old.set(e.dataset.k,{r:box(e),e}));
  stage.querySelectorAll('[data-bar]').forEach(e=>bars[e.dataset.bar]=e.style.width);
  const cmd=box($('#cmd .line'));
  document.querySelectorAll('.ghost').forEach(g=>g.remove());
  stage.dataset.scene=scene;stage.innerHTML=html;
  const at=st.at.map(a=>stage.querySelector(`[data-at="${a[0]}"]`)).filter(Boolean),panes=[...stage.querySelectorAll('.pane')];
  if(at.length)panes.forEach(p=>p.classList.toggle('dim',!at.some(e=>p===e||p.contains(e))));
  if(!animate||calm.matches)return;
  /* 볼 곳 표시가 먼저 도착한 뒤(lead) 물체가 움직인다 */
  const v=Math.min(SPEEDS[pace],2),duration=600/v,delay=320/v,easing='cubic-bezier(.3,.8,.25,1)',go=(e,f)=>e.animate(f,{duration,delay,fill:'backwards',easing});
  const fresh=[...stage.querySelectorAll('[data-k]')].map(e=>({e,r:box(e),k:e.dataset.k})),keys=new Set(fresh.map(f=>f.k));
  for(const{e,r,k}of fresh){
    const o=old.get(k);let from=o?.r;
    if(from){const x=from.left-r.left,y=from.top-r.top;if(Math.abs(x)+Math.abs(y)>1)go(e,arc(x,y,Math.abs(x)>40?-26:0,1));continue}
    const f=e.dataset.from;from=f==='cmd'?cmd:f&&(old.get(f)?.r||fresh.find(n=>n.k===f)?.r);
    if(e.tagName==='TD'||!from)go(e,[{transform:'scale(.6)',opacity:0},{transform:'none',opacity:1}]);
    else go(e,arc(from.left-r.left,from.top-r.top,-50,.15))}
  stage.querySelectorAll('[data-bar]').forEach(e=>{const b=bars[e.dataset.bar]??'0%';if(b!==e.style.width)go(e,[{width:b},{width:e.style.width}])});
  /* 사라진 물체는 복제본이 아래로 빠진다 */
  if(same)for(const[k,{r,e}]of old)if(!keys.has(k)){
    const g=e.cloneNode(true);g.classList.add('ghost');g.style.cssText+=`;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    document.body.append(g);g.animate([{transform:'none',opacity:1},{transform:'translateY(50px) scale(.8)',opacity:0}],{duration,delay,easing:'ease-in',fill:'both'}).onfinish=()=>g.remove()}
}
function spots(f,animate){
  const M=$('main'),m=box(M),pad=5;
  document.querySelectorAll('.spot').forEach((e,j)=>{const a=!f.intro&&f.st.at[j],el=a&&M.querySelector(`[data-at="${a[0]}"]`),was=e.classList.contains('on');
    e.classList.toggle('on',!!el);if(!el)return;
    const r=box(el);if(!was||!animate||calm.matches){e.style.transition='none'}
    Object.assign(e.style,{left:r.left-m.left-pad+'px',top:r.top-m.top-pad+'px',width:r.width+pad*2+'px',height:r.height+pad*2+'px'});
    e.firstChild.textContent=a[1];if(e.style.transition){void e.offsetWidth;e.style.transition=''}})}

/* ---- 터미널 ---- */
const paint=s=>esc(s).replace(/\[OK\]|Agent READY|Welcome to.*|exit=0/g,'<span class="ok">$&</span>').replace(/\[WARNING\]/g,'<span class="warn">$&</span>').replace(/\[FAIL\]|Permission denied|Operation timed out|exit=1/g,'<span class="fail">$&</span>');
const code=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>');
function terminal(f){const{c,m,mi,st}=f,done=f.intro?[]:c.cmds.slice(0,mi);
  $('#log').innerHTML=done.map(d=>`<div>${esc(d.prompt)} <b>${esc(d.line)}</b>\n${esc(d.out.split('\n').slice(-3).join('\n'))}</div>`).join('');
  $('#cmd').classList.toggle('long',m.line.length>70);
  $('#cmd .p').textContent=m.prompt;$('#cmd .line').textContent=m.line;
  const out=$('#out');out.classList.toggle('table',m.out.includes('ALLOW IN'));
  out.innerHTML=f.intro?'':m.out.split('\n').slice(0,st.n).map(paint).join('\n');out.scrollTop=out.scrollHeight;
  $('#src').innerHTML=`<span>출처 <code>${m.src.startsWith('capture/')?'demo/':'docs/evidence/'}${esc(m.src)}</code></span>${m.note?`<b>${m.note}</b>`:''}`}
function answer(){const n=P.frames[i].c.no,q=DATA.questions[n],open=!$('#answer').hidden;
  $('#ans').disabled=!q;$('#ans').setAttribute('aria-expanded',open);if(!open)return;
  $('#answer').innerHTML=q?`<h2>${esc(n)}. ${code(q.q)}</h2>${q.a.map(l=>`<p>${code(l)}</p>`).join('')}${q.check?`<p class="check"><b>직접 확인</b><br>${code(q.check)}</p>`:''}<button data-close>닫기</button>`:'<p>보너스에는 평가 항목 답안이 없습니다.</p><button data-close>닫기</button>'}
const toggleAnswer=on=>{$('#answer').hidden=!on;if(on)play(false);answer();if(!on)$('#ans').focus({preventScroll:true})};

/* ---- 화면 전환 ---- */
function show(n,animate=true){
  i=Math.max(0,Math.min(P.frames.length-1,n));const f=P.frames[i],{c,st}=f;
  $('main').className=f.intro?'':TONE[st.op]||'';
  terminal(f);$('#text').innerHTML=`${icon(st.op)}<span>${esc(st.cap)}</span>`;$('#why').textContent=st.why;
  move(SCENES[c.scene](st.s),c.scene,st,animate&&!f.intro);
  $('#right').scrollTop=0;
  /* 좁은 화면에서는 볼 곳이 화면 밖에 있을 수 있다 */
  if(innerWidth<1000&&!f.intro)$(`#stage [data-at="${st.at[0]?.[0]}"]`)?.scrollIntoView({block:'center'});
  spots(f,animate);
  if(f.first&&animate&&!calm.matches)$('#cmd .line').animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:450,easing:'steps(14)'});
  const it=$('#intro');['평가 항목 '+c.no,c.title,c.desc].forEach((t,j)=>it.children[j].textContent=j||DATA.questions[c.no]?t:c.no);
  if(it.classList.contains('show')!==!!f.intro){it.classList.toggle('show',!!f.intro);
    if(animate&&!calm.matches)it.animate(f.intro?[{clipPath:'inset(0 100% 0 0)',visibility:'visible',opacity:1},{clipPath:'inset(0)',visibility:'visible',opacity:1}]:[{clipPath:'inset(0)',visibility:'visible',opacity:1},{clipPath:'inset(0 0 0 100%)',visibility:'visible',opacity:1}],{duration:420,easing:'ease-in-out'})}
  document.querySelectorAll('#time button').forEach((b,j)=>{const k=P.chapters[j];b.setAttribute('aria-current',j===f.ci);b.querySelector('u').style.width=Math.max(0,Math.min(1,(i-k.at+1)/k.n))*100+'%'});
  $('#count').textContent=`단계 ${i+1} / ${P.frames.length}`;answer();
  if(location.hash!=='#'+c.id)try{history.replaceState(null,'','#'+c.id)}catch{/* 파일로 열면 주소를 바꿀 수 없는 브라우저가 있다 */}
  plan()}
const READ=85; // 1초에 약 12자를 읽는 속도(ms/자)
const dwell=f=>f.intro?1500+(f.c.title.length+f.c.desc.length)*READ:1800+(f.st.cap.length+f.st.why.length)*READ;
function plan(){clearTimeout(timer);if(!playing)return;
  timer=setTimeout(()=>{const f=P.frames[i];if(i>=P.frames.length-1||stepMode&&f.last&&!f.intro)return play(false);show(i+1)},dwell(P.frames[i])/SPEEDS[pace])}
function play(on){playing=on;$('#play').textContent=on?'일시 정지':'재생';if(!on)return clearTimeout(timer);
  $('#answer').hidden=true;answer();
  if(i>=P.frames.length-1)return show(0);if(stepMode&&P.frames[i].last)return show(i+1);plan()}
/** 고른 단계부터 이어서 재생한다. play(true)와 달리 마지막 단계나 멈춤 지점을 건너뛰지 않는다. */
function resume(n){play(false);playing=true;$('#play').textContent='일시 정지';show(n)}
function open(p,n){P=p;
  $('#time').innerHTML=P.chapters.map((c,j)=>`<button data-j="${j}" style="flex-grow:${Math.sqrt(c.n)}" aria-label="${esc(c.label+' '+c.title)}" title="${esc(c.title)}"><i><u></u></i>${esc(c.label)}</button>`).join('');
  document.querySelectorAll('#progs button').forEach((b,j)=>b.setAttribute('aria-pressed',PROGRAMS[j]===P));show(n,false)}
const cmdStart=d=>{const F=P.frames;let n=i+d;while(n>0&&n<F.length-1&&!F[n].first&&!F[n].intro)n+=d;return n};
const manual=n=>{play(false);show(n)};
$('#progs').innerHTML=PROGRAMS.map((p,j)=>`<button data-j="${j}">${esc(p.name)}</button>`).join('');
$('#progs').onclick=e=>{const b=e.target.closest('button');if(b)open(PROGRAMS[b.dataset.j],0)};
$('#time').onclick=e=>{const b=e.target.closest('button');if(b)show(P.chapters[b.dataset.j].at)};
$('#answer').onclick=e=>{if(e.target.closest('[data-close]'))toggleAnswer(false)};
$('#play').onclick=()=>play(!playing);$('#prev').onclick=()=>manual(i-1);$('#next').onclick=()=>manual(i+1);
$('#prevc').onclick=()=>manual(cmdStart(-1));$('#nextc').onclick=()=>resume(cmdStart(1));
$('#step').onclick=e=>{stepMode=!stepMode;e.currentTarget.setAttribute('aria-pressed',stepMode)};
$('#ans').onclick=()=>toggleAnswer($('#answer').hidden);
$('#speed').onclick=e=>{pace=(pace+1)%SPEEDS.length;e.currentTarget.textContent=`속도 ${SPEEDS[pace]}배`;plan()};
$('#fs').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(e=>console.warn('전체 화면을 켤 수 없습니다.',e))};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key,b=e.target.closest?.('button');
  if(k===' '&&!b){e.preventDefault();play(!playing)}else if(k==='Enter'&&!b&&!e.target.closest?.('a'))$('#nextc').click();
  else if(k==='ArrowRight'){e.preventDefault();manual(i+1)}else if(k==='ArrowLeft'){e.preventDefault();manual(i-1)}
  else if(k==='Escape'&&!$('#answer').hidden)toggleAnswer(false);
  else if(e.code==='KeyA'&&!$('#ans').disabled)toggleAnswer($('#answer').hidden)});
const refit=()=>spots(P.frames[i],false);
addEventListener('resize',refit);$('#right').addEventListener('scroll',refit);document.fonts?.ready.then(refit);
function route(){const id=location.hash.slice(1);for(const p of PROGRAMS){const c=p.chapters.find(c=>c.id===id);if(c)return open(p,c.at)}open(PROGRAMS[0],0)}
addEventListener('hashchange',()=>{if(location.hash.slice(1)!==P.frames[i].c.id)route()});
route();if(!calm.matches)play(true);
window.demoPlayer={show:(n,a)=>{play(false);show(n,a)},open:j=>{play(false);open(PROGRAMS[j],0)},seconds:()=>PROGRAMS.map(p=>p.frames.reduce((a,f)=>a+dwell(f),0)/1000),get frames(){return P.frames.length},get at(){return i}};
