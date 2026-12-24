/* ---------- 오른쪽 서버 랙: 단계를 마칠 때마다 한 칸씩 켜진다 ---------- */
const PARTS=['SSH와 방화벽','계정과 권한','앱 실행','monitor.sh','cron'];
const RACK={x:1560,y:250,w:270,h:110,gap:16};
const unit=i=>({x:RACK.x,y:RACK.y+i*(RACK.h+RACK.gap),w:RACK.w,h:RACK.h});
function lamp(x,y,color,glow=0){if(glow>0){const g=ctx.createRadialGradient(x,y,0,x,y,34);g.addColorStop(0,'rgba(70,200,145,'+.55*glow+')');g.addColorStop(1,'rgba(70,200,145,0)');ctx.fillStyle=g;ctx.fillRect(x-34,y-34,68,68)}ctx.beginPath();ctx.arc(x,y,8,0,7);ctx.fillStyle=color;ctx.fill()}
/** fill: 칸마다 완성된 정도(0~1), active: 지금 만드는 칸 */
function rack(fill,active,t,o={}){const h=5*RACK.h+4*RACK.gap;box(RACK.x-22,RACK.y-22,RACK.w+44,h+44,22,null,o.dark?C.pale:C.line,2);
 PARTS.forEach((name,i)=>{const s=unit(i),f=fill[i]||0,on=f>=1,live=i===active,edge=o.dark?C.pale:live?C.main:C.line;
  box(s.x,s.y,s.w,s.h,12,o.dark?null:C.white,edge,live?4:2);
  if(f>0){ctx.save();ctx.beginPath();ctx.rect(s.x-2,s.y+s.h*(1-f)-2,s.w+4,s.h*f+4);ctx.clip();box(s.x,s.y,s.w,s.h,12,o.dark?C.white:C.main);ctx.restore()}
  const ink=f>.5?(o.dark?C.deep:C.white):o.dark?C.pale:live?C.main:C.mute;text(name,s.x+24,s.y+s.h/2-14,28,ink,{w:600});
  for(let k=0;k<6;k++)line(s.x+24+k*17,s.y+s.h-28,s.x+34+k*17,s.y+s.h-28,ink,4);
  lamp(s.x+s.w-30,s.y+s.h-28,on?'#46c891':ink,on?.6+.4*Math.sin(t*3+i):0)})}
function header(sc,t){const p=seg(t,.1,.8,out);ctx.save();ctx.beginPath();ctx.rect(80,60,1760,130);ctx.clip();ctx.translate(0,(1-p)*130);
 text(sc.step,100,128,40,C.main,{w:600});const x=100+width(sc.step,40,{w:600})+28;text(sc.title,x,124,64,C.ink,{w:700});
 text(sc.file,x+width(sc.title,64,{w:700})+32,130,30,C.mute,{mono:1});ctx.restore()}
function captionAt(sc,t){let c=null;for(const x of sc.caps)if(x[0]<=t)c=x;return c}
function caption(sc,t){const c=captionAt(sc,t);if(!c)return;const p=seg(t,c[0],c[0]+.45,out);fade(p*(1-seg(t,sc.dur-.4,sc.dur)),()=>text(c[1],100,994+(1-p)*18,38,sc.light?C.white:C.ink,{w:500}))}
/** 떠 있는 카드. 그림자가 있어 배경과 떨어져 보인다. */
function card(x,y,w,h,r,fill,stroke,lw=2,lift=1){ctx.save();ctx.shadowColor='rgba(6,45,33,'+.14*lift+')';ctx.shadowBlur=26*lift;ctx.shadowOffsetY=9*lift;box(x,y,w,h,r,fill);ctx.restore();if(stroke)box(x,y,w,h,r,null,stroke,lw)}
function cross(x,y,r,p,color){if(p<=0)return;const a=clamp(p*2),b=clamp(p*2-1);ctx.lineCap='round';line(x-r,y-r,x-r+2*r*a,y-r+2*r*a,color,r*.4);if(b>0)line(x+r,y-r,x+r-2*r*b,y-r+2*r*b,color,r*.4);ctx.lineCap='butt'}
const bang=(x,y,r,color)=>{line(x,y-r,x,y+r*.25,color,r*.4);ctx.beginPath();ctx.arc(x,y+r*.85,r*.24,0,7);ctx.fillStyle=color;ctx.fill()};
/** 결과 이름표: 상태마다 색과 아이콘이 함께 바뀐다 */
const LOOK={ok:[C.tint,C.main],fail:[C.redT,C.red],warn:[C.warnT,C.warn]};
function badge(s,cx,cy,size,kind,p){if(p<=0)return;const[bgc,fg]=LOOK[kind],w=width(s,size,{w:600})+size*2.6,h=size*1.9,k=lerp(.7,1,snappy(clamp(p)));fade(p*3,()=>{ctx.save();ctx.translate(cx,cy);ctx.scale(k,k);box(-w/2,-h/2,w,h,h/2,bgc,fg,2.5);const ix=-w/2+size*1.05;
 if(kind==='ok')check(ix,-size*.08,size*.34,clamp(p*1.6-.4),fg);else if(kind==='fail')cross(ix,0,size*.26,clamp(p*1.6-.4),fg);else bang(ix,-size*.05,size*.36,fg);text(s,-w/2+size*1.75,2,size,fg,{w:600});ctx.restore()})}

