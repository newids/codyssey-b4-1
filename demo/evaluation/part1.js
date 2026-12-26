/* ---------- 항목 1. 구현 결과 확인 (1-1 ~ 1-4) ---------- */
const chain=(t,steps,y,h=112)=>{const w=(1720-(steps.length-1)*70)/steps.length;steps.forEach(([a,b,at],i)=>{const x=100+i*(w+70);rise(t,at,()=>{card(x,y,w,h,18,C.white,C.main,2);label(a,x+w/2,y+h*.34,30,w-30,C.ink,{w:700,a:'center'});label(b,x+w/2,y+h*.72,26,w-30,C.mute,{mono:1,a:'center'})});if(i)fade(P(t,at),()=>arrow(x-62,y+h/2,x-10,y+h/2,C.main,4))})};

BODY['1-1']=(t,b)=>{const[p,r,ep,er]=DATA.sshd,rows=(x,list,at)=>list.forEach((s,i)=>rise(t,at+i*.5,()=>text(s,x+36,318+i*62,40,C.main,{mono:1,w:600})));
 rise(t,b[0]-.2,()=>{panel(100,200,840,240,'/etc/ssh/sshd_config');panel(980,200,840,240,'적용된 설정 (sshd -T)')});rows(100,[p,r],b[0]+.3);rows(980,[ep,er],b[0]+1.4);
 chain(t,[['설정 파일 백업','cp -a',b[1]],['문법 검사','sshd -t',b[1]+.7],['재시작','systemctl restart',b[1]+1.4]],490);
 rise(t,b[2],()=>{term(100,680,840,DATA.ssh.slice(0,2));mark(880,680,30,P(t,b[2]+.6,.6))});rise(t,b[2]+1.6,()=>{term(980,680,840,DATA.ssh.slice(2).map((s,i)=>({s,c:i?'#ff9aa0':undefined})));mark(1760,680,30,P(t,b[2]+2.2,.6),false)});
 fade(P(t,b[2]+.3),()=>{source('일반 계정',100,850,{mono:0});source('root',980,850,{mono:0})})};
HITS['1-1']=[[0,.3,'blip',2],[0,.8,'blip',3],[1,0,'pop',0],[1,.7,'pop',1],[1,1.4,'pop',2],[2,.6,'ok'],[2,2.2,'error']];

BODY['1-2']=(t,b)=>{const rows=DATA.ufw;rise(t,b[0]-.2,()=>{panel(100,200,1060,330,'sudo ufw status verbose');[rows[0],rows[1]].forEach((s,i)=>label(s,136,304+i*54,i?26:30,990,i?C.ink:C.main,{mono:1,w:i?500:600}))});
 rows.slice(2).forEach((s,i)=>rise(t,b[1]+i*.6,()=>{box(124,382+i*66,1012,56,10,C.tint);label(s,148,411+i*66,28,960,C.main,{mono:1,w:600})}));
 // 바깥에서 오는 연결은 막고 두 포트만 지나간다
 rise(t,b[0],()=>{panel(1210,200,610,330,'들어오는 연결');box(1500,266,26,232,8,C.deep)});
 [['22',0],['20022',1],['15034',1],['그 밖',0]].forEach(([s,ok],i)=>{const at=ok?b[1]+(i-1)*.6:b[0]+.7+i*.12,p=seg(t,at,at+.6),y=294+i*58;if(p<=0)return;if(ok)box(1498,y-24,30,48,4,C.white);line(1390,y,lerp(1390,ok?1660:1488,p),y,ok?C.main:C.red,5);text(s,1370,y+1,30,ok?C.main:C.red,{mono:1,w:600,a:'right'});if(p>=1)ok?check(1690,y,12,P(t,at+.6),C.main):cross(1470,y,10,P(t,at+.6),C.red)});
 rise(t,b[2]-.1,()=>text('01-ssh-firewall.sh가 정한 순서',100,588,30,C.mute,{w:600}));
 chain(t,[['20022로 재시작','restart_sshd',b[2]+.2],['LISTEN 확인','sshd_listening_…',b[2]+.9],['두 포트 허용','ufw allow',b[2]+1.6],['22번 규칙 삭제','ufw delete',b[2]+2.3]],622);
 rise(t,b[3],()=>{box(100,776,1720,116,18,C.redT,C.red,2);bang(160,834,24,C.red);label('22번을 먼저 지우면: 새 포트는 아직 닫혀 있고 옛 포트는 막혀, 원격으로 접속할 길이 없습니다.',206,835,34,1580,C.red,{w:600})})};
