{
const TYPES=['song','photo','book','moment','food','thanks','letter'];
// 示例内容，正式版由送礼物的人填写
const GIFTS={
 winter:[['推荐给你的一首歌','Let It Snow','Dean Martin 唱的版本。外面越冷，听起来越暖和。'],['印象最深的一张照片','门口的那只猫','它围着红围巾，等我们回家的样子，我一直记得。'],['推荐给你的一本书','《姆明谷的冬天》','托芙·扬松写的。一个人醒在冬天里，也能交到新朋友。'],['难忘的一个瞬间','第一次一起看雪','你伸手去接雪花，说它比想象中轻。'],['想带你去吃','热乎乎的一锅汤面','加一个溏心蛋，青菜多一点，我请客。'],['一直想说的谢谢','谢谢你听我说废话','那些很晚的电话，我都记得。'],['写给你的一封信','亲爱的小鱼','七扇窗都亮了。愿你这个冬天有人陪、有热汤喝，也有好梦做。']],
 summer:[['推荐给你的一首歌','《遇见》','孙燕姿唱的。适合戴上耳机，在傍晚的海边慢慢走。'],['印象最深的一张照片','海边的小水獭','它拿着冰淇淋，比我们还会过夏天。'],['推荐给你的一本书','《夏日书》','托芙·扬松写的。一座小岛，一个奶奶，一个很长的夏天。'],['难忘的一个瞬间','突然下起的那场雨','我们躲在骑楼下，等雨停，结果聊了一个下午。'],['想带你去吃','一碗热辣辣的叻沙','吃完再来一份红豆冰，刚刚好。'],['一直想说的谢谢','谢谢你陪我走路','三十二度的天气，你也没有抱怨过一句。'],['写给你的一封信','亲爱的小鱼','七扇窗都开了。愿你的夏天有海风、有冰淇淋，还有我这个朋友。']]};
const $=i=>document.getElementById(i),world=$('world'),dlg=$('dlg'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let style='book',theme='winter',opened=new Set([0]),scene='',icons=[],timer;
function draw(){
  const key=style+'-'+theme,c=LOOK[key],k=brush(style=='book',theme=='winter'?'#12264f':'#571338'),b=document.body;
  b.className=style;
  for(const[n,v]of[['sky',c.sky],['title',c.title],['ink','#40291f'],['acc',c.acc],['acc2',c.acc2]])b.style.setProperty('--'+n,v);
  const art=(theme=='winter'?winterScene:summerScene)(k,c),box=[0,-300,1600,1480],pic=a=>`<img alt="" src="${picture(k,box,a,true)}">`;
  scene=picture(k,box,art,true);
  icons=TYPES.map(t=>picture(k,[-4,-4,110,110],ICONS[t](k)));
const doors=DOORS.map(([x,y,w,h],i)=>{
    const L=r=>`<span class="leaf ${r?'r':'l'}" style="background-image:url(&quot;${leaf(k,theme,c,w/2,h,r,i==6)}&quot;)"></span>`;
    return`<button class="door${opened.has(i)?' open':''}" id="door-${i+1}" data-i="${i}" aria-label="第 ${i+1} 天" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><span class="in"><img alt="" src="${icons[i]}"></span>${L(0)}${L(1)}<span class="no">${i+1}</span></button>`}).join('');
  // 剪纸版分层：每层是一张纸，沿底边的折线依次立起来；绘本版是一整页画
  world.innerHTML=style=='book'?pic(art)+doors:art.split('<!--|').map((p,i)=>{
    const[,n,y,a]=i?/^(\w+)\|(\d+)-->([^]*)/.exec(p):[0,'back','0',p];
    return`<div class="sheet ${+y?'rise':''}" style="transform-origin:800px ${y}px;animation-delay:${.1+i*.13}s">${pic(a)}${n=='house'?doors:''}</div>`}).join('');
  $('s-'+style).checked=$('t-'+theme).checked=true;
  $('air').innerHTML=many(16,i=>{const s=6+rnd(i)*9,p=theme=='summer';return`<i class="fall" style="left:${rnd(i+3)*100}%;width:${s*(p?1.4:1)}px;height:${s}px;background:${p?['#ff9db0','#fff6e2'][i%2]:'#fffdf6'};border-radius:${p?'80% 10% 80% 10%':'50%'};animation-duration:${11+rnd(i+8)*10}s;animation-delay:${-rnd(i+6)*20}s"></i>`});
}
function fit(){
  const m=document.querySelector('main'),W=m.clientWidth,H=m.clientHeight,s=Math.max(W/1600,Math.min(H/1000,W/470));
  world.style.transform=`translate(${(W-1600*s)/2}px,${H-1000*s}px) scale(${s})`;
}
function card(i){
  const[a,t,p]=GIFTS[theme][i];
  $('card').innerHTML=(i==1?`<div class="pola"><div id="shot"></div></div>`:`<img alt="" src="${icons[i]}">`)+`<small>第 ${i+1} 天，${a}</small><h2 id="ct">${t}</h2><p>${p}</p><button id="shut">收好</button>`;
  if(i==1){$('shot').style.backgroundImage=`url("${scene}")`;$('shot').style.backgroundPosition='-497px -965px'}
  $('shut').onclick=()=>dlg.close();dlg.showModal();
}
world.addEventListener('click',e=>{
  const d=e.target.closest('.door');if(!d)return;const i=+d.dataset.i,was=opened.has(i);
  opened.add(i);d.classList.add('open');clearTimeout(timer);timer=setTimeout(card,was||calm?0:800,i);
  if(opened.size==7)$('sub').textContent='七扇窗都亮了';
});
dlg.addEventListener('click',e=>{if(e.target==dlg)dlg.close()});
$('dock').addEventListener('change',e=>{if(e.target.name=='style')style=e.target.value;else theme=e.target.value;clearTimeout(timer);history.replaceState(null,'','#'+style+'-'+theme);draw()});
function route(){const m=/^#(book|paper)-(winter|summer)$/.exec(location.hash);if(m)[,style,theme]=m;draw()}
addEventListener('hashchange',route);
const ro=new ResizeObserver(fit);ro.observe(document.querySelector('main'));
route();fit();
}