/* ---------- Step 1. SSH와 방화벽: 요청마다 어디까지 가는지 보여 준다 ---------- */
// 설정 두 줄이 바뀌는 시각과 벽이 서기 시작하는 시각
const CONF={port:1.6,root:3.1,wall:5.1};
const WALL={x:700,y:240,w:110,h:680},HOST={x:1060,y:240,w:420,h:680};
const REQ=[{t:7.1,y:340,who:'ubuntu',port:22,stop:'wall',say:DATA.timeout},{t:10,y:500,who:'ubuntu',port:20022,say:'접속 성공'},
 {t:12.2,y:620,who:'root',port:20022,stop:'host',say:'Permission denied'},{t:15.2,y:820,who:'앱 사용자',port:15034,say:'연결 허용'}];
// 벽에서 비워 둔 문: 허용한 포트마다 하나
const DOORS=[{port:20022,y:440,h:240},{port:15034,y:760,h:120}];
function drawGate(t){
 fade(seg(t,CONF.wall,CONF.wall+.4),()=>{card(HOST.x,HOST.y,HOST.w,HOST.h,24,C.white,C.line);text('서버',HOST.x+32,HOST.y+46,32,C.ink,{w:700});text('바깥',100,HOST.y+46,32,C.ink,{w:700});text('방화벽',WALL.x+WALL.w/2,WALL.y-26,32,C.ink,{w:700,a:'center'})});
 // 설정 두 줄이 옛 값에서 새 값으로 굴러 바뀐다
 const conf=1-seg(t,CONF.wall-.4,CONF.wall),roll=(from,to,x,y,p)=>{ctx.save();ctx.beginPath();ctx.rect(x-10,y-34,300,68);ctx.clip();text(from,x,y-p*66,42,C.mute,{mono:1,w:600});text(to,x,y+66-p*66,42,C.main,{mono:1,w:600});ctx.restore()};
 fade(seg(t,.8,1.2)*conf,()=>{card(130,420,1320,250,24,C.white,C.main,3);text('/etc/ssh/sshd_config',176,468,28,C.mute,{mono:1});
  text('Port',176,540,42,C.ink,{mono:1,w:600});roll('22','20022',760,540,seg(t,CONF.port,CONF.port+.55));text('PermitRootLogin',176,614,42,C.ink,{mono:1,w:600});roll('기본값','no',760,614,seg(t,CONF.root,CONF.root+.55))});
 // 벽돌이 아래부터 쌓이고, 허용한 포트 자리만 비어 있다
 const n=17,bh=WALL.h/n;
 ctx.save();ctx.beginPath();ctx.rect(WALL.x,WALL.y,WALL.w,WALL.h);ctx.clip();
 for(let i=0;i<n;i++){const y=WALL.y+WALL.h-(i+1)*bh,p=seg(t,CONF.wall+i*.045,CONF.wall+.35+i*.045,fall);if(p<=0||DOORS.some(d=>y+bh>d.y+1&&y<d.y+d.h-1))continue;
  fade(p*2,()=>{const oy=(1-p)*-160,off=i%2?.62:.38;box(WALL.x+2,y+oy+2,WALL.w*off-4,bh-4,5,C.deep);box(WALL.x+WALL.w*off+2,y+oy+2,WALL.w*(1-off)-4,bh-4,5,C.deep)})}ctx.restore();
 fade(seg(t,CONF.wall+1,CONF.wall+1.4),()=>DOORS.forEach(d=>{box(WALL.x+2,d.y+4,WALL.w-4,d.h-8,8,C.tint,C.main,3);text(d.port+' 허용',WALL.x+WALL.w+16,d.y+18,26,C.main,{w:600})}));
 REQ.forEach(r=>{const a=t-r.t;if(a<0)return;const w=250,x0=100,end=r.stop==='wall'?WALL.x-w-10:HOST.x+(r.stop==='host'?-w*.62:36),p=seg(a,.25,r.stop==='wall'?.85:1.35,r.stop==='wall'?fall:ease),hit=r.stop?pulse(a,r.stop==='wall'?.85:1.35,(r.stop==='wall'?.85:1.35)+.07,(r.stop==='wall'?.85:1.35)+.3):0,done=a>(r.stop==='wall'?.85:1.35),x=lerp(x0,end,p)-hit*26;
  fade(seg(a,0,.25),()=>{line(x0+w/2,r.y,x+w/2,r.y,C.line,4,[4,10]);card(x,r.y-42,w,84,42,done?(r.stop?C.redT:C.main):C.white,done&&r.stop?C.red:C.main,3);
   const ink=done?(r.stop?C.red:C.white):C.ink;text(r.who,x+w/2,r.y-14,26,ink,{w:600,a:'center'});text(':'+r.port,x+w/2,r.y+18,26,ink,{mono:1,w:600,a:'center'})});
  const bx=HOST.x+258;
  if(r.stop)badge(r.say,r.stop==='wall'?WALL.x-w-10-170:bx,r.y,r.stop==='wall'?21:22,'fail',seg(a,1.4,1.75,x=>x));else if(done)fade(seg(a,1.45,1.8),()=>{check(HOST.x+w+70,r.y,13,seg(a,1.45,1.8),C.main)})});
}

