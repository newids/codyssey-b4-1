/* 질문 카드, 머리말, 자막과 장면에서 함께 쓰는 부품. 기본 그리기 도구는 ../video/kit.js에 있다.
 * 레시피 이름은 github.com/Vincentwei1021/video-shotcraft(Apache-2.0)의 문서를 가리킨다. */
const QUIZ=DATA.scenes.filter(s=>s.question),GROUP=[...new Set(QUIZ.map(s=>s.id[0]))];
const BODY={},HITS={};           // 항목 번호별 답변 그림과 효과음 [문장 순서, 시차, 종류, 음]
const DARK='#0d1a15',MINT='#7fd9b3',CODE='#dcebe3';
const P=(t,at,d=.45)=>seg(t,at,at+d,out);
const rise=(t,at,fn,dy=22)=>{const p=P(t,at);if(p>0)fade(p,()=>{ctx.save();ctx.translate(0,(1-p)*dy);fn();ctx.restore()})};
const during=(t,a,b,fn,d=.3)=>fade(seg(t,a,a+d)*(1-seg(t,b-d,b)),fn);
/** 폭을 넘는 글자는 화면에서 잘리는 대신 바로 오류를 낸다 */
function label(s,x,y,size,max,color=C.ink,o={}){const w=width(s,size,o);if(w>max)throw new Error('글자가 칸보다 깁니다('+Math.round(w)+' > '+max+'): '+s);text(s,x,y,size,color,o)}
const wrap=(s,size,max,o)=>s.split(' ').reduce((rows,word)=>{const last=rows[rows.length-1],next=last?last+' '+word:word;return last&&width(next,size,o)<=max?[...rows.slice(0,-1),next]:[...rows,word]},[]);
/** 정한 줄 수에 들어가는 가장 큰 글자를 고르고, 마지막 줄에 한 낱말만 남지 않게 줄 길이를 고른다 */
function fitted(s,sizes,max,rows,o={w:600}){for(const size of sizes){const lines=wrap(s,size,max,o);if(lines.length>rows||lines.some(l=>width(l,size,o)>max))continue;
  let m=max,best=lines;while(lines.length>1&&(m-=20)>max*.4){const next=wrap(s,size,m,o);if(next.length>lines.length||next.some(l=>width(l,size,o)>m))break;best=next}return{size,lines:best}}throw new Error('글이 너무 깁니다: '+s)}
const cut=(s,size,max)=>{if(width(s,size,{mono:1})<=max)return s;let n=s.length;while(width(s.slice(0,n)+' …',size,{mono:1})>max)n--;return s.slice(0,n)+' …'};

/** 제목이 붙은 흰 카드 */
function panel(x,y,w,h,title,o={}){card(x,y,w,h,20,o.fill||C.white,o.edge||C.line,o.lw||2);if(title)label(title,x+32,y+42,30,w-64,o.ink||C.ink,{w:700})}
/** 터미널. 원본 줄이 길면 끝에 …를 붙인다. rows: 글자 또는 {s, at, c} */
function term(x,y,w,rows,t=99,o={}){const size=o.size||26,step=size*1.62,h=rows.length*step+40;card(x,y,w,h,16,DARK);
 rows.forEach((r,i)=>{const row=typeof r==='string'?{s:r}:r;if(row.hot)fade(P(t,row.hot,.3),()=>box(x+12,y+20+i*step,w-24,step,8,'#1f4a3a'));fade(row.at===undefined?1:P(t,row.at,.3),()=>text(cut(row.s,size,w-56),x+28,y+20+step*(i+.5)+1,size,row.c||(/^[❯$]/.test(row.s)?C.white:CODE),{mono:1,w:row.w||500}))});return h}
