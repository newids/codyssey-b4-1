/* ---------- 항목 3. 원리 이해 ---------- */
BODY['3-1']=(t,b)=>{note('idea');
 during(t,b[0]-.2,b[2],()=>{panel(1180,260,640,560,'서버');[['22',470],['20022',650]].forEach(([p,y],i)=>{const shut=t>=b[1]+.4;const open=i?shut:!shut;box(1150,y-50,60,100,10,open?C.main:C.deep);text(p,1250,y,46,open?C.main:C.mute,{mono:1,w:600});text(open?'SSH':'닫힘',1770,y,34,open?C.main:C.mute,{w:600,a:'right'})});
  for(let i=0;i<6;i++){const y0=310+i*88,p=((t-b[0])*.55+i*.27)%1,q=clamp(t-b[0]-.1*i);if(t<b[0])break;const stop=t>=b[1]+.4&&i!==4;const ty=!stop&&t>=b[1]+.4?650:470;fade(q,()=>{pill('봇',170,y0,30,'bad',{width:110});ctx.save();ctx.globalAlpha*=Math.sin(Math.PI*p);const x=lerp(240,1130,p),y=lerp(y0,ty,p);ctx.beginPath();ctx.arc(x,y,12,0,7);ctx.fillStyle=C.red;ctx.fill();ctx.restore()})}
  if(t<b[1])rise(t,b[0]+1,()=>label('인터넷 전체를 돌며 22번에 비밀번호를 대입',100,874,34,1000,C.red,{w:600}));
  else rise(t,b[1]+.8,()=>label('22번만 노리는 시도는 걸러지고, 포트 스캔으로 찾아온 봇은 남는다',100,874,34,1500,C.warn,{w:600}))});
 // 공격자가 넘어야 할 단계를 나란히 센다
 rise(t,b[2],()=>{panel(100,260,840,630,'root 접속을 허용하면',{edge:C.red});[['계정 이름','root (이미 알려짐)',0],['비밀번호','뚫어야 함',1]].forEach(([a,d,need],i)=>rise(t,b[2]+.4+i*.7,()=>{box(136,340+i*130,768,108,16,need?C.redT:C.bg,need?C.red:C.line,2);text(a,170,394+i*130,36,C.ink,{w:700});text(d,870,394+i*130,30,need?C.red:C.mute,{w:600,a:'right'})}));rise(t,b[2]+2,()=>{box(136,760,768,96,16,C.red);text('서버 전체 장악',520,809,42,C.white,{w:700,a:'center'})})});
 rise(t,b[3]-.1,()=>{panel(980,260,840,630,'root 접속을 막으면',{edge:C.main,lw:3});['일반 계정 이름 알아내기','그 계정의 비밀번호','sudo 권한'].forEach((a,i)=>rise(t,b[3]+.3+i*.6,()=>{box(1016,340+i*130,768,108,16,C.tint,C.main,2);text((i+1)+'. '+a,1050,394+i*130,36,C.main,{w:700})}));rise(t,b[3]+2.2,()=>{box(1016,760,768,96,16,C.main);text('sudo 사용 기록도 남는다',1400,809,40,C.white,{w:700,a:'center'})})})};
HITS['3-1']=[[0,.2,'pop',0],[0,.8,'pop',1],[0,1.4,'pop',2],[1,.4,'thud',1],[2,.4,'blip',1],[2,1.1,'error'],[2,2,'drop'],[3,.3,'blip',2],[3,.9,'blip',3],[3,1.5,'blip',4],[3,2.2,'ok']];