/* ---------- Step 2. 계정과 권한: 이름표가 책상에서 떠올라 폴더로 간다 (element-body-moves) ---------- */
const DESK=96,FOLDER=[{id:'upload_files',group:'common',x:130},{id:'api_keys',group:'core',x:580},{id:'로그 폴더',group:'core',x:1030}].map(f=>({...f,y:300,w:400,h:250}));
const PERSON=[{id:'admin',groups:['common','core'],x:180},{id:'dev',groups:['common','core'],x:660},{id:'test',groups:['common'],x:1140}].map(p=>({...p,y:690,w:260,h:130}));
// 그룹 이름표가 붙는 시각, 계정마다 폴더를 여는 시각
const GROUP_AT=2.8,TRY_AT=[7.2,10.2,12.2,14.4,16.4];
const TRY=[[2,0,1],[2,1,0],[2,2,0],[0,1,1],[1,1,1]].map(([who,to,ok],i)=>({who,to,ok,t:TRY_AT[i]}));
const GROUP={common:[C.tint,C.main],core:[C.main,C.white]};
function drawAccess(t){view({px:810,py:560,sx:810,sy:575,rx:lerp(27,19,seg(t,0,20,x=>x)),d:2100},()=>{
 fade(seg(t,.1,.6),()=>{shadow(outline(70,250,1420,640,34),30,.12);box(70,250,1420,640,34,'#dfebe5',C.line)});
 FOLDER.forEach((f,i)=>fade(seg(t,.4+i*.12,.8+i*.12),()=>{const tries=TRY.filter(q=>q.to===i),now=tries.find(q=>t>q.t+.75&&t<q.t+1.6);
  box(f.x+18,f.y-24,150,40,10,C.white,C.line);box(f.x,f.y,f.w,f.h,16,C.white,now?(now.ok?C.main:C.red):C.line,now?5:2);text(f.id,f.x+28,f.y+44,i<2?28:32,C.ink,{mono:i<2,w:600});
  const[b,c]=GROUP[f.group];box(f.x+f.w-136,f.y+24,112,40,20,b);text(f.group,f.x+f.w-80,f.y+45,24,c,{a:'center',w:600});
  tries.filter(q=>t>q.t+.85).forEach((q,k)=>{const y=f.y+134+Math.floor(k/2)*62,x=f.x+28+(k%2)*180,col=q.ok?C.main:C.red;box(x,y-24,166,48,24,q.ok?C.tint:C.redT);fade(seg(t,q.t+.85,q.t+1.1),()=>{text(PERSON[q.who].id,x+20,y+1,25,col,{mono:1,w:600});text(q.ok?'성공':'거부',x+146,y+1,22,col,{a:'right',w:600})})})}));
 const bodies=PERSON.map((p,i)=>{const q=TRY.find(q=>q.who===i&&t>=q.t&&t<q.t+2),a=q?t-q.t:0,go=q?(a<1.2?seg(a,.2,.75):1-seg(a,1.25,1.75)):0,up=q?Math.min(seg(a,0,.28,out),1-fall(clamp((a-1.6)/.22))):0,bump=q&&!q.ok?pulse(a,.72,.78,1):0,f=q&&FOLDER[q.to];
  return{...p,x:q?lerp(p.x,f.x+70,go):p.x,y:q?lerp(p.y,f.y+78+(q.ok?0:60),go)+bump*46:p.y,z:up*DESK,bad:q&&!q.ok&&a>.75,hot:up>.02,in:seg(t,1+i*.15,1.4+i*.15)}}).sort((a,b)=>a.z-b.z);
 bodies.forEach(p=>fade(p.in,()=>ground(p.x,p.y,p.w,p.h,16,p.z+(1-p.in)*60,DESK)));
 bodies.forEach(p=>raise(p.z+(1-fall(p.in))*120,()=>fade(p.in,()=>{const k=1+.05*p.z/DESK,w=p.w*k,h=p.h*k,x=p.x-(w-p.w)/2,y=p.y-(h-p.h)/2;box(x,y,w,h,16,p.bad?C.redT:C.white,p.bad?C.red:C.main,p.hot?5:3);
  text('agent-'+p.id,x+w/2,y+h*.32,30*k,p.bad?C.red:C.ink,{mono:1,w:600,a:'center'});p.groups.forEach((g,j)=>{const s=seg(t,GROUP_AT+j*.8,GROUP_AT+.3+j*.8,out);fade(s,()=>{const[b,c]=GROUP[g],gw=108,gx=x+w/2-(p.groups.length*(gw+8)-8)/2+j*(gw+8);box(gx,y+h*.58,gw,38,19,b);text(g,gx+gw/2,y+h*.58+20,23,c,{a:'center',w:600})})})})));
 })}

