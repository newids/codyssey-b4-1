/* ---------- 장면 순서 ---------- */
/** 가이드의 단계 장면: 제목, 본문, 오른쪽 랙, 자막을 함께 그린다 */
const step=o=>({...o,draw(t){ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);header(this,t);
 fade(1-seg(t,this.dur-.45,this.dur-.05),()=>this.body(t));const done=this.active<0?5:this.active;rack([0,1,2,3,4].map(i=>i<done?1:i===this.active?seg(t,this.dur-1.7,this.dur-.9):0),this.active,t);caption(this,t)}});
const SCENES=[
{name:'소개',dur:7.6,draw:drawOpen,caps:[[0,'서버 상태를 스스로 점검합니다. B4-1 수행 과정과 결과']]},
step({name:'Step 1',step:'Step 1',title:'SSH와 방화벽',file:'01-ssh-firewall.sh',wipe:1,dur:19.6,active:0,body:drawGate,caps:[[.6,'SSH 포트를 20022로 바꾸고 root 로그인을 막습니다.'],[CONF.wall,'방화벽은 20022와 15034, 두 포트만 엽니다.'],[REQ[0].t,'예전 22번 포트로 오면 방화벽에서 막힙니다.'],[REQ[1].t,'일반 계정은 20022번으로 들어옵니다.'],[REQ[2].t,'root는 방화벽을 지나도 sshd가 거부합니다.'],[REQ[3].t,'앱은 15034번으로 연결을 받습니다.']]}),
step({name:'Step 2',step:'Step 2',title:'계정과 권한',file:'02-users-groups-dirs.sh',dur:20.8,active:1,body:drawAccess,caps:[[.6,'역할이 다른 계정 세 개를 만듭니다.'],[GROUP_AT,'common은 함께 쓰는 그룹, core는 키와 로그를 다루는 그룹입니다.'],[6.8,'test는 공유 폴더에 파일을 만들 수 있습니다.'],[TRY[1].t,'하지만 키 폴더와 로그 폴더는 열 수 없습니다.'],[TRY[3].t,'core에 속한 admin과 dev는 키를 읽습니다.'],[18.4,'필요한 만큼만 권한을 줍니다.']]}),
step({name:'Step 3',step:'Step 3',title:'앱 실행',file:'03-env-keyfile.sh, run-app.sh',dur:15.8,active:2,body:drawBoot,caps:[[.6,'agent-admin 계정으로 앱을 실행합니다.'],[3.9,'앱이 다섯 가지 조건을 차례로 검사합니다.'],[READY,'모두 통과하면 Agent READY가 나옵니다.'],[LISTEN,'앱이 15034 포트에서 연결을 기다립니다.']]}),
step({name:'Step 4',step:'Step 4',title:'monitor.sh',file:'agent-dev:agent-core 750',dur:19,active:3,body:drawMonitor,caps:[[.6,'먼저 앱이 살아 있는지, 포트가 열려 있는지 봅니다.'],[RUN(3),'메모리가 기준 10%를 넘으면 경고만 하고 계속합니다.'],[RUN(4),'측정한 값을 로그에 한 줄 남기고 정상 종료합니다.'],[OFF,'앱을 끄고 다시 실행해 봅니다.'],[OFF+2.4,'장애로 판단해 뒤 단계를 건너뛰고 exit 1로 끝냅니다.']]}),
{name:'둘러보기',wipe:1,light:1,dur:13.4,draw(t){drawTour(t);caption(this,t)},caps:[[.4,'지금까지 만든 서버를 가까이에서 봅니다.'],[2.9,'열린 포트는 둘, 계정은 셋입니다.'],[5.2,'다섯 가지 검사를 통과한 앱이 돌고 있습니다.'],[7.9,'그 상태가 로그에 한 줄씩 쌓입니다.'],[10.6,'이제 이 일을 자동으로 돌립니다.']]},
step({name:'Step 5',step:'Step 5',title:'cron 자동 실행',file:'05-cron.sh',wipe:1,dur:13.4,active:4,body:drawCron,caps:[[.6,'별표 다섯 개는 매분 실행한다는 뜻입니다.'],[3.1,'앞의 두 줄은 직접 실행한 기록입니다.'],[5.5,'그 뒤로는 cron이 1분마다 한 줄씩 쌓습니다.'],[8.8,'65초를 기다렸더니 4줄이 5줄이 됐습니다.']]}),
step({name:'로그 회전',step:'용량 관리',title:'10MB, 10개까지',file:'monitor.sh',dur:12.2,active:-1,body:drawRotate,caps:[[.6,'로그가 끝없이 커지면 디스크가 가득 찹니다.'],[3.4,'10MB가 되면 이름에 날짜를 붙여 보관합니다.'],[7,'가장 오래된 파일은 지웁니다.'],[DROP+1.4,'monitor.log는 보관본까지 최대 10개, 약 100MB입니다.']]}),
{name:'연결',dur:8.6,draw(t){ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);header({step:'연결',title:'하나의 서버',file:''},t);fade(1-seg(t,8.2,8.6),()=>drawHub(t));caption(this,t)},caps:[[.4,'가이드의 다섯 단계를 모두 마쳤습니다.'],[JOIN,'다섯 단계가 이어져 스스로 점검하는 서버가 됩니다.']]},
step({name:'결과',step:'결과',title:'필수 증거 8가지',file:'docs/evidence/',dur:10.8,active:-1,body:drawProofs,caps:[[.6,'미션에서 요구한 증거를 하나씩 확인합니다.'],[PROOF(7)+.5,'여덟 가지를 모두 모았습니다.']]}),
{name:'요약',dur:8.8,draw:drawRelay,caps:VERBS.map((v,i)=>[CUT[i],'이 서버는 '+v+'. '+NOTES[i]])},
{name:'완성',wipe:1,dur:8.6,draw:drawEnd,caps:[[0,'직접 만든 서버 운영 환경. 이제 1분마다 스스로 상태를 남깁니다.']]}].reduce((all,s)=>{const prev=all[all.length-1];return[...all,Object.assign(s,{at:prev?prev.at+prev.dur:0})]},[]);
const LAST=SCENES[SCENES.length-1],DURATION=LAST.at+LAST.dur,WIPE=.7;
/*CUES*/const sceneAt=t=>{let i=0;while(i+1<SCENES.length&&SCENES[i+1].at<=t)i++;return i};
function render(t){t=Math.max(0,Math.min(DURATION-1e-4,t));const i=sceneAt(t),s=SCENES[i],l=t-s.at;ctx.save();s.draw(l);
 // 어두운 화면과 밝은 화면이 만나는 곳만 화면을 밀어 넘긴다
 if(s.wipe&&l<WIPE){const p=ease(l/WIPE),prev=SCENES[i-1];ctx.beginPath();ctx.rect(0,0,W,H*(1-p));ctx.clip();prev.draw(prev.dur-1e-4)}
 ctx.restore()}

