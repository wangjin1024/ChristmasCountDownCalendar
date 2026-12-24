// 礼物卡片和谜题。play() 打开一天：先出题，答对后显示礼物。
const dlg=()=>$('dlg');
const webLink=u=>{try{const x=new URL(u);return/^https?:$/.test(x.protocol)?x.href:''}catch{return''}};
function musicCode(link,official){
  const u=webLink(link);if(!u)return'';
  const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount();let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;
  const qr=`<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="${T('二维码','QR code')}"><rect x="-3" y="-3" width="${n+6}" height="${n+6}" fill="#fff"/><path d="${d}" fill="#2b2030"/></svg>`;
  // 揭晓后在正式网站上换成官方 Spotify 码；加载失败就留着二维码。谜题里不用它，因为标志会泄底
  const m=/^https:\/\/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist|artist|episode|show)\/(\w{22})/.exec(u);
  return`<div class="code">${qr}${official&&m&&window.HOSTED?`<img class="spot" alt="${T('Spotify 码','Spotify code')}" src="https://scannables.scdn.co/uri/plain/png/ffffff/black/640/spotify:${m[1]}:${m[2]}">`:''}</div>`;
}
function wireCode(root){const i=root.querySelector('.spot');if(i){const show=()=>{if(i.naturalWidth)i.parentNode.classList.add('has')};i.complete?show():i.onload=show}}
// 没贴链接就用 ISBN 找：中文去豆瓣，英文去 Open Library
const bookLink=g=>{const own=webLink(g.link),u=own||(g.isbn?T('https://book.douban.com/isbn/','https://openlibrary.org/isbn/')+g.isbn+T('/',''):'');if(!u)return'';const db=/(^|\.)douban\.com$/.test(new URL(u).hostname);return`<a class="btn ghost" target="_blank" rel="noopener noreferrer" href="${esc(u)}">${db?T('去豆瓣看看','See it on Douban'):T('去看看这本书','See this book')}</a>`};
const mapLink=s=>{const p=Core.geo(s);return p?`https://www.google.com/maps/search/?api=1&query=${p.join('%2C')}`:''};
const listen=u=>webLink(u)?`<a class="btn ghost" target="_blank" rel="noopener noreferrer" href="${esc(webLink(u))}">${T('去听听看','Have a listen')}</a>`:'';
function giftHTML(g){
  const p=t=>t?`<p>${esc(t)}</p>`:'',h=t=>t?`<h2 id="ct">${esc(t)}</h2>`:'',ic=`<img class="ic" alt="" src="${icon(g.type)}">`;
  if(g.type=='photo')return`<div class="pola"><img alt="${esc(g.title||T('照片','Photo'))}" src="${esc(g.img)}"></div>${h(g.title||T('送你一张照片','A photo for you'))}${p(g.text)}`;
  if(g.type=='book')return`${g.img?`<img class="cover" alt="${T('封面','Cover')}" src="${esc(g.img)}">`:ic}${h(g.title)}${g.author?`<small>${esc(g.author)}</small>`:''}${p(g.text)}${g.isbn?`<small>ISBN ${esc(g.isbn)}</small>`:''}${bookLink(g)}`;
  if(g.type=='music')return`${g.link?musicCode(g.link,true):ic}${h(g.title)}${g.artist?`<small>${esc(g.artist)}</small>`:''}${p(g.text)}${listen(g.link)}`;
  if(g.type=='place')return`${g.img?`<div class="pola"><img alt="${esc(g.title)}" src="${esc(g.img)}"></div>`:ic}${h(g.title)}${p(g.text)}${mapLink(g.spot)?`<a class="btn ghost" target="_blank" rel="noopener noreferrer" href="${esc(mapLink(g.spot))}">${T('在地图上看','See it on the map')}</a>`:''}`;
  if(g.type=='truth')return`${ic}<small>${T('真心话','From the heart')}</small>${h(g.title)}<p class="wish">${esc(g.text)}</p>`;
  if(g.type=='plan')return`${ic}<small>${T('我们约好了','It\'s a plan')}</small>${h(g.title)}${g.when?`<small>${esc(g.when)}</small>`:''}${p(g.text)}`;
  return`${ic}<h2 id="ct" class="sr">${T('祝福','A wish')}</h2><p class="wish">${esc(g.text)}</p>`;
}
function party(){if(calm())return;const c=['#ffd24d','#f2705f','#5cc4ba','#ff9db0'];const e=document.createElement('div');e.className='party';e.innerHTML=many(26,i=>`<i style="left:${rnd(i+Date.now()%97)*100}%;background:${c[i%4]};animation-delay:${rnd(i+4)*.35}s"></i>`);$('card').append(e);setTimeout(()=>e.remove(),2300)}
// 手机定位。失败时抛出能直接给人看的话
const whereAmI=()=>new Promise((ok,no)=>{
  if(!navigator.geolocation)return no(new Error(T('这个浏览器不能定位，换 Safari 或 Chrome 打开试试','This browser can\'t find your location. Try opening the page in Safari or Chrome')));
  navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy}),
    e=>no(new Error(e.code==1?T('没有定位权限。请在手机设置里允许浏览器定位，微信里不行就用 Safari 或 Chrome 打开','Location is turned off. Allow it for this browser in your phone\'s settings, or open the page in Safari or Chrome'):T('暂时定位不到，走到空旷一点的地方再试','Can\'t find your location right now. Try again somewhere more open'))),{enableHighAccuracy:true,timeout:15000,maximumAge:0});
});
let run=0;
// ask(answer,giveup) → {ok,gift}；solved=true 时直接看礼物
async function play({puzzle:q,date,solved,ask,done,fake}){
  const id=++run,live=()=>id==run,card=$('card'),head=`<small class="day">${Core.short(date)}</small>`;
  const foot=`<button class="btn" data-shut>${T('收好','Keep it')}</button>`;
  const show=(g,cheer)=>{if(!live())return;card.innerHTML=head+giftHTML(g)+`<div class="row">${foot}</div>`;wireCode(card);dlg().scrollTop=0;if(cheer)party()};
  const err=()=>{if(live())toast(T('网络不太好，再试一次','Connection trouble. Please try again'))};
  const open=()=>{if(!dlg().open)dlg().showModal()};
  const reveal=async(giveup)=>{try{const r=await ask('',giveup);if(!r.ok)return toast(r.error||T('再试一次','Please try again'));done?.(r.gift.type);show(r.gift,!solved);open()}catch{err()}};
  // 打过卡的可以重看；换了手机、没有打卡记录时要再打一次
  if(solved&&q.mode=='checkin'&&!q.skip){try{const r=await ask('',true);if(r.ok){show(r.gift);return open()}}catch{return err()}}
  else if(solved||q.mode=='direct')return reveal(true);
  const frame=(t,sub,body)=>{card.innerHTML=head+`<h2 id="ct" tabindex="-1" autofocus>${t}</h2><p class="tip">${sub}</p>${body}<p class="say" role="status"></p><div class="row"><button class="link" id="skip" hidden>${T('直接看答案','Show me the answer')}</button><button class="link" data-shut>${T('先放一放','Later')}</button></div>`;$('skip').onclick=()=>reveal(true);open()};
  let bad=0;
  const say=t=>{const e=card.querySelector('.say');if(e)e.textContent=t};
  const tryIt=async(a,won)=>{try{const r=await ask(a);if(!live())return;if(r.ok){done?.(r.gift.type);won?won(r.gift):show(r.gift,true);return true}if(r.locked)return toast(r.error);bad++;say([T('密码不对，彩色格子里有填错的','Not the right code. One of the colored squares is wrong'),T('还差一点，看看哪一格可疑','Almost. Which square looks suspicious?'),T('没关系，也可以直接看答案','No worries, you can also just see the answer')][Math.min(bad,3)-1]);card.classList.remove('no-no');void card.offsetWidth;card.classList.add('no-no');if(bad>=3)$('skip').hidden=false}catch{err()}return false};
  if(q.mode=='jigsaw'){
    frame(T('拼拼看，会是什么？','Piece it together. What could it be?'),T('拖动拼图块，放到对的位置会自动吸住','Drag the pieces. They snap in when they\'re in the right spot'),'<div id="jig"></div>');
    setTimeout(()=>{if(live()&&$('skip'))$('skip').hidden=false},25000);
    return jigsaw($('jig'),q,n=>say(n),()=>tryIt('done'));
  }
  if(q.mode=='scratch'){
    let r;try{r=await ask('')}catch{return err()}if(!r.ok)return toast(r.error||T('再试一次','Please try again'));
    frame(T('刮刮看，里面是什么？','Scratch it off. What\'s inside?'),T('用手指或鼠标刮开这层纸','Scratch the paper away with your finger or mouse'),`<div class="scratch"><div class="under" aria-hidden="true">${giftHTML(r.gift).replaceAll('id="ct"','')}</div><canvas id="foil"></canvas></div>`);
    $('skip').hidden=false;$('skip').textContent=T('全部刮开','Scratch it all off');
    return scratch($('foil'),()=>{if(live()){done?.(r.gift.type);show(r.gift,true)}});
  }
  const hint=q.hint?`<p class="clue">${T('提示：','Hint: ')}${esc(q.hint)}</p>`:'';
  if(q.mode=='checkin'){
    frame(T('有个地方在等你','A place is waiting for you'),T('猜猜线索说的是哪里，走到那里打卡','Work out where the clue leads, then go there and check in'),`<img class="ic" alt="" src="${icon('place')}"><p class="wish">${esc(q.hint)}</p><button class="btn" id="here">${T('我到了，打卡','I\'m here, check in')}</button><p class="tip gap">${T('会用到手机定位，只用来判断你到没到，不会保存','This uses your phone\'s location only to check that you\'ve arrived. It isn\'t saved')}</p>${fake?`<button class="link" id="fake">${T('试玩：假装已经到了','Test: pretend I\'m there')}</button>`:''}`);
    if(q.skip){$('skip').hidden=false;$('skip').textContent=T('去不了，直接看','Can\'t get there, just show me')}
    const go=async a=>{const r=await ask(a);if(!live())return;if(r.ok){done?.(r.gift.type);return show(r.gift,true)}if(r.locked)return toast(r.error);
      say(a.acc>1000?T('定位太模糊了，请在手机设置里打开“精确位置”再试','Your location is too rough. Turn on "Precise Location" in your phone\'s settings and try again'):T(`还没到，离那里${r.near}`,`Not there yet. You\'re ${r.near} away`));card.classList.remove('no-no');void card.offsetWidth;card.classList.add('no-no')};
    $('here').onclick=async()=>{const b=$('here');b.disabled=true;say(T('正在定位……','Finding you…'));let a;try{a=await whereAmI()}catch(e){if(live()){say(e.message);b.disabled=false}return}
      try{await go(a)}catch{if(live()){say('');err()}}b.disabled=false};
    if(fake)$('fake').onclick=()=>go(fake).catch(err);
    return;
  }
  if(q.mode=='code'){
    frame(T('一个神秘的码','A mysterious code'),T('扫一扫，看它会带你去哪里','Scan it and see where it takes you'),`${musicCode(q.link)}${hint}<a class="btn ghost" target="_blank" rel="noopener noreferrer" href="${esc(webLink(q.link))}">${T('扫不了？点这里打开','Can\'t scan? Tap to open')}</a><p class="tip gap">${T('去过了再回来揭晓','Come back for the reveal once you\'ve been')}</p><button class="btn" id="seen">${T('揭晓礼物','Reveal the gift')}</button>`);
    $('seen').onclick=()=>tryIt('');return;
  }
  frame(T('这张数独里藏着密码','There\'s a code hidden in this sudoku'),T('解出带字母的彩色格子，补全这串数字','Solve the colored squares with letters to complete the number'),`<div class="secret" aria-live="polite"></div>${hint}<div id="sudoku"></div>`);
  sudokuPad($('sudoku'),q,card.querySelector('.secret'),say,()=>{$('skip').hidden=false},code=>tryIt(code,g=>{
    card.innerHTML=head+`<h2 id="ct">${T('密码解开了！','You cracked the code!')}</h2><div class="isbn">${esc(g.isbn)}</div><p>${T('这串数字，好像印在什么东西的背面……<br>可以先去搜搜看，也可以直接揭晓。','Numbers like this are printed on the back of something…<br>Look it up first, or go straight to the reveal.')}</p><button class="btn" id="aha">${T('揭晓','Reveal')}</button><div class="row"><button class="link" data-shut>${T('先放一放','Later')}</button></div>`;$('aha').onclick=()=>show(g,true);$('aha').focus()}));
}
/* ---------- 数独 ---------- */
function sudokuPad(root,q,secret,say,allowSkip,submit){
  const key='sudoku-'+q.grid.join(''),L='ABCDEF';let v=[...q.grid],notes=Array(81).fill(0),tips=0,at=q.keys[0],pencil=false,sent='';
  try{const o=JSON.parse(localStorage.getItem(key));if(o?.v?.length==81&&o.notes?.length==81){v=o.v.map((n,i)=>q.grid[i]||(n>0&&n<10?n|0:0));notes=o.notes.map(n=>n&1022);tips=o.tips|0}}catch{}
  root.innerHTML=`<div class="grid" role="group" aria-label="${T('数独','Sudoku')}">${v.map((_,i)=>`<button type="button" data-c="${i}" class="${q.grid[i]?'given':''}${q.keys.includes(i)?' key':''}"></button>`).join('')}</div><div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" data-n="0">${T('擦掉','Erase')}</button></div><div class="row tools"><button type="button" class="link" id="pencil" aria-pressed="false">${T('笔记：关','Notes: off')}</button><button type="button" class="link" id="tip">${T('提示一格','Hint')}</button></div>`;
  const cells=[...root.querySelectorAll('[data-c]')];
  const draw=()=>{
    cells.forEach((c,i)=>{const k=q.keys.indexOf(i),bad=v[i]&&Core.PEERS[i].some(p=>v[p]==v[i]);
      c.classList.toggle('bad',!!bad);c.classList.toggle('at',i==at);c.classList.toggle('near',i!=at&&Core.PEERS[at].includes(i));c.classList.toggle('same',i!=at&&!!v[at]&&v[i]==v[at]);c.tabIndex=i==at?0:-1;
      c.innerHTML=(k>=0?`<sup>${L[k]}</sup>`:'')+(v[i]||(notes[i]?`<small>${[1,2,3,4,5,6,7,8,9].map(n=>notes[i]>>n&1?n:'').join(' ').replace(/ +/g,' ')}</small>`:''));
      c.setAttribute('aria-label',T(`第 ${(i/9|0)+1} 行第 ${i%9+1} 列，${v[i]||'空'}${k>=0?'，密码格 '+L[k]:''}${bad?'，有重复':''}`,`Row ${(i/9|0)+1}, column ${i%9+1}, ${v[i]||'empty'}${k>=0?', code square '+L[k]:''}${bad?', repeated':''}`))});
    let k=0;secret.innerHTML=q.shown.map(d=>{if(d!=='')return`<span>${d}</span>`;const n=v[q.keys[k]];return`<b class="${n?'on':''}">${n||L[k]}</b>`.replace(/$/,()=>(k++,''))}).join('');
    try{localStorage.setItem(key,JSON.stringify({v,notes,tips}))}catch{}
  };
  const check=()=>{if(!q.keys.every(i=>v[i])){sent='';return say('')}let k=0;const code=q.shown.map(d=>d!==''?d:v[q.keys[k++]]).join('');if(code!=sent){sent=code;submit(code)}};
  const put=n=>{if(q.grid[at])return say(T('这一格是题目给的，改不了','This number is part of the puzzle and can\'t be changed'));if(pencil&&n){if(!v[at])notes[at]^=1<<n}else{v[at]=v[at]==n?0:n;if(!n)notes[at]=0;if(v[at])Core.PEERS[at].forEach(p=>notes[p]&=~(1<<n))}draw();if(!pencil||!n)check()};
  root.onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.c){at=+b.dataset.c;draw()}else if(b.dataset.n)put(+b.dataset.n);
    else if(b.id=='pencil'){pencil=!pencil;b.textContent=pencil?T('笔记：开','Notes: on'):T('笔记：关','Notes: off');b.setAttribute('aria-pressed',pencil)}
    else if(b.id=='tip'){const s=Core.sudokuSolve(q.grid,1)[0];if(q.grid[at]||v[at]==s[at])return say(T('先选一个空格，再点提示','Pick an empty square first, then tap the hint'));v[at]=s[at];notes[at]=0;Core.PEERS[at].forEach(p=>notes[p]&=~(1<<s[at]));if(++tips>=3)allowSkip();draw();check()}};
  root.onkeydown=e=>{const mv={ArrowUp:-9,ArrowDown:9,ArrowLeft:-1,ArrowRight:1}[e.key];
    if(mv){e.preventDefault();const n=at+mv;if(n<0||n>80||Math.abs(mv)==1&&(n/9|0)!=(at/9|0))return;at=n;draw();cells[at].focus()}
    else if(/^[1-9]$/.test(e.key)){e.preventDefault();put(+e.key)}else if(['Backspace','Delete','0'].includes(e.key)){e.preventDefault();put(0)}};
  if(tips>=3)allowSkip();draw();
}
function stopPlay(){run++;$('card').onclick=null;$('card').innerHTML=''}