HITS['1-2']=[[0,.2,'thud',1],[1,.6,'ok'],[1,1.2,'ok'],[2,.2,'pop',0],[2,.9,'pop',1],[2,1.6,'pop',2],[2,2.3,'pop',3],[3,.1,'warn']];

/* 이름표가 그룹 안으로 날아가 내려앉는다 (element-body-moves) */
BODY['1-3']=(t,b)=>{rise(t,b[0]-.2,()=>{box(100,210,900,470,28,C.white,C.main,3);text('agent-common',136,256,34,C.main,{mono:1,w:600})});
 rise(t,b[1]-.2,()=>{box(136,300,560,340,24,C.tint,C.main,3);text('agent-core',172,346,34,C.main,{mono:1,w:600})});
 [['admin',416,430,0],['dev',416,556,1],['test',850,496,2]].forEach(([id,x,y,i])=>{const at=b[0]+.2+i*.35,p=seg(t,at,at+.7);if(t<at)return;const lift=Math.sin(p*Math.PI);fade(clamp(p*4),()=>{ctx.save();ctx.translate(lerp(1240+i*60,x,p),lerp(300,y,p)-lift*90);ctx.rotate(lift*.07);ctx.scale(1+lift*.12,1+lift*.12);person(id,0,0);ctx.restore()})});
 rise(t,b[0]+1.4,()=>{panel(1030,210,790,214,'getent group');label(DATA.groups[0],1056,316,24,750,C.ink,{mono:1})});rise(t,b[1]+.4,()=>label(DATA.groups[1],1056,372,24,750,C.main,{mono:1,w:600}));
 rise(t,b[1]+1,()=>{panel(1040,460,780,220,'폴더를 쓸 수 있는 그룹');[['upload_files','agent-common'],['api_keys, 로그','agent-core']].forEach(([a,g],i)=>{label(a,1072,566+i*60,28,330,C.ink,{mono:1,w:600});arrow(1390,566+i*60,1450,566+i*60,C.main,4);label(g,1476,566+i*60,28,320,C.main,{mono:1,w:600})})});
 rise(t,b[2]-.1,()=>term(100,716,1720,[{s:'공유 폴더에 파일 만들기: '+DATA.perm[0],at:b[2]+.2},{s:DATA.perm[1],at:b[2]+1.4,c:'#ff9aa0'},{s:DATA.perm[2],at:b[2]+2.2,c:'#ff9aa0'}],t,{size:28}))};
HITS['1-3']=[[0,.85,'thud',0],[0,1.2,'thud',1],[0,1.55,'thud',2],[1,0,'move'],[1,.4,'blip',3],[2,.2,'ok'],[2,1.4,'error'],[2,2.2,'error']];

