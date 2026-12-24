// 纪念图：全部拆开后，把小屋和每天的内容画成一张长图，可以存进相册。
const loadImg=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=src});
// c: 日历的名字、主题、日期；gifts: 每天揭晓后的礼物。返回 JPEG 的 data URL
async function keepsake(c,gifts){
  const W=1080,M=48,CW=W-2*M,P=58,FONT='"Xiaolai SC","Yuanti SC","PingFang SC","Microsoft YaHei",sans-serif',SUB='#75594b';
  const all=JSON.stringify([c,gifts.map(g=>({...g,img:''}))])+'给朋友的天惊喜月日到送约定照片书音乐祝福地点真心话想听扫一扫0123456789年·—';
  await Promise.race([document.fonts.load('30px "Xiaolai SC"',all).catch(()=>{}),new Promise(r=>setTimeout(r,8000))]);
  const{c:look,k,art}=sceneArt(c.theme,c.n),n=k.doors.length;
  const[scene,frame,cream,wax_,icons,photos,leaves]=await Promise.all([
    loadImg(picture(BOX,art,true)),loadImg(rough(INK,9)),loadImg(wax('#fffaf0','#ecd9b4',0)),loadImg(wax(look.acc,'#5a1420')),
    Promise.all(gifts.map(g=>loadImg(icon(g.type)))),Promise.all(gifts.map(g=>g.img?loadImg(g.img):null)),
    Promise.all(k.doors.map(([,,w,h],i)=>Promise.all([0,1].map(r=>loadImg(leaf(k,c.theme,look,w/2,h,r,i==n-1))))))]);
  const cv=document.createElement('canvas'),g=cv.getContext('2d');
  const font=s=>{g.font=`${s}px ${FONT}`};
  // 折行：中文逐字断，英文按单词断，标点不放行首
  const wrap=(t,size,max)=>{font(size);const out=[];for(const para of String(t).split('\n')){let line='';
    for(let w of para.match(/[A-Za-z0-9'’\-.&]+|\s+|[^]/gu)||[]){
      if(line&&g.measureText(line+w).width>max&&!/^[，。！？；：、）》”’,.!?;:)…]$/.test(w)){out.push(line.trimEnd());line='';if(/^\s+$/.test(w))continue}
      while(g.measureText(w).width>max){let j=w.length;while(j>1&&g.measureText(w.slice(0,j)).width>max)j--;out.push(w.slice(0,j));w=w.slice(j)}
      line+=w}out.push(line)}return out};
  const block=(rows,max)=>rows.filter(r=>r[0]).flatMap(([t,size,color,gap=0])=>wrap(t,size,max).map((text,i)=>({text,size,color,h:size*1.42+(i?0:gap)})));
  const tall=b=>b.reduce((s,l)=>s+l.h,0);
  const put=(b,x,y,align)=>{g.textAlign=align;g.textBaseline='alphabetic';for(const l of b){y+=l.h;font(l.size);g.fillStyle=l.color;g.fillText(l.text,x,y-l.size*.36)}};
  // 蜡笔边框：九宫格拉伸
  const box=(x,y,w,h)=>{g.save();g.beginPath();g.roundRect?g.roundRect(x+9,y+9,w-18,h-18,24):g.rect(x+9,y+9,w-18,h-18);g.fillStyle='#fffaf0';g.fill();g.clip();for(let yy=y;yy<y+h;yy+=325)g.drawImage(cream,x,yy,w,325);g.restore();
    const s=frame.width,q=s/4,e=56,X=[x,x+e,x+w-e],Y=[y,y+e,y+h-e],DW=[e,w-2*e,e],DH=[e,h-2*e,e],SX=[0,q,s-q],SW=[q,s-2*q,q];
    for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(a!=1||b!=1)g.drawImage(frame,SX[a],SX[b],SW[a],SW[b],X[a],Y[b],DW[a],DH[b])};
  const qr=link=>{const u=webLink(link);if(!u)return null;try{const q=qrcode(0,'M');q.addData(u);q.make();return q}catch{return null}};
  const cards=gifts.map((d,i)=>{
    const date=Core.short(Core.addDays(c.start,i)),im=photos[i],kick=[`${date} · ${TYPE[d.type]}`,30,SUB];
    const rows=[kick,[d.type=='bless'?'':d.title,50,INK,6],
      [d.author||d.artist||d.when,32,SUB],[d.text,d.type=='bless'||d.type=='truth'?42:37,INK,12],[d.type=='book'&&d.isbn?'ISBN '+d.isbn:'',28,SUB,10]];
    if(im&&d.type!='book'){
      const s=Math.min(700/im.width,760/im.height),w=im.width*s,h=im.height*s,b=block(rows,CW-2*P);
      return{h:P+h+100+tall(b)+P-10,draw(y){const cx=W/2;g.save();g.translate(cx,y+P+(h+70)/2);g.rotate(i%2?.022:-.022);g.shadowColor='#0004';g.shadowBlur=16;g.shadowOffsetY=6;g.fillStyle='#fff';g.fillRect(-w/2-24,-h/2-35,w+48,h+82);g.shadowColor='transparent';g.drawImage(im,-w/2,-h/2-12,w,h);g.restore();put(b,cx,y+P+h+92,'center')}};
    }
    const code=d.type=='music'?qr(d.link):null,cover=im?Math.min(190/im.width,270/im.height):0,iw=cover?im.width*cover:160,ih=cover?im.height*cover:160,cq=code?190:0;
    const b=block(rows,CW-2*P-iw-40-(cq?cq+30:0)),h=Math.max(tall(b),ih,cq?cq+44:0),flip=i%2&&!cq;
    return{h:h+2*P,draw(y){const x=M+P,ix=flip?W-M-P-iw:x;y+=P;g.drawImage(cover?im:icons[i],ix,y+(h-ih)/2,iw,ih);put(b,flip?x:x+iw+40,y+(h-tall(b))/2,'left');
      if(cq){const m=code.getModuleCount(),u=cq/(m+4),qx=W-M-P-cq,qy=y+(h-cq-44)/2;g.fillStyle='#fff';g.fillRect(qx,qy,cq,cq);g.fillStyle='#2b2030';for(let r=0;r<m;r++)for(let q=0;q<m;q++)if(code.isDark(r,q))g.fillRect(qx+(q+2)*u,qy+(r+2)*u,u+.4,u+.4);put([{text:'扫一扫去听',size:26,color:SUB,h:40}],qx+cq/2,qy+cq+4,'center')}}};
  });
  const HEAD=1200,GAP=34,FOOT=170,H=HEAD+cards.reduce((s,x)=>s+x.h+GAP,0)+FOOT;
  // 手机浏览器的画布有上限，太长就整体缩小
  const z=Math.min(1,Math.sqrt(15e6/(W*H)),16000/H);cv.width=Math.floor(W*z);cv.height=Math.floor(H*z);g.scale(z,z);
  g.fillStyle='#fff1d3';g.fillRect(0,0,W,H);
  // 小屋：窗户全开，亮着灯，里面是当天的礼物
  g.save();g.beginPath();g.rect(0,0,W,HEAD);g.clip();g.scale(1.2,1.2);g.translate(-350,40);g.drawImage(scene,...BOX);
  k.doors.forEach(([x,y,w,h],i)=>{const l=g.createRadialGradient(x+w/2,y+h*.6,4,x+w/2,y+h*.6,h*.7);l.addColorStop(0,'#fff6cf');l.addColorStop(1,'#ffc860');g.fillStyle=l;g.fillRect(x,y,w,h);
    const s=Math.min(w*.88,h*.86);g.drawImage(icons[i],x+(w-s)/2,y+(h-s)/2,s,s);const o=w/2*.47;
    g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(leaves[i][0],0,0,o,h);g.restore();g.save();g.translate(x+w,y);g.scale(-1,1);g.drawImage(leaves[i][1],-o,0,o,h);g.restore()});
  g.restore();
  const head=block([[`给${c.to||'朋友'}的 ${c.n} 天惊喜`,66,INK],[`${+c.start.slice(0,4)}年 ${Core.short(c.start)}到${Core.short(Core.addDays(c.start,c.n-1))}`,34,SUB,4]],820);
  font(66);const bw=Math.min(980,Math.max(620,...head.map(l=>{font(l.size);return g.measureText(l.text).width}))+110);box((W-bw)/2,34,bw,tall(head)+56);put(head,W/2,58,'center');
  let y=HEAD-46;
  cards.forEach((d,i)=>{box(M,y,CW,d.h);d.draw(y);
    g.save();g.beginPath();g.arc(M+22,y+22,42,0,7);g.clip();g.drawImage(wax_,M-30,y-30,336,104);g.restore();g.beginPath();g.arc(M+22,y+22,42,0,7);g.lineWidth=5;g.strokeStyle=INK;g.stroke();
    put([{text:String(+Core.addDays(c.start,i).slice(8)),size:44,color:'#fff',h:60}],M+22,y-8,'center');y+=d.h+GAP});
  put(block([[c.from?`—— ${c.from} 送的`:'每一天都送给你',40,INK]],CW),W/2,y+30,'center');
  return cv.toDataURL('image/jpeg',.9);
}
// 做好后弹出来：手机上能直接分享或长按保存，电脑上下载
async function showKeepsake(c,gifts,btn){
  const old=btn.textContent;btn.disabled=true;btn.textContent='正在画……';
  try{
    const u=await keepsake(c,await gifts()),name=`surprise-${c.start}.jpg`,file=new File([await(await fetch(u)).blob()],name,{type:'image/jpeg'});
    $('card').innerHTML=`<h2 id="ct">这 ${c.n} 天，都在这里了</h2><p class="tip">点按钮保存，手机上也可以长按图片存进相册</p><img class="keep" alt="纪念图，包含每天的内容" src="${u}"><div class="row stick"><button class="link" data-shut>关闭</button><button class="btn" id="keep-save">保存图片</button></div>`;
    $('keep-save').onclick=async()=>{
      if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))try{return await navigator.share({files:[file]})}catch(e){if(e.name=='AbortError')return}
      const a=document.createElement('a'),b=URL.createObjectURL(file);a.href=b;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(b),6e4)};
    dlg().showModal();dlg().scrollTop=0;
  }catch(e){toast(e?.say||'没画出来，再试一次')}
  btn.disabled=false;btn.textContent=old;
}