/* ---------- Step 3. 앱 실행: 유리 입력창에 명령을 치고 다섯 검사를 지난다 (glass-pill-dictation-typing) ---------- */
const APP='./agent-app-linux-arm64',PILL_POP=.5,PILL_END=3.1,BOOT=i=>4+i*1.15,READY=BOOT(5)+.2,LISTEN=READY+3.1;
const BOOTNAME=['실행 계정','환경 변수','키 파일','포트','로그 폴더'];
/** 쓰기 시작하면 입력창의 빛이 글자에 자리를 내주며 꺼진다 */
function pill(t,cx,cy,typed){const p=seg(t,PILL_POP,PILL_POP+20*F,snappy),glow=1-seg(t,PILL_POP+10*F,PILL_END-.1),w=1240,h=124,k=lerp(1.25,1,p);
 fade(seg(t,PILL_POP,PILL_POP+2*F,x=>x),()=>{ctx.save();ctx.translate(cx,cy);ctx.scale(k,k);
  const sun=ctx.createRadialGradient(330,0,0,330,0,440);sun.addColorStop(0,'rgba(60,190,135,'+.6*glow+')');sun.addColorStop(1,'rgba(60,190,135,0)');ctx.save();ctx.scale(1,.42);ctx.fillStyle=sun;ctx.fillRect(-140,-450,940,900);ctx.restore();
  card(-w/2,-h/2,w,h,62,'#f9fcfa',null,2,1.6);const g=ctx.createLinearGradient(-w/2,0,w/2,0);[[0,0],[.38,.14],[.78,.55],[1,.95]].forEach(([x,a])=>g.addColorStop(x,'rgba(52,170,120,'+a*glow+')'));
  box(-w/2,-h/2,w,h,62,g);box(-w/2,-h/2,w,h,62,null,mix(C.line,C.white,glow),2.5);
  const bx=w/2-64,tone=mix(C.mute,C.white,glow);ctx.beginPath();ctx.arc(bx,0,44,0,7);ctx.fillStyle='rgba(10,107,78,'+glow+')';ctx.fill();ctx.strokeStyle=mix(C.line,C.main,glow);ctx.lineWidth=2.5;ctx.stroke();
  line(bx+16,-17,bx+16,8,tone,5);arrow(bx+18,8,bx-20,8,tone,5,13);
  const n=Math.floor(typed.length*clamp((t-PILL_POP-.3)/(PILL_END-PILL_POP-.4))+1e-6),x=-w/2+58;text(typed.slice(0,n),x,2,48,C.ink,{mono:1,w:600});if(t<PILL_END+.1)box(x+width(typed.slice(0,n),48,{mono:1,w:600})+5,-30,5,60,2,C.main);ctx.restore()})}
