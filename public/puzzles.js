// 礼物卡片和谜题。play() 打开一天：先出题，答对后显示礼物。
const dlg=()=>$('dlg');
const webLink=u=>{try{const x=new URL(u);return/^https?:$/.test(x.protocol)?x.href:''}catch{return''}};
function musicCode(link){
  const u=webLink(link);if(!u)return'';
  const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount();let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;
  const qr=`<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="歌曲二维码"><rect x="-3" y="-3" width="${n+6}" height="${n+6}" fill="#fff"/><path d="${d}" fill="#2b2030"/></svg>`;
  // 正式网站上，Spotify 链接换成官方 Spotify 码；加载失败就留着二维码
  const m=/^https:\/\/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist|artist|episode|show)\/(\w{22})/.exec(u);
  return`<div class="code">${qr}${m&&window.HOSTED?`<img class="spot" alt="Spotify 码" src="https://scannables.scdn.co/uri/plain/png/ffffff/black/640/spotify:${m[1]}:${m[2]}">`:''}</div>`;
}
function wireCode(root){const i=root.querySelector('.spot');if(i){const show=()=>{if(i.naturalWidth)i.parentNode.classList.add('has')};i.complete?show():i.onload=show}}
const listen=u=>webLink(u)?`<a class="btn ghost" target="_blank" rel="noopener noreferrer" href="${esc(webLink(u))}">去听听看</a>`:'';
function giftHTML(g,style){
  const p=t=>t?`<p>${esc(t)}</p>`:'',h=t=>t?`<h2 id="ct">${esc(t)}</h2>`:'',ic=`<img class="ic" alt="" src="${icon(g.type,style)}">`;
  if(g.type=='photo')return`<div class="pola"><img alt="${esc(g.title||'照片')}" src="${esc(g.img)}"></div>${h(g.title||'送你一张照片')}${p(g.text)}`;
  if(g.type=='book')return`${g.img?`<img class="cover" alt="封面" src="${esc(g.img)}">`:ic}${h(g.title)}${g.author?`<small>${esc(g.author)}</small>`:''}${p(g.text)}${g.isbn?`<small>ISBN ${esc(g.isbn)}</small>`:''}`;
  if(g.type=='music')return`${g.link?musicCode(g.link):ic}${h(g.title)}${g.artist?`<small>${esc(g.artist)}</small>`:''}${p(g.text)}${listen(g.link)}`;
  if(g.type=='plan')return`${ic}<small>我们约好了</small>${h(g.title)}${g.when?`<small>${esc(g.when)}</small>`:''}${p(g.text)}`;
  return`${ic}<h2 id="ct" class="sr">祝福</h2><p class="wish">${esc(g.text)}</p>`;
}
function party(){if(calm())return;const c=['#ffd24d','#f2705f','#5cc4ba','#ff9db0'];const e=document.createElement('div');e.className='party';e.innerHTML=many(26,i=>`<i style="left:${rnd(i+Date.now()%97)*100}%;background:${c[i%4]};animation-delay:${rnd(i+4)*.35}s"></i>`);$('card').append(e);setTimeout(()=>e.remove(),2300)}
let run=0;
// ask(answer,giveup) → {ok,gift}；solved=true 时直接看礼物
async function play({puzzle:q,date,solved,ask,style,done}){
  const id=++run,live=()=>id==run,card=$('card'),head=`<small class="day">${Core.short(date)}</small>`;
  const foot='<button class="btn" data-shut>收好</button>';
  const show=(g,cheer)=>{if(!live())return;card.innerHTML=head+giftHTML(g,style)+`<div class="row">${foot}</div>`;wireCode(card);dlg().scrollTop=0;if(cheer)party()};
  const err=()=>{if(live())toast('网络不太好，再试一次')};
  const open=()=>{if(!dlg().open)dlg().showModal()};
  const reveal=async(giveup)=>{try{const r=await ask('',giveup);if(!r.ok)return toast(r.error||'再试一次');done?.();show(r.gift,!solved);open()}catch{err()}};
  if(solved||q.mode=='direct')return reveal(true);
  const frame=(t,sub,body)=>{card.innerHTML=head+`<h2 id="ct">${t}</h2><p class="tip">${sub}</p>${body}<p class="say" role="status"></p><div class="row"><button class="link" id="skip" hidden>直接看答案</button><button class="link" data-shut>先放一放</button></div>`;$('skip').onclick=()=>reveal(true);open()};
  let bad=0;
  const say=t=>{const e=card.querySelector('.say');if(e)e.textContent=t};
  const tryIt=async a=>{try{const r=await ask(a);if(!live())return;if(r.ok){done?.();show(r.gift,true);return true}if(r.locked)return toast(r.error);bad++;say(['差一点点，再想想','还不是哦，换个思路','没关系，也可以直接看答案'][Math.min(bad,3)-1]);card.classList.remove('no-no');void card.offsetWidth;card.classList.add('no-no');if(bad>=3)$('skip').hidden=false}catch{err()}return false};
  if(q.mode=='jigsaw'){
    frame('把照片拼回来','拖动拼图块，放到对的位置会自动吸住','<div id="jig"></div>');
    setTimeout(()=>{if(live()&&$('skip'))$('skip').hidden=false},25000);
    return jigsaw($('jig'),q,n=>say(n),()=>tryIt('done'));
  }
  if(q.mode=='scramble'){
    frame('祝福被打乱了','按顺序点一点，把这句话接回来','<div id="line" class="line" aria-label="已经接好的部分"></div><div id="bits" class="bits"></div>');
    const line=[],draw=()=>{const b=(i,on)=>`<button class="bit" data-b="${i}" data-on="${on?1:''}">${esc(q.pieces[i])}</button>`;$('line').innerHTML=line.map(i=>b(i,1)).join('');$('bits').innerHTML=q.pieces.map((_,i)=>line.includes(i)?'':b(i)).join('')};draw();
    card.onclick=e=>{const b=e.target.closest('[data-b]');if(!b||!live())return;const i=+b.dataset.b;b.dataset.on?line.splice(line.indexOf(i),1):line.push(i);say('');draw();if(line.length==q.pieces.length)tryIt(line.map(i=>q.pieces[i]))};return;
  }
  if(q.mode=='scratch'){
    let r;try{r=await ask('')}catch{return err()}if(!r.ok)return toast(r.error||'再试一次');
    frame('刮开看看','用手指或鼠标刮开这层纸',`<div class="scratch"><div class="under">${giftHTML(r.gift,style).replaceAll('id="ct"','')}</div><canvas id="foil"></canvas></div>`);
    $('skip').hidden=false;$('skip').textContent='全部刮开';
    return scratch($('foil'),()=>{if(live()){done?.();show(r.gift,true)}});
  }
  // 猜名字 / 补 ISBN / 听歌猜名
  const isbn=q.mode=='isbn',music=q.mode=='code';
  const clue=[q.author&&`作者：${esc(q.author)}`,q.hint&&`提示：${esc(q.hint)}`].filter(Boolean).map(t=>`<p class="clue">${t}</p>`).join('');
  const face=isbn?`<div class="bar" aria-hidden="true">${many(46,i=>`<i style="width:${1+Math.floor(rnd(i)*4)}px"></i>`)}</div><div class="isbn">${q.head} <b>????</b></div>`:music?(q.link?musicCode(q.link)+listen(q.link):`<img class="ic" alt="" src="${icon('music',style)}">`):`<img class="ic" alt="" src="${icon('book',style)}">`;
  frame(isbn?'这是哪本书？':music?'这是哪首歌？':'猜猜这本书',isbn?'猜出是哪本书，查到它的 ISBN，补上最后 4 位':music?(q.link?'扫码或点按钮听一听，再写下歌名':'根据提示写下歌名'):'根据线索写出书名',
    `${face}${clue}${isbn?'':`<div class="blanks" aria-label="名字的字数">${esc(q.blanks)}</div>`}<form id="guess"><input id="answer" aria-label="答案" autocomplete="off" ${isbn?'inputmode="numeric" maxlength="4" placeholder="最后 4 位"':'maxlength="60" placeholder="写下答案"'}><button class="btn">试试</button></form>${q.tiles?`<div class="bits">${q.tiles.map(t=>`<button class="bit sq" data-t="${esc(t)}">${esc(t)}</button>`).join('')}<button class="bit" data-t="">删一个</button></div>`:''}`);
  wireCode(card);const inp=$('answer');
  card.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{inp.value=b.dataset.t?inp.value+b.dataset.t:[...inp.value].slice(0,-1).join('')});
  $('guess').onsubmit=e=>{e.preventDefault();if(inp.value.trim())tryIt(inp.value)};
}
function stopPlay(){run++;$('card').onclick=null;$('card').innerHTML=''}

/* ---------- 拼图 ---------- */
function jigsaw(root,q,say,win){
  const im=new Image();im.onerror=()=>say('照片打不开，可以直接看答案');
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
      c.onpointerup=c.onpointercancel=()=>{if(!grab)return;grab=0;c.classList.remove('up');if(Math.hypot(px-tx,py-ty)<Math.min(w,h)*.32){px=tx;py=ty;put();c.dataset.ok=1;c.style.zIndex=1;left--;say(left?`还差 ${left} 块`:'拼好啦');if(!left)setTimeout(win,650)}};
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
