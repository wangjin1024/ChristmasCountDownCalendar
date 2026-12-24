// 纪念图：全部拆开后，把小屋和每天的内容画成一张长图或九宫格，可以存进相册。
const loadImg=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=src});
// c: 日历的名字、主题、日期；gifts: 每天揭晓后的礼物。
// 图片和字体只准备一次，返回 {long(), grid()}，各画出一张 JPEG 的 data URL
// link: 朋友的链接，画成角落的二维码；还没生成链接时不画
async function keepsake(c,gifts,link){
  const FONT='"Xiaolai SC","Yuanti SC","PingFang SC","Microsoft YaHei",sans-serif',SUB='#75594b';
  const all=JSON.stringify([c,gifts.map(g=>({...g,img:''}))])+'给朋友的新年倒数日历来自礼物每一天都是你月到约定照片书音乐祝福地点真心话想听扫一扫，重新打开这本日历0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz,.\'年·—…';
  await Promise.race([document.fonts.load('30px "Xiaolai SC"',all).catch(()=>{}),new Promise(r=>setTimeout(r,8000))]);
  const{c:look,k,art}=sceneArt(c.theme,c.n),n=k.doors.length;
  const[scene,frame,cream,wax_,icons,photos,leaves]=await Promise.all([
    loadImg(picture(BOX,art,true)),loadImg(rough(INK,9)),loadImg(wax('#fffaf0','#ecd9b4',0)),loadImg(wax(look.acc,'#5a1420')),
    Promise.all(gifts.map(g=>loadImg(icon(g.type)))),Promise.all(gifts.map(g=>g.img?loadImg(g.img):null)),
    Promise.all(k.doors.map(([,,w,h],i)=>Promise.all([0,1].map(r=>loadImg(leaf(k,c.theme,look,w/2,h,r,i==n-1))))))]);
  let cv,g;const paper=(w,h)=>{cv=document.createElement('canvas');cv.width=w;cv.height=h;g=cv.getContext('2d')},jpg=()=>cv.toDataURL('image/jpeg',.9);paper(1,1);
  const font=s=>{g.font=`${s}px ${FONT}`};
  // 折行：中文逐字断，英文按单词断，标点不放行首
  const wrap=(t,size,max)=>{font(size);const out=[];for(const para of flat(t).split('\n')){let line='';
    for(let w of para.match(/[A-Za-z0-9'’\-.&]+|\s+|[^]/gu)||[]){
      if(line&&g.measureText(line+w).width>max&&!/^[，。！？；：、）》”’,.!?;:)…]$/.test(w)){out.push(line.trimEnd());line='';if(/^\s+$/.test(w))continue}
      while(g.measureText(w).width>max){let j=w.length;while(j>1&&g.measureText(w.slice(0,j)).width>max)j--;out.push(w.slice(0,j));w=w.slice(j)}
      line+=w}out.push(line)}return out};
  const block=(rows,max)=>rows.filter(r=>r[0]).flatMap(([t,size,color,gap=0])=>wrap(t,size,max).map((text,i)=>({text,size,color,h:size*1.42+(i?0:gap)})));
  const tall=b=>b.reduce((s,l)=>s+l.h,0);
  const put=(b,x,y,align)=>{g.textAlign=align;g.textBaseline='alphabetic';for(const l of b){y+=l.h;font(l.size);g.fillStyle=l.color;g.fillText(l.text,x,y-l.size*.36)}};
  // 蜡笔边框：九宫格拉伸
  const box=(x,y,w,h)=>{fill(x,y,w,h);edge(x,y,w,h)};
  const fill=(x,y,w,h)=>{g.save();g.beginPath();g.roundRect?g.roundRect(x+9,y+9,w-18,h-18,24):g.rect(x+9,y+9,w-18,h-18);g.fillStyle='#fffaf0';g.fill();g.clip();for(let yy=y;yy<y+h;yy+=325)g.drawImage(cream,x,yy,w,325);g.restore()};
  const edge=(x,y,w,h)=>{const s=frame.width,q=s/4,e=56,X=[x,x+e,x+w-e],Y=[y,y+e,y+h-e],DW=[e,w-2*e,e],DH=[e,h-2*e,e],SX=[0,q,s-q],SW=[q,s-2*q,q];
    for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(a!=1||b!=1)g.drawImage(frame,SX[a],SX[b],SW[a],SW[b],X[a],Y[b],DW[a],DH[b])};
  const qr=(link,level='M')=>{const u=webLink(link);if(!u)return null;try{const q=qrcode(0,level);q.addData(u);q.make();return q}catch{return null}};
  // 二维码，四周留白
  const stamp=(code,x,y,s,quiet=2)=>{const m=code.getModuleCount(),u=s/(m+quiet*2);g.fillStyle='#fff';g.fillRect(x,y,s,s);g.fillStyle='#2b2030';for(let r=0;r<m;r++)for(let q=0;q<m;q++)if(code.isDark(r,q))g.fillRect(x+(q+quiet)*u,y+(r+quiet)*u,u+.4,u+.4)};
  // 落款：左边写来自谁，右下角是回到这本日历的二维码
  const home=link?qr(link,'L'):null,HOME=236;
  const sign=(W,M,y,size)=>{if(!home)return put(block([[BY,size,INK]],W-2*M),W/2,y+(size>42?-6:30),'center');
    const b=block([[BY,size+6,INK],[T('扫一扫，重新打开这本日历','Scan to open this calendar again'),32,SUB,8]],W-2*M-HOME-40);put(b,M+14,y+(HOME-tall(b))/2,'left');stamp(home,W-M-HOME,y,HOME,3);g.lineWidth=5;g.strokeStyle=INK;g.strokeRect(W-M-HOME,y,HOME,HOME)};
  // 小屋：窗户全开，亮着灯，里面是当天的礼物。(sx,sy) 是场景里的左上角，z 是放大倍数
  const house=(x0,y0,w0,h0,sx,sy,z,round=0)=>{
    g.save();g.beginPath();round&&g.roundRect?g.roundRect(x0,y0,w0,h0,round):g.rect(x0,y0,w0,h0);g.clip();g.translate(x0,y0);g.scale(z,z);g.translate(-sx,-sy);g.drawImage(scene,...BOX);
    k.doors.forEach(([x,y,w,h],i)=>{const l=g.createRadialGradient(x+w/2,y+h*.6,4,x+w/2,y+h*.6,h*.7);l.addColorStop(0,'#fff6cf');l.addColorStop(1,'#ffc860');g.fillStyle=l;g.fillRect(x,y,w,h);
      const s=Math.min(w*.88,h*.86);g.drawImage(icons[i],x+(w-s)/2,y+(h-s)/2,s,s);const o=w/2*.47;
      g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(leaves[i][0],0,0,o,h);g.restore();g.save();g.translate(x+w,y);g.scale(-1,1);g.drawImage(leaves[i][1],-o,0,o,h);g.restore()});
    g.restore()};
  // 角上的日期签，例如 DEC 25；(x,y) 是左边中点
  const MONTH=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const badge=(i,x,y)=>{const d=Core.addDays(c.start,i),t=`${MONTH[+d.slice(5,7)-1]} ${+d.slice(8)}`,h=64;font(40);const w=g.measureText(t).width+44,shape=()=>{g.beginPath();g.roundRect?g.roundRect(x,y-h/2,w,h,20):g.rect(x,y-h/2,w,h)};
    g.save();shape();g.clip();g.fillStyle=look.acc;g.fill();g.drawImage(wax_,x-20,y-52,336,104);g.restore();shape();g.lineWidth=5;g.strokeStyle=INK;g.stroke();put([{text:t,size:40,color:'#fff',h:56}],x+w/2,y-28,'center')};
  const NAME=calName(c),SPAN=[c.start,Core.addDays(c.start,c.n-1)].map(d=>Core.short(d)).join(T('到',' to ')),BY=c.from?T(`来自${c.from}的礼物`,`A gift from ${c.from}`):T('每一天都是给你的礼物','Every day is a gift for you');

  function long(){
  const W=1080,M=48,CW=W-2*M,P=58;
  const cards=gifts.map((d,i)=>{
    const im=photos[i],kick=[TYPE[d.type],30,SUB];
    const rows=[kick,[d.type=='bless'?'':d.title,50,INK,6],
      [d.author||d.artist||d.when,32,SUB],[d.text,d.type=='bless'||d.type=='truth'?42:37,INK,12],[d.type=='book'&&d.isbn?'ISBN '+d.isbn:'',28,SUB,10]];
    if(im&&d.type!='book'){
      const s=Math.min(700/im.width,760/im.height),w=im.width*s,h=im.height*s,b=block(rows,CW-2*P);
      return{h:P+h+100+tall(b)+P-10,draw(y){const cx=W/2;g.save();g.translate(cx,y+P+(h+70)/2);g.rotate(i%2?.022:-.022);g.shadowColor='#0004';g.shadowBlur=16;g.shadowOffsetY=6;g.fillStyle='#fff';g.fillRect(-w/2-24,-h/2-35,w+48,h+82);g.shadowColor='transparent';g.drawImage(im,-w/2,-h/2-12,w,h);g.restore();put(b,cx,y+P+h+92,'center')}};
    }
    const code=d.type=='music'?qr(d.link):null,cover=im?Math.min(190/im.width,270/im.height):0,iw=cover?im.width*cover:160,ih=cover?im.height*cover:160,cq=code?190:0;
    const b=block(rows,CW-2*P-iw-40-(cq?cq+30:0)),h=Math.max(tall(b),ih,cq?cq+44:0),flip=i%2&&!cq;
    return{h:h+2*P,draw(y){const x=M+P,ix=flip?W-M-P-iw:x;y+=P;g.drawImage(cover?im:icons[i],ix,y+(h-ih)/2,iw,ih);put(b,flip?x:x+iw+40,y+(h-tall(b))/2,'left');
      if(cq){const qx=W-M-P-cq,qy=y+(h-cq-44)/2;stamp(code,qx,qy,cq);put([{text:T('扫一扫去听','Scan to listen'),size:26,color:SUB,h:40}],qx+cq/2,qy+cq+4,'center')}}};
  });
  const HEAD=1200,GAP=34,FOOT=home?HOME+56:170,H=HEAD+cards.reduce((s,x)=>s+x.h+GAP,0)+FOOT;
  // 手机浏览器的画布有上限，太长就整体缩小
  const z=Math.min(1,Math.sqrt(15e6/(W*H)),16000/H);paper(Math.floor(W*z),Math.floor(H*z));g.scale(z,z);
  g.fillStyle='#fff1d3';g.fillRect(0,0,W,H);
  house(0,0,W,HEAD,350,-40,1.2);
  const head=block([[NAME,66,INK],[T(`${+c.start.slice(0,4)}年 ${SPAN}`,`${SPAN}, ${Core.addDays(c.start,c.n-1).slice(0,4)}`),34,SUB,4]],820);
  font(66);const bw=Math.min(980,Math.max(620,...head.map(l=>{font(l.size);return g.measureText(l.text).width}))+110);box((W-bw)/2,34,bw,tall(head)+56);put(head,W/2,58,'center');
  let y=HEAD-46;
  cards.forEach((d,i)=>{box(M,y,CW,d.h);d.draw(y);
badge(i,M-22,y+20);y+=d.h+GAP});
  sign(W,M,y,40);
  return jpg();
  }

  // 九宫格：日历在正中，8 天围一圈；7 天是上 2、左右各 1、下 3
  function grid(){
    const S=1620,M=42,GAP=30,C=(S-2*M-2*GAP)/3,at=i=>M+i*(C+GAP),half=(S-2*M-GAP)/2;
    const cells=[...(c.n==8?[0,1,2].map(i=>[at(i),M,C]):[0,1].map(i=>[M+i*(half+GAP),M,half])),[at(0),at(1),C],[at(2),at(1),C],...[0,1,2].map(i=>[at(i),at(2),C])];
    // 放不下就缩小字号，再放不下就截断
    const fit=(rows,w,h)=>{let b;for(const z of[1,.9,.8,.7,.6]){b=even(rows.map(([t,s,...o])=>[t,s*z,...o]),w);if(tall(b)<=h)return b}
      while(b.length>1&&tall(b)>h)b.pop();const l=b[b.length-1];font(l.size);while(l.text&&g.measureText(l.text+'…').width>w)l.text=l.text.slice(0,-1);l.text+='…';return b};
    // 每段都收窄到行数不变的最小宽度，免得最后一行只剩一个字
    const even=(rows,w)=>rows.filter(r=>r[0]).flatMap(r=>{let b=block([r],w);const n=b.length;if(n>1)for(let x=w-10;x>w*.55;x-=10){const t=block([r],x);if(t.length>n)break;b=t}return b});
    const FOOT=home?HOME+34:92;paper(S,S+FOOT);g.fillStyle='#fff1d3';g.fillRect(0,0,S,S+FOOT);
    cells.forEach(([x,y,w],i)=>{
      const d=gifts[i],im=photos[i],cx=x+w/2,pic=im&&d.type!='book';box(x,y,w,C);
      if(pic){
        // 照片铺满上半格，裁掉多余的边
        const cap=fit([[d.title,40,INK],[d.text,30,SUB,2]],w-104,132),ih=C-62-(cap.length?tall(cap)+12:0),iw=w-60,s=Math.max(iw/im.width,ih/im.height),sw=iw/s,sh=ih/s;
        g.save();g.beginPath();g.roundRect?g.roundRect(x+30,y+30,iw,ih,16):g.rect(x+30,y+30,iw,ih);g.clip();g.drawImage(im,(im.width-sw)/2,(im.height-sh)*.4,sw,sh,x+30,y+30,iw,ih);g.restore();
        if(cap.length)put(cap,cx,y+30+ih+8,'center');
      }else{
        const cover=im?Math.min(200/im.width,190/im.height):0,pw=cover?im.width*cover:128,ph=cover?im.height*cover:128,wish=d.type=='bless'||d.type=='truth';
        const b=fit([[d.type=='bless'?'':d.title,46,INK],[d.author||d.artist||d.when,30,SUB],[d.text,wish?40:35,INK,8]],w-112,C-92-ph-16),top=y+(C-ph-16-tall(b))/2;
        g.drawImage(cover?im:icons[i],cx-pw/2,top,pw,ph);put(b,cx,top+ph+16,'center');
      }
      badge(i,x-12,y+30);
    });
    const x=at(1),y=at(1);house(x+9,y+9,C-18,C-18,370,28,(C-18)/860,26);edge(x,y,C,C);
    const t=fit([[NAME,38,INK],[SPAN,26,SUB,1]],C-120,100),tw=Math.max(...t.map(l=>{font(l.size);return g.measureText(l.text).width}))+52;
    g.beginPath();g.roundRect?g.roundRect(x+(C-tw)/2,y+26,tw,tall(t)+18,18):g.rect(x+(C-tw)/2,y+26,tw,tall(t)+18);g.fillStyle='#fffaf0';g.fill();g.lineWidth=4;g.strokeStyle=INK;g.stroke();put(t,x+C/2,y+34,'center');
    sign(S,M,S-8,46);
    return jpg();
  }
  return{long,grid};
}
// 做好后弹出来，可以切换九宫格和长图；手机上能直接分享或长按保存，电脑上下载
async function showKeepsake(c,gifts,btn,link){
  btn.disabled=true;btn.textContent=T('正在画……','Drawing…');
  try{
    const art=await keepsake(c,await gifts(),link),done={};let now;
    const make=async kind=>done[kind]||={u:now=art[kind](),file:new File([await(await fetch(now)).blob()],`surprise-${c.start}-${kind}.jpg`,{type:'image/jpeg'})};
    const first=await make('grid');
    $('card').innerHTML=`<h2 id="ct">${T(`这 ${c.n} 天，都在这里了`,`All ${c.n} days, in one place`)}</h2><div class="seg" role="group" aria-label="${T('版式','Layout')}"><button type="button" data-kind="grid" aria-pressed="true">${T('九宫格','Grid')}</button><button type="button" data-kind="long" aria-pressed="false">${T('长图','Long')}</button></div><img class="keep" alt="${T('纪念图，包含每天的内容','Keepsake with every day\'s gift')}" src="${first.u}"><p class="tip">${link?T('手机上也可以长按图片保存','On a phone, you can also press and hold the image to save it'):T('生成分享链接后，图的角落会多一个二维码，扫了能回到这本日历','Once you create the share link, a QR code back to this calendar appears in the corner')}</p><div class="row stick"><button class="link" data-shut>${T('关闭','Close')}</button><button class="btn" id="keep-save">${T('保存图片','Save image')}</button></div>`;
    let file=first.file;const img=$('card').querySelector('.keep');
    $('card').querySelectorAll('[data-kind]').forEach(b=>b.onclick=async()=>{try{const r=await make(b.dataset.kind);file=r.file;img.src=r.u;$('card').querySelectorAll('[data-kind]').forEach(x=>x.setAttribute('aria-pressed',x==b))}catch{toast(T('没画出来，再试一次','That didn\'t work. Please try again'))}});
    $('keep-save').onclick=async()=>{
      if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))try{return await navigator.share({files:[file]})}catch(e){if(e.name=='AbortError')return}
      const a=document.createElement('a'),b=URL.createObjectURL(file);a.href=b;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(b),6e4)};
    dlg().showModal();dlg().scrollTop=0;
  }catch(e){toast(e?.say||T('没画出来，再试一次','That didn\'t work. Please try again'))}
  btn.disabled=false;label(btn);
}