/* ---------- 拼图 ---------- */
function jigsaw(root,q,say,win){
  const im=new Image();im.onerror=()=>say(T('照片打不开，可以直接看答案','The photo won\'t open. You can go straight to the answer'));
  im.onload=()=>{
    if(!root.isConnected)return;
    const N=q.size,W=Math.min(root.clientWidth,320),ratio=Math.min(1.2,Math.max(.8,im.height/im.width)),H=Math.round(W*ratio),w=W/N,h=H/N,t=Math.min(w,h)*.24,tray=Math.round(h*1.7),off=(root.clientWidth-W)/2,r=Core.rng(q.seed+'jig');
    root.style.height=H+tray+18+'px';root.innerHTML=`<div class="board" style="left:${off}px;width:${W}px;height:${H}px"></div>`;
    // 每条内边随机凸或凹，相邻两块正好互补
    const v=Array.from({length:N},()=>Array.from({length:N-1},()=>r()<.5?1:-1)),u=Array.from({length:N-1},()=>Array.from({length:N},()=>r()<.5?1:-1));
    const edge=(p,x0,y0,x1,y1,s)=>{if(!s)return p.lineTo(x1,y1);const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy),nx=dy/L*t*s,ny=-dx/L*t*s,P=(a,b)=>[x0+dx*a+nx*b,y0+dy*a+ny*b];p.lineTo(...P(.36,0));p.bezierCurveTo(...P(.44,.12),...P(.24,1),...P(.5,1));p.bezierCurveTo(...P(.76,1),...P(.56,.12),...P(.64,0));p.lineTo(x1,y1)};
    const k=Math.max(W/im.width,H/im.height),iw=im.width*k,ih=im.height*k,S=Math.min(3,devicePixelRatio||1);
    const spots=Core.shuffle(Array.from({length:N*N},(_,i)=>i),r);let left=N*N,z=5;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const c=document.createElement('canvas'),i=y*N+x;c.width=(w+2*t)*S;c.height=(h+2*t)*S;c.className='piece';c.style.width=w+2*t+'px';c.style.height=h+2*t+'px';
      const g=c.getContext('2d'),p=new Path2D();g.scale(S,S);g.translate(t,t);p.moveTo(0,0);
      edge(p,0,0,w,0,y?-u[y-1][x]:0);edge(p,w,0,w,h,x<N-1?v[y][x]:0);edge(p,w,h,0,h,y<N-1?u[y][x]:0);edge(p,0,h,0,0,x?-v[y][x-1]:0);p.closePath();
      g.save();g.clip(p);g.drawImage(im,(W-iw)/2-x*w,(H-ih)/2-y*h,iw,ih);g.restore();g.lineWidth=1.6;g.strokeStyle='#fff8';g.stroke(p);g.lineWidth=.8;g.strokeStyle='#40291f99';g.stroke(p);
      const tx=off+x*w-t,ty=y*h-t,j=spots[i],cols=Math.ceil(N*N/2),maxX=root.clientWidth-w-2*t;
      let px=(j%cols)/(cols-1)*maxX,py=H+10+Math.floor(j/cols)*h*.55-t*.6;const put=()=>c.style.transform=`translate(${px}px,${py}px)`;put();
      let grab;c.onpointerdown=e=>{if(c.dataset.ok)return;c.setPointerCapture(e.pointerId);grab=[e.clientX-px,e.clientY-py];c.style.zIndex=++z;c.classList.add('up')};
      c.onpointermove=e=>{if(!grab)return;px=Math.max(-t,Math.min(root.clientWidth-w-t,e.clientX-grab[0]));py=Math.max(-t,Math.min(H+tray-h,e.clientY-grab[1]));put()};
      c.onpointerup=c.onpointercancel=()=>{if(!grab)return;grab=0;c.classList.remove('up');if(Math.hypot(px-tx,py-ty)<Math.min(w,h)*.32){px=tx;py=ty;put();c.dataset.ok=1;c.style.zIndex=1;left--;say(left?T(`还差 ${left} 块`,`${left} to go`):T('拼好啦','Done!'));if(!left)setTimeout(win,650)}};
      c.dataset.x=tx+t+w/2;c.dataset.y=ty+t+h/2;root.append(c);
    }
  };im.src=q.img;
}
/* ---------- 刮刮卡 ---------- */
function scratch(c,win){
  const b=c.parentNode,W=b.clientWidth,H=b.clientHeight,g=c.getContext('2d'),n=12,hit=new Set();let on,last,end;c.width=W*2;c.height=H*2;g.scale(2,2);
  const col=getComputedStyle(document.body).getPropertyValue('--acc2').trim();g.fillStyle=col;g.fillRect(0,0,W,H);g.fillStyle='#fff6e2';g.globalAlpha=.8;for(let i=0;i<34;i++)g.fill(new Path2D(star(rnd(i)*W,rnd(i+40)*H,5+rnd(i+9)*9)));g.globalAlpha=1;
  g.globalCompositeOperation='destination-out';g.lineWidth=46;g.lineCap='round';
  const at=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  c.onpointerdown=e=>{on=1;c.setPointerCapture(e.pointerId);last=at(e)};
  c.onpointermove=e=>{if(!on||end)return;const p=at(e);g.beginPath();g.moveTo(...last);g.lineTo(...p);g.stroke();
    for(let k=0;k<=1;k+=.1){const x=last[0]+(p[0]-last[0])*k,y=last[1]+(p[1]-last[1])*k;for(let a=-1;a<2;a++)for(let d=-1;d<2;d++){const i=Math.floor((x+a*18)/W*n),j=Math.floor((y+d*18)/H*n);if(i>=0&&j>=0&&i<n&&j<n)hit.add(j*n+i)}}last=p;
    if(hit.size>n*n*.55){end=1;c.style.opacity=0;setTimeout(win,450)}};
  c.onpointerup=c.onpointercancel=()=>on=0;
}