/* ---------- 재생 ---------- */
const $=id=>document.getElementById(id),fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
let now=0,playing=false,last=0,said='';
$('track').innerHTML=SCENES.map(s=>'<button style="flex-grow:'+s.dur+'" aria-label="'+s.name+' 장면으로 이동"><i><b></b></i>'+s.name+'</button>').join('');
const bars=[...$('track').children];
function show(){render(now);const i=sceneAt(now);bars.forEach((b,j)=>{b.querySelector('b').style.width=clamp((now-SCENES[j].at)/SCENES[j].dur)*100+'%';b.setAttribute('aria-current',j===i)});$('time').textContent=fmt(now)+' / '+fmt(DURATION);$('play').textContent=playing?'일시 정지':now>=DURATION?'다시 보기':'재생';const c=captionAt(SCENES[i],now-SCENES[i].at);if(c&&c[1]!==said)$('live').textContent=said=c[1]}
function tick(ts){if(!playing)return;now=Math.min(DURATION,now+Math.min(.1,(ts-last)/1000));last=ts;if(now>=DURATION)playing=false;show();if(playing)requestAnimationFrame(tick)}
function toggle(on=!playing){if(on&&now>=DURATION)now=0;playing=on;last=performance.now();show();if(on)requestAnimationFrame(tick)}
/** 장면의 첫 화면은 비어 있으므로 옮긴 뒤 바로 재생한다 */
function go(t){now=Math.max(0,Math.min(DURATION,t));toggle(true)}
const jump=d=>{const i=sceneAt(now);go(d<0&&now-SCENES[i].at>1.5?SCENES[i].at:SCENES[Math.max(0,Math.min(SCENES.length-1,i+d))].at)};
const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
bars.forEach((b,i)=>b.onclick=()=>go(SCENES[i].at));
$('play').onclick=()=>toggle();cv.onclick=()=>toggle();$('prev').onclick=()=>jump(-1);$('next').onclick=()=>jump(1);$('full').onclick=full;
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}else if(e.key==='ArrowLeft')jump(-1);else if(e.key==='ArrowRight')jump(1)});
/** 캔버스는 글꼴을 스스로 불러오지 않으므로 화면에 쓰는 글자를 모두 미리 불러온다 */
const GLYPHS=[...new Set(document.scripts[0].textContent+DRAFT.join('')+FINAL.join(''))].join('');
const fontsReady=Promise.race([Promise.all([400,500,600,700].map(w=>document.fonts.load(w+' 40px "IBM Plex Sans KR"',GLYPHS)).concat([400,500,600].map(w=>document.fonts.load(w+' 40px "IBM Plex Mono"',GLYPHS)))).catch(()=>{}),new Promise(r=>setTimeout(r,4000))]);
window.film={duration:DURATION,scenes:SCENES,cues:CUES,finale:FINALE,render,ready:fontsReady,width};
show();fontsReady.then(()=>{show();if(!/still/.test(location.hash)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle(true)});
