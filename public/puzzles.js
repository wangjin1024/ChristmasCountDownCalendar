// 礼物卡片和谜题。play() 打开一天：先出题，答对后显示礼物。
const dlg=()=>$('dlg');
const webLink=u=>{try{const x=new URL(u);return/^https?:$/.test(x.protocol)?x.href:''}catch{return''}};
function musicCode(link,official){
  const u=webLink(link);if(!u)return'';
  const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount();let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;
  const qr=`<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="二维码"><rect x="-3" y="-3" width="${n+6}" height="${n+6}" fill="#fff"/><path d="${d}" fill="#2b2030"/></svg>`;
  // 揭晓后在正式网站上换成官方 Spotify 码；加载失败就留着二维码。谜题里不用它，因为标志会泄底
  const m=/^https:\/\/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist|artist|episode|show)\/(\w{22})/.exec(u);
  return`<div class="code">${qr}${official&&m&&window.HOSTED?`<img class="spot" alt="Spotify 码" src="https://scannables.scdn.co/uri/plain/png/ffffff/black/640/spotify:${m[1]}:${m[2]}">`:''}</div>`;
}
function wireCode(root){const i=root.querySelector('.spot');if(i){const show=()=>{if(i.naturalWidth)i.parentNode.classList.add('has')};i.complete?show():i.onload=show}}
const listen=u=>webLink(u)?`<a class="btn ghost" target="_blank" rel="noopener noreferrer" href="${esc(webLink(u))}">去听听看</a>`:'';
function giftHTML(g,style){
  const p=t=>t?`<p>${esc(t)}</p>`:'',h=t=>t?`<h2 id="ct">${esc(t)}</h2>`:'',ic=`<img class="ic" alt="" src="${icon(g.type,style)}">`;
  if(g.type=='photo')return`<div class="pola"><img alt="${esc(g.title||'照片')}" src="${esc(g.img)}"></div>${h(g.title||'送你一张照片')}${p(g.text)}`;
  if(g.type=='book')return`${g.img?`<img class="cover" alt="封面" src="${esc(g.img)}">`:ic}${h(g.title)}${g.author?`<small>${esc(g.author)}</small>`:''}${p(g.text)}${g.isbn?`<small>ISBN ${esc(g.isbn)}</small>`:''}`;
  if(g.type=='music')return`${g.link?musicCode(g.link,true):ic}${h(g.title)}${g.artist?`<small>${esc(g.artist)}</small>`:''}${p(g.text)}${listen(g.link)}`;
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
  const reveal=async(giveup)=>{try{const r=await ask('',giveup);if(!r.ok)return toast(r.error||'再试一次');done?.(r.gift.type);show(r.gift,!solved);open()}catch{err()}};
  if(solved||q.mode=='direct')return reveal(true);
  const frame=(t,sub,body)=>{card.innerHTML=head+`<h2 id="ct" tabindex="-1" autofocus>${t}</h2><p class="tip">${sub}</p>${body}<p class="say" role="status"></p><div class="row"><button class="link" id="skip" hidden>直接看答案</button><button class="link" data-shut>先放一放</button></div>`;$('skip').onclick=()=>reveal(true);open()};
  let bad=0;
  const say=t=>{const e=card.querySelector('.say');if(e)e.textContent=t};
  const tryIt=async(a,won)=>{try{const r=await ask(a);if(!live())return;if(r.ok){done?.(r.gift.type);won?won(r.gift):show(r.gift,true);return true}if(r.locked)return toast(r.error);bad++;say(['有数字不对，再算算','还差一点，从第一道算式重新看看','没关系，也可以直接看答案'][Math.min(bad,3)-1]);card.classList.remove('no-no');void card.offsetWidth;card.classList.add('no-no');if(bad>=3)$('skip').hidden=false}catch{err()}return false};
  if(q.mode=='jigsaw'){
    frame('拼拼看，会是什么？','拖动拼图块，放到对的位置会自动吸住','<div id="jig"></div>');
    setTimeout(()=>{if(live()&&$('skip'))$('skip').hidden=false},25000);
    return jigsaw($('jig'),q,n=>say(n),()=>tryIt('done'));
  }
  if(q.mode=='scratch'){
    let r;try{r=await ask('')}catch{return err()}if(!r.ok)return toast(r.error||'再试一次');
    frame('刮刮看，里面是什么？','用手指或鼠标刮开这层纸',`<div class="scratch"><div class="under" aria-hidden="true">${giftHTML(r.gift,style).replaceAll('id="ct"','')}</div><canvas id="foil"></canvas></div>`);
    $('skip').hidden=false;$('skip').textContent='全部刮开';
    return scratch($('foil'),()=>{if(live()){done?.(r.gift.type);show(r.gift,true)}});
  }
  const hint=q.hint?`<p class="clue">提示：${esc(q.hint)}</p>`:'';
  if(q.mode=='code'){
    frame('一个神秘的码','扫一扫，看它会带你去哪里',`${musicCode(q.link)}${hint}<a class="btn ghost" target="_blank" rel="noopener noreferrer" href="${esc(webLink(q.link))}">扫不了？点这里打开</a><p class="tip gap">去过了再回来揭晓</p><button class="btn" id="seen">揭晓礼物</button>`);
    $('seen').onclick=()=>tryIt('');return;
  }
  // 图案密码：每个图案填一个数字，长数字跟着亮出来，算完才发现它是 ISBN
  const pic=i=>`<img alt="${SYMS[i][0]}" src="${symbol(i,style)}">`,used=[...new Set(q.eqs.map(e=>e[0]))];
  frame('一串神秘的数字','每个图案代表 0 到 9 里的一个数字，从第一道算式开始推',
    `<div class="row13">${q.row.map(i=>`<span data-s="${i}">${pic(i)}<b></b></span>`).join('')}</div>${hint}<form id="guess">${q.eqs.map(([a,op,b,n])=>`<div class="eq">${pic(a)}<i>${op}</i>${pic(b)}<i>=</i><i class="n">${n}</i><label>${pic(a)}<i>是</i><input data-v="${a}" id="v-${a}" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="${SYMS[a][0]}代表的数字"></label></div>`).join('')}<button class="btn">这串数字是……</button></form>`);
  const val=()=>Object.fromEntries(used.map(i=>[i,$('v-'+i).value]));
  $('guess').oninput=e=>{const t=e.target;t.value=t.value.normalize('NFKC').replace(/\D/g,'');const v=val();card.querySelectorAll('.row13 span').forEach(x=>{const n=v[x.dataset.s];x.querySelector('b').textContent=n;x.classList.toggle('on',n!=='')});say('');if(t.value!==''){const all=[...card.querySelectorAll('[data-v]')],nx=all[all.indexOf(t)+1];if(nx&&nx.value==='')nx.focus()}};
  $('guess').onsubmit=e=>{e.preventDefault();const v=val();if(used.some(i=>v[i]===''))return say('还有图案没算出来');
    tryIt(q.row.map(i=>v[i]).join(''),g=>{card.innerHTML=head+`<h2 id="ct">算对了！</h2><div class="isbn">${esc(g.isbn)}</div><p>这串数字，好像印在什么东西的背面……<br>可以先去搜搜看，也可以直接揭晓。</p><button class="btn" id="aha">原来是 ISBN，揭晓</button><div class="row"><button class="link" data-shut>先放一放</button></div>`;$('aha').onclick=()=>show(g,true);$('aha').focus()})};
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