function drawBoot(t){pill(t,770,310,APP);
 DATA.boot.forEach((c,i)=>{const a=t-BOOT(i),y=432+i*88,p=seg(t,3.3+i*.08,3.7+i*.08,out),on=seg(a,.35,.6);fade(p,()=>{const now=a>0&&a<.6;box(150,y+(1-p)*40,1240,76,14,on?C.tint:C.white,now||on?C.main:C.line,now?4:2);
  text((i+1)+'/5',182,y+40,28,on?C.main:C.mute,{mono:1,w:600});text(BOOTNAME[i],262,y+40,32,C.ink,{w:700});fade(on,()=>text(c.detail,470,y+40,25,C.mute,{mono:1}));
  if(now&&a<.4)box(262,y+66,1100*seg(a,0,.35,x=>x),4,2,C.main);const k=lerp(1.5,1,snappy(on));if(on>0)fade(on,()=>{ctx.save();ctx.translate(1312,y+38);ctx.scale(k,k);box(-62,-24,124,48,24,C.main);check(-34,0,9,seg(a,.45,.75));text('OK',14,2,27,C.white,{mono:1,w:600,a:'center'});ctx.restore()})})});
 const r=seg(t,READY,READY+.4,snappy);fade(r,()=>{const s='Agent READY';text(s,150+(1-r)*-40,912,46,C.main,{mono:1,w:600})});fade(seg(t,LISTEN,LISTEN+.4),()=>text('0.0.0.0:15034 LISTEN',1390,912,34,C.ink,{mono:1,w:600,a:'right'}))}