/* 가운데 계정에서 닿을 수 있는 자원으로 선이 뻗는다 (integration-hub-map) */
BODY['3-2']=(t,b)=>{const res=[['upload_files','agent-common',330,1],['api_keys','agent-core',530,0],['로그 디렉토리','agent-core',730,0]],who=[['admin',330],['dev',530],['test',730]];
 const hacked=t>=b[2]+.2;
 if(t<b[3]){note('idea',1820,206);who.forEach(([id,y],i)=>rise(t,b[0]-.1+i*.15,()=>person(id,270,y,290,id==='test'&&hacked?'bad':'plain')));
  res.forEach(([n,g,y],i)=>rise(t,b[0]+.4+i*.15,()=>{const hit=hacked&&i===0,safe=hacked&&i>0;card(1160,y-72,660,144,20,hit?C.redT:safe?C.tint:C.white,hit?C.red:C.main,hacked?3:2);label(n,1200,y-20,38,420,hit?C.red:C.ink,{mono:i<2,w:700});label(g+(i?' 그룹만':' 그룹'),1200,y+32,28,420,C.mute);if(hacked)rise(t,b[2]+1.2,()=>text(hit?'피해 범위':'접근 불가',1780,y,32,hit?C.red:C.main,{w:700,a:'right'}),0)}));
  who.forEach(([id,y],i)=>res.forEach(([n,g,ry,all],k)=>{const ok=i<2||all,at=k===0?b[0]+1+i*.2:b[1]+.3+(i*2+k)*.18;if(!ok)return;const c=curve([420,y],[760,y],[820,ry],[1150,ry]);const red=hacked&&i===2;fade(hacked&&!red?.35:1,()=>strokePath(c,seg(t,at,at+.6),red?C.red:C.main,red?7:4))}));
  if(hacked)[530,730].forEach((y,k)=>{const c=curve([420,730],[760,730],[820,y],[1080,y]),p=seg(t,b[2]+.6,b[2]+1.2);strokePath(c,p,C.red,4,[4,14]);cross(1104,y,16,P(t,b[2]+1.2),C.red)})}
 rise(t,b[3],()=>{panel(100,210,820,430,'getfacl /var/log/agent-app');DATA.acl.forEach((s,i)=>rise(t,b[3]+.3+i*.45,()=>{const tone=i===0?'flags':'';label(s,140,310+i*82,36,740,i<3?C.main:C.red,{mono:1,w:600})}));
  panel(980,210,840,430,'새 파일이 생기면');[['setgid (-s-)','파일의 그룹이 agent-core로 정해진다'],['default ACL','agent-core의 권한이 그대로 붙는다'],['other::---','그 밖의 계정은 열 수 없다']].forEach(([a,d],i)=>rise(t,b[3]+.6+i*.6,()=>{label(a,1020,304+i*112,34,760,C.main,{mono:1,w:600});label(d,1020,350+i*112,30,760,C.ink)}));
  term(100,690,1720,[{s:DATA.keyline,at:b[3]+2.2,w:600}],t,{size:34});fade(P(t,b[3]+2.4),()=>source('실제로 만든 키 파일: 소유자와 agent-core만 읽고 쓴다',100,820,{mono:0}))})};
HITS['3-2']=[[0,1,'pop',0],[0,1.2,'pop',1],[0,1.4,'pop',2],[1,.5,'blip',1],[1,.9,'blip',2],[1,1.2,'blip',3],[2,.2,'warn'],[2,1.2,'thud',0],[3,.3,'pop',1],[3,.9,'pop',2],[3,1.5,'pop',3],[3,2.2,'ok']];

BODY['3-3']=(t,b)=>{const rows=[['장애',b[0],['프로세스 종료','포트 닫힘'],'bad'],['경고',b[1],['방화벽 비활성','CPU 20%, 메모리 10%, 디스크 80% 초과'],'warn']];
 rows.forEach(([n,at,items,tone],i)=>{const y=210+i*210,[bg,ink]=TONE[tone];rise(t,at-.1,()=>{card(100,y,1720,176,22,bg,ink,3);text(n,150,y+90,56,ink,{w:700});items.forEach((s,k)=>label(s,330,y+58+k*62,34,760,C.ink,{w:600}))});
  const end=i?b[3]+.5:at+1;rise(t,end,()=>{arrow(1130,y+88,1250,y+88,ink,6);box(1280,y+34,500,108,18,ink);text(i?'경고 + 기록, exit 0':'즉시 exit 1',1530,y+90,40,C.white,{w:700,a:'center'})})});
 during(t,b[2],b[3],()=>{panel(100,646,1720,250,'경고에서 종료했다면 남았을 로그');note('demo',1786,690);['14:01','14:02','14:03','14:04','14:05'].forEach((s,i)=>{const miss=i>1&&i<4,x=136+i*334;rise(t,b[2]+.3+i*.25,()=>{box(x,740,312,110,14,miss?C.redT:C.bg,miss?C.red:C.line,2,miss?[10,10]:undefined);text(s,x+156,776,32,miss?C.red:C.ink,{mono:1,w:600,a:'center'});text(miss?'기록 없음':'기록',x+156,822,28,miss?C.red:C.mute,{a:'center'})},0)})});
 rise(t,b[3],()=>{term(100,646,1720,[{s:DATA.run.warning,c:'#ffd38a',at:b[3]+.2},{s:DATA.run.appended,at:b[3]+.8},{s:DATA.log[1],at:b[3]+1.3},{s:DATA.run.exit,c:C.white,w:600,at:b[3]+1.8}],t,{size:30})})};