const TONE={ok:[C.tint,C.main],bad:[C.redT,C.red],warn:[C.warnT,C.warn],plain:[C.white,C.ink],dark:[C.main,C.white]};
/** 알약 이름표. 왼쪽 위가 아니라 가운데 좌표를 받는다. */
function pill(s,cx,cy,size=28,tone='ok',o={}){const[bg,ink]=TONE[tone],w=o.width||width(s,size,{w:600,mono:o.mono})+size*1.5,h=size*1.8;box(cx-w/2,cy-h/2,w,h,h/2,bg,tone==='plain'?C.line:ink,2);text(s,cx,cy+1,size,ink,{w:600,a:'center',mono:o.mono});return w}
/** 실제 기록이 아닌 그림과 다른 환경의 기록에는 오른쪽 위에 표시를 붙인다 */
const NOTE={demo:'이해를 돕는 예시',plan:'변경 계획 (구현하지 않음)',box:'컨테이너에서 재현한 기록',idea:'개념 그림'};
function note(kind,x=1820,y=222){const s=NOTE[kind],w=width(s,26,{w:600})+44;pill(s,x-w/2,y,26,'warn',{width:w})}
const source=(s,x,y,o)=>text(s,x,y,26,C.mute,{mono:1,...o});
/** 계정 이름표 */
function person(id,x,y,w=230,tone='plain'){const[bg,ink]=TONE[tone],h=84;card(x-w/2,y-h/2,w,h,16,bg,tone==='plain'?C.main:ink,3);
 ctx.fillStyle=tone==='plain'?C.main:ink;[[y-13,11,0,7],[y+22,19,Math.PI,0]].forEach(([cy,r,a,z])=>{ctx.beginPath();ctx.arc(x-w/2+44,cy,r,a,z);ctx.fill()});text(id,x-w/2+78,y+1,32,ink,{w:700})}
function mark(x,y,r,p,ok=true){if(p<=0)return;const k=snappy(clamp(p*1.3));ctx.beginPath();ctx.arc(x,y,r*k,0,7);ctx.fillStyle=ok?C.main:C.red;ctx.fill();ok?check(x,y,r*.46,clamp(p*1.6-.5),C.white):cross(x,y,r*.34,clamp(p*1.6-.5),C.white)}

/* ---------- 질문 카드: 번호와 질문 전문을 보여 준 뒤 위로 나간다. 답변은 카드가 다 나간 뒤에 그린다. ---------- */
const SHUT=.5;
function askCard(s,t){const n=QUIZ.indexOf(s),{size,lines}=fitted(s.question,[66,60,54,48],1700,3);ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);
 rise(t,.1,()=>{text('항목 '+s.id[0]+'. '+s.group,100,168,42,C.pale,{w:600});text(s.id,92,352,220,C.white,{mono:1,w:600})});
 lines.forEach((l,i)=>rise(t,.3+i*.12,()=>text(l,100,560+i*size*1.42,size,C.white,{w:600})));
 QUIZ.forEach((q,i)=>box(100+i*62+GROUP.indexOf(q.id[0])*30,944,48,12,6,i===n?C.white:i<n?'#4fae88':'#1d5a46'));
 text((n+1)+' / '+QUIZ.length,1820,950,34,C.pale,{mono:1,a:'right'})}
function heading(s){const{size,lines}=fitted(s.question,[34,31,29],1580,2);box(100,62,122,68,16,C.main);text(s.id,161,97,38,C.white,{mono:1,w:600,a:'center'});
 lines.forEach((l,i)=>text(l,252,(lines.length>1?76:97)+i*size*1.36,size,C.ink,{w:600}))}
const lineAt=(s,t)=>s.lines.reduce((k,l,i)=>l.at<=t?i:k,-1);
function subtitle(s,t,color=C.ink){const i=lineAt(s,t);if(i<0)return;const l=s.lines[i],{size}=fitted(l.text,[40,38,36],1720,1);fade(P(t,l.at),()=>text(l.text,W/2,1006,size,color,{w:600,a:'center'}))}
function drawItem(s,t){const a=t-s.q;ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
 if(a>0)fade(seg(a,0,.3)*(1-seg(t,s.dur-.4,s.dur-.05)),()=>{heading(s);BODY[s.id](t,s.lines.map(l=>l.at));box(100,956,1720,100,20,C.white,C.line);subtitle(s,t)});
 if(a<0){const y=-H*seg(t,s.q-SHUT,s.q-.03);ctx.save();ctx.translate(0,y);askCard(s,t);ctx.restore()}}