/* ---------- Step 4. monitor.sh: 정상일 때와 앱이 꺼졌을 때 ---------- */
const NODES=['프로세스','포트','방화벽','자원 수집','로그 기록'],RUN=i=>[1.2,2.4,3.6,5,8.4][i],OFF=12.2,GAUGE=[['CPU','cpu',20],['메모리','mem',10],['디스크','disk',80]];
const nodeX=i=>100+i*284;
function drawMonitor(t){const bad=t>=OFF,u=t-OFF,run=DATA.run;
 const state=i=>bad?(i===0?(u>1.1?'fail':'run'):u>2?'skip':'wait'):t<RUN(i)?'wait':t<RUN(i)+.45?'run':i===3?'warn':'ok';
 NODES.forEach((n,i)=>{const s=state(i),x=nodeX(i),look={wait:[C.white,C.line,C.mute],run:[C.white,C.main,C.main],ok:[C.main,C.main,C.white],warn:[C.warnT,C.warn,C.warn],fail:[C.redT,C.red,C.red],skip:[null,C.line,C.mute]}[s],p=seg(t,.2+i*.08,.6+i*.08,out);
  if(i<4){const f=bad?0:seg(t,RUN(i)+.6,RUN(i)+1.1);line(x+240,330,x+284,330,C.line,5);if(f)line(x+240,330,x+240+44*f,330,C.main,5)}
  fade(p*(s==='skip'?.55:1),()=>{const kick=s==='fail'?Math.sin(u*60)*8*(1-seg(u,1.1,1.5)):0;box(x+kick,240,240,180,20,look[0],look[1],s==='run'?5:3,s==='skip'?[10,8]:null);text(n,x+120+kick,372,31,look[2],{w:700,a:'center'});
   const cx=x+120+kick,cy=302,q=bad?seg(u,1.1,1.4):seg(t,RUN(i)+.45,RUN(i)+.75);if(s==='ok')check(cx,cy-3,21,q);else if(s==='fail')cross(cx,cy,17,q,C.red);else if(s==='warn')bang(cx,cy,24,C.warn);else if(s==='run'){ctx.beginPath();ctx.arc(cx,cy,20,t*7,t*7+4.4);ctx.strokeStyle=C.main;ctx.lineWidth=6;ctx.stroke()}else line(cx-14,cy,cx+14,cy,C.line,6)})});
 // 위: 정상 실행의 측정값
 fade(seg(t,.8,1.2)*(1-seg(t,OFF-.5,OFF)),()=>{card(100,470,900,370,22,C.white,C.line);text('자원 사용률',136,516,30,C.ink,{w:700});GAUGE.forEach(([n,k,lim],i)=>{const y=588+i*88,v=run[k]*seg(t,RUN(3)+.1,RUN(3)+.9,out),over=v>lim;text(n,136,y,30,C.ink,{w:600});box(268,y-16,540,32,16,C.bg,C.line);if(v>.1)box(268,y-16,Math.max(32,5.4*v),32,16,over?C.warn:C.main);line(268+5.4*lim,y-26,268+5.4*lim,y+26,C.ink,4);text('기준 '+lim+'%',268+5.4*lim+(lim>50?-12:12),y+34,20,C.mute,{a:lim>50?'right':'left'});if(t>RUN(3)+.1)text(v.toFixed(k==='disk'?0:1)+'%',968,y,36,over?C.warn:C.ink,{mono:1,w:600,a:'right'})});
  card(1030,470,450,370,22,C.white,C.line);text('종료 번호',1066,516,30,C.ink,{w:700});badge('메모리 기준 초과',1255,600,27,'warn',seg(t,RUN(3)+1,RUN(3)+1.4,x=>x));fade(seg(t,RUN(4)+.8,RUN(4)+1.1),()=>text('exit 0',1255,720,88,C.main,{mono:1,w:600,a:'center'}))});
 fade(seg(t,RUN(4)+.3,RUN(4)+.6)*(1-seg(t,OFF-.5,OFF)),()=>{const s=run.line,n=Math.floor(s.length*clamp((t-RUN(4)-.3)/.9));box(100,866,1380,74,14,C.ink);text(s.slice(0,n),132,904,33,'#a8e6c8',{mono:1,w:500})});
 // 아래: 앱이 꺼진 뒤 다시 실행
 fade(seg(t,OFF,OFF+.4),()=>{card(100,470,1380,370,22,C.ink);const L=(s,y,c,a)=>u>a&&text(s,144,y,32,c,{mono:1,w:500});L('$ sudo scripts/monitor.sh ; echo exit=$?',530,C.white,.3);L("  Checking process 'agent_app.py|agent-app-linux'... [FAIL]",600,'#ff9aa1',1.1);L(DATA.fail,656,'#ff9aa1',1.5);const k=lerp(1.4,1,seg(u,2,2.3,snappy));fade(seg(u,2,2.15),()=>{ctx.save();ctx.translate(144,760);ctx.scale(k,k);text('exit=1',0,0,80,'#ff9aa1',{mono:1,w:600});ctx.restore()})})}