HITS['3-3']=[[0,0,'thud',0],[0,1,'error'],[1,0,'warn'],[2,.3,'blip',1],[2,.55,'blip',1],[2,.8,'drop'],[3,.2,'warn'],[3,.8,'pop',2],[3,1.8,'ok']];

/* 같은 세 줄을 두 방식으로 쓴다. 왼쪽은 지우고 다시 쓰고, 오른쪽은 아래에 쌓인다 (typewriter-moves) */
BODY['3-4']=(t,b)=>{const lines=DATA.log.slice(2),L=b[0]+.6,R=b[1]+.5,M=b[2]+.4;note('demo',1820,206);
 const file=(x,name,op,edge)=>{panel(x,246,840,400,null,{edge,lw:3});text(op,x+40,302,60,edge,{mono:1,w:600});text(name,x+800,302,30,C.mute,{mono:1,a:'right'});box(x+32,350,776,264,14,DARK)};
 const typedLine=(s,x,y,p,color=CODE)=>text(s.slice(0,Math.floor(s.length*p)),x,y,24,color,{mono:1});
 const short=s=>s.replace(/ MEM.*/,'');
 rise(t,b[0]-.2,()=>file(100,'monitor.log','>',C.red));rise(t,b[1]-.2,()=>file(980,'monitor.log','>>',C.main));
 if(t>=L){const loop=t<b[1]?[L,L+1.5]:t>=M?[M,M+1.3,M+2.6]:[L,L+1.5],k=loop.filter(a=>t>=a).length-1;if(k>=0){const at=loop[k];if(k>0||t>=M)fade((1-seg(t,at,at+.25)),()=>text(short(lines[Math.max(0,k-1)]),152,392,28,'#ff9aa0',{mono:1}));text(short(lines[k]).slice(0,Math.floor(short(lines[k]).length*clamp((t-at-.25)/.6))),152,392,28,CODE,{mono:1})}}
 lines.forEach((s,i)=>{const at=R+i*.9;if(t>=at)text(short(s).slice(0,Math.floor(short(s).length*clamp((t-at)/.6))),1032,392+i*70,28,CODE,{mono:1})});
 rise(t,b[2]+3.3,()=>pill('남은 줄: 1',520,302,32,'bad'));rise(t,b[2]+3.5,()=>pill('남은 줄: 3',1400,302,32,'ok'));
 rise(t,b[3],()=>{panel(100,682,1720,214,'monitor.sh의 실제 코드');label("printf '%s\\n' \"$line\" >> \"$LOG_FILE\"",140,786,38,1000,C.main,{mono:1,w:600});label('쓰기 직전에 rotate_log_if_needed가 10MB인지 확인',140,850,32,1100,C.ink);pill('쌓기 + 회전',1580,800,40,'dark')})};
HITS['3-4']=[...[0,1,2,3,4,5].map(i=>[0,.85+i*.1,'key',i]),[0,2.1,'drop'],...[0,1,2].map(i=>[1,.5+i*.9,'thud',i]),[2,.4,'drop'],[2,1.7,'drop'],[2,3,'drop'],[2,3.3,'error'],[3,.2,'dock',3]];
