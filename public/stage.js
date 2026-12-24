// 舞台：把场景画成房子，窗户是按钮。只负责显示，不管规则。
const ICON={photo:'photo',book:'book',music:'song',bless:'thanks',plan:'moment',place:'place'};
const TYPE={photo:'照片',book:'书',music:'音乐',bless:'祝福',plan:'约定',place:'地点'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const $=i=>document.getElementById(i);
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let iconCache={};
function icon(type,style){const key=style+type;return iconCache[key]||=picture(brush(style=='book'),[-4,-4,110,110],ICONS[ICON[type]](brush(style=='book')))}
function sceneArt(style,theme,n){
  const c=LOOK[style+'-'+theme],k=brush(style=='book',theme=='winter'?'#12264f':'#571338');k.doors=doorsFor(n);
  return{c,k,art:(theme=='winter'?winterScene:summerScene)(k,c)};
}
// 蜡笔质感的界面：涂色块当背景，歪歪的线框当边框，同样只渲染一次
const wax=(c,dark,n=34)=>picture(brush(true),[0,0,420,130],`<rect x="-20" y="-20" width="460" height="170" fill="${c}"/>`+many(n,i=>{const x=i*(520/n)-60;return`<path d="M${x} 150Q${x+30+rnd(i)*16} 60 ${x+70+rnd(i+5)*20} -20" fill="none" stroke="${i%3?dark:'#fff'}" stroke-opacity="${i%3?.3:.16}" stroke-width="${5+rnd(i+9)*6}"/>`}));
const rough=(c,w)=>picture(brush(true),[0,0,160,160],`<g fill="none" stroke="${c}" stroke-linejoin="round" stroke-linecap="round"><path d="M34 13Q80 9 128 13Q148 16 147 36Q151 80 146 126Q143 147 124 147Q80 150 34 146Q13 144 13 124Q10 80 13 34Q15 14 34 13Z" stroke-width="${w}"/><path d="M30 17Q80 14 131 16Q146 20 144 40Q147 84 143 129" stroke-width="${w*.55}" stroke-opacity=".7"/></g>`);
const dress=c=>{for(const[k,v]of Object.entries({wax:wax(c.acc,'#5a1420'),honey:wax('#ffdc8a','#d98a2b'),cream:wax('#fffaf0','#ecd9b4',0),'r-ink':rough(INK,9),'r-acc':rough(c.acc,13),'r-line':rough('#b89468',8)}))document.body.style.setProperty('--'+k,`url("${v}")`)};
const BOX=[0,-300,1600,1480];
let drawn='';
// days: [{date, open, icon, can, sel}]；同一场景只重画窗户状态
function drawStage(cal,days){
  const{style,theme,n}=cal,key=[style,theme,n].join(),w=$('world');
  if(key!=drawn){
    drawn=key;const{c,k,art}=sceneArt(style,theme,n),b=document.body;b.classList.toggle('book',style=='book');b.classList.toggle('paper',style!='book');
    for(const[a,v]of[['sky',c.sky],['title',c.title],['acc',c.acc],['acc2',c.acc2]])b.style.setProperty('--'+a,v);
    if(style=='book')dress(c);
    const pic=a=>`<img alt="" src="${picture(k,BOX,a,true)}">`;
    const doors=k.doors.map(([x,y,ww,h],i)=>{
      const L=r=>`<span class="leaf ${r?'r':'l'}" style="background-image:url(&quot;${leaf(k,theme,c,ww/2,h,r,i==n-1)}&quot;)"></span>`;
      return`<button class="door" id="door-${i}" data-i="${i}" style="left:${x}px;top:${y}px;width:${ww}px;height:${h}px"><span class="in"></span>${L(0)}${L(1)}<span class="no"></span></button>`}).join('');
    // 剪纸版：每层一张卡纸，沿底边折线立起来；绘本版是一整页画
    w.innerHTML=style=='book'?pic(art)+doors:art.split('<!--|').map((p,i)=>{
      const[,name,y,a]=i?/^(\w+)\|(\d+)-->([^]*)/.exec(p):[0,'back','0',p];
      return`<div class="sheet ${+y?'rise':''}" style="transform-origin:800px ${y}px;animation-delay:${.1+i*.13}s">${pic(a)}${name=='house'?doors:''}</div>`}).join('');
    $('air').innerHTML=many(16,i=>{const s=6+rnd(i)*9,p=theme=='summer';return`<i class="fall" style="left:${rnd(i+3)*100}%;width:${s*(p?1.4:1)}px;height:${s}px;background:${p?['#ff9db0','#fff6e2'][i%2]:'#fffdf6'};border-radius:${p?'80% 10% 80% 10%':'50%'};animation-duration:${11+rnd(i+8)*10}s;animation-delay:${-rnd(i+6)*20}s"></i>`});
  }
  days.forEach((d,i)=>{const e=$('door-'+i);if(!e)return;
    e.classList.toggle('open',!!d.icon);e.classList.toggle('can',!!d.can);e.classList.toggle('sel',!!d.sel);
    e.querySelector('.no').textContent=+d.date.slice(8);e.setAttribute('aria-label',Core.short(d.date)+(d.icon?'，'+TYPE[d.icon]:'')+(d.label?'，'+d.label:''));
    const src=d.icon?icon(d.icon,style):'',box=e.querySelector('.in');if(box.dataset.k!=style+d.icon){box.dataset.k=style+d.icon;box.innerHTML=src?`<img alt="" src="${src}">`:''}
  });
}
function fit(){const m=$('stage'),W=m.clientWidth,H=m.clientHeight,s=Math.max(W/1600,Math.min(H/1000,W/470));$('world').style.transform=`translate(${(W-1600*s)/2}px,${H-1000*s}px) scale(${s})`}
let toastT;function toast(t){$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),2600)}