/* ---------- 소개: 쓰던 말을 지우고 고쳐 쓴다 (typewriter-moves) ---------- */
const FIRST='동작합니다',SECOND='이유까지 답합니다',T0=1,T1=T0+FIRST.length*.13+.55,T2=T1+FIRST.length*.07,T3=T2+SECOND.length*.11;
const typed=t=>t<T1?FIRST.slice(0,Math.max(0,Math.floor((t-T0)/.13))):t<T2?FIRST.slice(0,Math.max(0,FIRST.length-Math.ceil((t-T1)/.07))):SECOND.slice(0,Math.floor((t-T2)/.11));
function drawIntro(s,t){ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);rise(t,.1,()=>{text('B4-1 평가 항목 답변',100,170,44,C.pale,{w:600});text('이 서버는',100,320,116,C.white,{w:700})});
 const now=typed(t);text(now,100,480,116,C.white,{w:700});if(t>.6&&t<T3+1&&(t<T3||Math.floor(t*4)%2===0))box(112+width(now,116,{w:700}),426,9,108,3,C.pale);
 GROUP.forEach((g,i)=>{const mine=QUIZ.filter(q=>q.id[0]===g),x=100+i*438;rise(t,T3-.6+i*.15,()=>{box(x,640,406,196,20,null,C.pale,2);text('항목 '+g,x+32,700,32,C.pale,{w:600});text(mine.length+'개',x+374,700,32,C.white,{w:600,a:'right'});text(mine[0].group,x+32,762,40,C.white,{w:700});mine.forEach((_,k)=>box(x+32+k*42,798,32,10,5,'#4fae88'))})});
 subtitle(s,t,C.white)}

/* ---------- 마무리: 말이 세로로 굴러 멈춘다 (vertical-word-roll-blur-cycle) ---------- */
const WORDS=['코드로','기록으로','이유로'],ROLL=[1.5,2.7],ROLLED=.62;
const rolled=t=>ROLL.reduce((n,a)=>n+(t<=a?0:t>=a+ROLLED?1:settle((t-a)/ROLLED)),0);
function drawOutro(s,t){ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);const at=rolled(t),speed=Math.abs(rolled(t+F)-at)*60;rise(t,.1,()=>text('질문을 받으면',100,170,44,C.pale,{w:600}));
 ctx.save();ctx.beginPath();ctx.rect(80,240,900,320);ctx.clip();WORDS.forEach((w,i)=>{const d=i-at;if(Math.abs(d)<1)blurY(w,100,400+d*170,120,Math.abs(d)<.4?C.white:C.pale,1-Math.abs(d),Math.min(12,speed+7*Math.abs(d)))});ctx.restore();
 const wide=WORDS.map(w=>width(w,120,{w:700})),k=Math.min(1,Math.floor(at)),gap=100+lerp(wide[k],wide[k+1],clamp(at-k))+44;rise(t,.2,()=>text('답합니다',gap,400,120,C.white,{w:700}));
 [['시연 재생기','명령을 한 단계씩 재생'],['가이드 영상','수행 과정 2분 39초'],['GitHub 저장소','스크립트와 증빙']].forEach(([a,b],i)=>rise(t,3+i*.2,()=>{box(100+i*584,660,552,172,20,null,C.pale,2);text(a,136+i*584,728,42,C.white,{w:700});text(b,136+i*584,786,32,C.pale)}));
 fade(P(t,1),()=>text('나레이션은 AI 음성입니다',1820,900,28,C.pale,{a:'right'}));subtitle(s,t,C.white)}