BODY['1-4']=(t,b)=>{const n=DATA.boot.length,step=(b[1]-b[0])/5;rise(t,b[0]-.2,()=>term(100,200,920,[...DATA.boot.map((c,i)=>({s:c,at:b[0]+i*step*.9,c:MINT,w:600})),{s:DATA.ready,at:b[1]+.4,c:C.white,w:600}],t,{size:28}));
 ['계정','환경 변수','키 파일','포트','로그 권한'].forEach((s,i)=>{const at=b[0]+i*step*.9,x=100+i*187;rise(t,at,()=>{card(x,546,172,96,16,C.tint,C.main,2);label((i+1)+'. '+s,x+86,594,26,164,C.main,{w:700,a:'center'})})});
 rise(t,b[1]+.4,()=>{box(100,680,920,110,20,C.main);text('Agent READY',560,736,52,C.white,{mono:1,w:600,a:'center'})});
 rise(t,b[2]-.1,()=>{panel(1060,200,760,440,'api_keys 폴더');[['t_secret.key','미션 문서에 적힌 이름',0],['secret.key','앱이 실제로 찾는 이름',1]].forEach(([f,d,ok],i)=>rise(t,b[2]+.2+i*.8,()=>{box(1092,276+i*120,696,104,16,ok?C.tint:C.white,ok?C.main:C.line,ok?3:2);label(f,1120,310+i*120,34,480,ok?C.main:C.mute,{mono:1,w:600});label(d,1120,352+i*120,26,480,C.mute);if(ok)mark(1740,328+i*120,28,P(t,b[2]+1.6,.6))}));
  rise(t,b[2]+1.6,()=>label(DATA.verified,1092,566,24,696,C.ink,{mono:1}))});
 rise(t,b[3]+.6,()=>{panel(1060,680,760,210,'ss -tulnp | grep 15034');label('0.0.0.0:15034   LISTEN',1092,790,36,620,C.main,{mono:1,w:600});label('users: '+DATA.listen.match(/"([^"]+)"/)[1],1092,846,26,620,C.mute,{mono:1})})};
HITS['1-4']=[...[0,1,2,3,4].map(i=>[0,i*.8,'blip',i]),[1,.4,'shimmer'],[2,.2,'pop',0],[2,1.6,'ok'],[3,.6,'chime',3]];

/* ---------- 1-5 ~ 1-8 ---------- */
BODY['1-5']=(t,b)=>{const nodes=[['프로세스 확인','pgrep -f',b[0]+.1],['포트 확인','ss -tlnH',b[0]+1.6]];nodes.forEach(([a,c,at],i)=>{const x=100+i*560;rise(t,at,()=>{card(x,220,400,150,20,C.white,C.main,3);label(a,x+200,272,38,370,C.ink,{w:700,a:'center'});label(c,x+200,326,28,370,C.mute,{mono:1,a:'center'})});
  fade(P(t,at+.5),()=>{arrow(x+410,295,x+546,295,C.main,5);text('OK',x+478,264,28,C.main,{w:700,a:'center'})});
  fade(P(t,b[1]+i*.3),()=>{line(x+200,380,x+200,436,C.red,5);arrow(x+200,436,x+200,474,C.red,5);text('실패',x+222,424,28,C.red,{w:700})})});
 rise(t,b[0]+2.2,()=>{card(1220,220,600,150,20,C.tint,C.main,2);label('방화벽, 자원, 로그 기록',1520,272,36,560,C.main,{w:700,a:'center'});label('정상이면 이어서 진행',1520,326,28,560,C.main,{a:'center'})});
 rise(t,b[1]+.4,()=>{box(100,484,960,84,18,C.red);text('exit 1',580,527,46,C.white,{mono:1,w:600,a:'center'})});
 rise(t,b[1]+1.1,()=>{text('앱을 껐을 때',100,614,30,C.ink,{w:700});term(100,640,840,[{s:DATA.fail[0],c:'#ff9aa0'},{s:DATA.fail[1],c:C.white,w:600}],t)});
 rise(t,b[1]+1.8,()=>{text('포트가 닫혔을 때',980,614,30,C.ink,{w:700});note('box',1820,614);term(980,640,840,[{s:DATA.closed[0],c:'#ff9aa0'},{s:DATA.closed[1],c:C.white,w:600}],t)});
 rise(t,b[2],()=>{pill('monitor.error.log',260,828,26,'warn',{mono:1,width:320});term(440,784,1380,[{s:DATA.closed[2],c:'#ffd38a'}],t);});
 rise(t,b[2]+1,()=>{pill('monitor.log',1520,527,28,'plain',{mono:1,width:250});text('줄을 쓰지 않음',1660,527,28,C.mute,{w:600})})};
HITS['1-5']=[[0,.1,'pop',0],[0,1.6,'pop',1],[0,2.2,'ok'],[1,.4,'error'],[1,1.1,'thud',0],[1,1.8,'thud',1],[2,.1,'blip',4]];

/* 한 줄을 다섯 조각으로 나눠 보고, 아래에서 줄이 올라와 쌓인다 (list-stack-press) */
BODY['1-6']=(t,b)=>{const parts=DATA.log[0].split(/ (?=PID|CPU|MEM|DISK)/),names=['시각','PID','CPU','메모리','디스크'],size=36,gap=width('0',size,{mono:1,w:600}),whole=parts.reduce((n,s)=>n+width(s,size,{mono:1,w:600})+gap,-gap);
 rise(t,b[0],()=>{card(100,230,1720,120,20,DARK);text('monitor.log',136,196,28,C.mute,{mono:1})});
 parts.reduce((x,s,i)=>{const w=width(s,size,{mono:1,w:600}),at=b[1]+.2+i*.62,p=P(t,at);fade(P(t,b[0]+.3),()=>{if(p>0)fade(p,()=>box(x-8,256,w+16,68,10,'#1f4a3a'));text(s,x,291,size,C.white,{mono:1,w:600})});
  rise(t,at,()=>{line(x+w/2,350,x+w/2,392,C.main,4);pill(names[i],x+w/2,420,30)});return x+w+gap},(W-whole)/2);
 const rows=DATA.log;rise(t,b[2]-.2,()=>{text("printf '%s\\n' \"$line\" >> \"$LOG_FILE\"",100,512,30,C.main,{mono:1,w:600});text('위는 직접 실행, 아래 세 줄은 cron이 남긴 기록',1820,512,28,C.mute,{a:'right'})});
 rows.forEach((s,i)=>{const at=b[2]+.1+i*.45,p=seg(t,at,at+.4,fall);if(p<=0)return;const press=pulse(t,at+.4,at+.46,at+.7)*6;fade(p*2,()=>{const y=lerp(960,556+i*74,p)+press;card(100,y,1720,62,12,C.white,i>1?C.main:C.line,2);label(s,130,y+32,30,1500,C.ink,{mono:1});text((i+1)+'번째 줄',1790,y+32,26,C.mute,{a:'right'})})})};
HITS['1-6']=[[0,.1,'thud',1],...[0,1,2,3,4].map(i=>[1,.2+i*.62,'blip',i]),...[0,1,2,3,4].map(i=>[2,.5+i*.45,'thud',i])];

BODY['1-7']=(t,b)=>{rise(t,b[0]-.2,()=>{panel(100,200,1720,320,'crontab -l -u agent-admin')});
 ['분','시','일','월','요일'].forEach((s,i)=>rise(t,b[0]+.2+i*.14,()=>{box(136+i*106,280,92,110,14,C.tint,C.main,2);text('*',182+i*106,336,56,C.main,{mono:1,w:600,a:'center'});text(s,182+i*106,422,28,C.mute,{a:'center'})}));
 rise(t,b[0]+1,()=>{label('매분 0초에 실행',700,318,38,500,C.ink,{w:700});label('다섯 칸이 모두 *',700,368,28,500,C.mute)});
 rise(t,b[1],()=>{box(1010,280,370,110,14,C.main);label('1. 환경 변수 읽기',1195,318,30,350,C.white,{w:700,a:'center'});label('. agent-env.sh',1195,362,26,350,C.white,{mono:1,a:'center'})});
 rise(t,b[1]+1,()=>{arrow(1386,335,1424,335,C.main,5);box(1430,280,360,110,14,C.white,C.main,3);label('2. 점검 실행',1610,318,30,340,C.main,{w:700,a:'center'});label('bin/monitor.sh',1610,362,26,340,C.main,{mono:1,a:'center'})});
 rise(t,b[1]+.4,()=>label(cut(DATA.cron,24,1640),136,480,24,1650,C.ink,{mono:1}));
 // syslog에 남은 실행 시각을 시간축에 찍는다
 rise(t,b[1]+1.8,()=>{panel(100,556,820,340,'syslog에 남은 실행 시각');line(160,740,860,740,C.line,6)});DATA.ticks.forEach((s,i)=>rise(t,b[1]+2+i*.2,()=>{ctx.beginPath();ctx.arc(190+i*160,740,14,0,7);ctx.fillStyle=C.main;ctx.fill();text(s,190+i*160,690,26,C.ink,{mono:1,w:600,a:'center'})}));fade(P(t,b[1]+2.6),()=>text('1분 간격',510,812,30,C.main,{w:700,a:'center'}));
 rise(t,b[2]-.1,()=>{panel(960,556,860,340,'wc -l monitor.log');text('4',1140,734,150,C.mute,{w:700,a:'center'});text('줄',1220,772,36,C.mute);const p=seg(t,b[2]+.5,b[2]+2);line(1290,734,1290+190*p,734,C.main,6);text('65초',1385,690,34,C.main,{w:700,a:'center'})});rise(t,b[2]+2,()=>{text('5',1590,734,150,C.main,{w:700,a:'center'});text('줄',1670,772,36,C.main)})};
HITS['1-7']=[...[0,1,2,3,4].map(i=>[0,.2+i*.14,'blip',i]),[1,0,'pop',1],[1,1,'pop',3],[2,.6,'clock',0],[2,1.1,'clock',1],[2,1.6,'clock',0],[2,2,'chime',4]];

BODY['1-8']=(t,b)=>{rise(t,b[0]-.1,()=>{panel(100,200,820,250,'monitor.log 크기');const p=seg(t,b[0]+.4,b[0]+2.2),full=t>=b[1];box(136,300,748,56,28,C.bg,C.line);box(136,300,748*p*(t<b[1]+.7?1:1-seg(t,b[1]+.7,b[1]+1.1)),56,28,full?C.warn:C.main);text('0',136,398,28,C.mute);text('10MB',884,398,28,C.warn,{w:700,a:'right'});if(p>=1)text(t<b[1]+1.1?'10,485,760 바이트':'새 파일',510,398,30,C.ink,{w:600,a:'center'})});
 rise(t,b[0]+.5,()=>{term(960,200,860,[{s:DATA.code.size,hot:b[0]+.8},{s:DATA.code.move,hot:b[1]+.3},{s:'  '+DATA.code.keep,hot:b[2]+.2}],t,{size:24});source('scripts/monitor.sh',960,384)});note('box',1820,424);
 // 보관본 열 칸: 새로 옮긴 파일이 앞에 끼고 가장 오래된 파일이 빠진다
 rise(t,b[1]-.3,()=>text('보관한 파일',100,502,30,C.ink,{w:700}));
 const shift=seg(t,b[1]+1,b[1]+1.6),gone=seg(t,b[2]+1,b[2]+1.6,fall);
 const slot=(k)=>({x:100+(k%5)*350,y:532+Math.floor(k/5)*122});
 DATA.kept.forEach((name,k)=>{const a=slot(Math.max(0,k-1)),z=slot(k),isNew=k===0,x=isNew?z.x:lerp(a.x,z.x,shift),y=isNew?z.y:lerp(a.y,z.y,shift),old=k===DATA.kept.length-1;const alpha=(isNew?P(t,b[1]+1.4):P(t,b[1]-.2+k*.04))*(old?1-gone:1);
  fade(alpha,()=>{ctx.save();ctx.translate(0,old?gone*70:0);const red=old&&t>b[2]+.5;card(x,y,320,100,14,isNew?C.warnT:red?C.redT:C.white,isNew?C.warn:red?C.red:C.line,2);const d=name.slice(8,16);text(d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6),x+160,y+36,30,isNew?C.warn:red?C.red:C.ink,{mono:1,w:600,a:'center'});text(isNew?'방금 옮긴 파일':red?'가장 오래된 파일':'보관본',x+160,y+74,24,isNew?C.warn:red?C.red:C.mute,{a:'center'});ctx.restore()})});
 rise(t,b[2]+1.9,()=>{box(100,800,1720,96,18,C.main);text('현재 파일 1개 + 보관본 9개 = 최대 10개, 약 100MB',960,849,40,C.white,{w:700,a:'center'})})};
HITS['1-8']=[[0,.4,'riser'],[0,2.2,'warn'],[1,.7,'move'],[1,1.4,'thud',2],[2,1,'drop'],[2,1.9,'chime',4]];
