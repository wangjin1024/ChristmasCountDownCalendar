// 舞台：把场景画成房子，窗户是按钮。只负责显示，不管规则。
const ICON={photo:'photo',book:'book',music:'song',bless:'thanks',plan:'moment',place:'place',truth:'truth'};
// 语言：index.html 开头已经选好，写在 <html lang> 上。T(中文, 英文) 取当前语言的文字
const isEn=()=>document.documentElement.lang=='en',T=(zh,en)=>isEn()?en:zh;
// 页面里写死的文字：英文放在 data-en（提示和读屏文字是 data-en-ph、data-en-aria）
const label=e=>{e.dataset.zh??=e.textContent;delete e.dataset.sure;e.textContent=T(e.dataset.zh,e.dataset.en)};
const words=[],speak=f=>{words.push(f);f()}; // 换语言时要重新生成的文字表
function setLang(l){
  document.documentElement.lang=l;Core.use(l);document.querySelectorAll('[data-en]').forEach(label);
  for(const[k,a]of[['Ph','placeholder'],['Aria','aria-label']])document.querySelectorAll(`[data-en-${k.toLowerCase()}]`).forEach(e=>{e.dataset['zh'+k]??=e.getAttribute(a);e.setAttribute(a,e.dataset[T('zh','en')+k])});
  words.forEach(f=>f());
}
setLang(isEn()?'en':'zh-CN');
let TYPE;speak(()=>TYPE=T({photo:'照片',book:'书',music:'音乐',bless:'祝福',plan:'约定',place:'地点',truth:'真心话'},{photo:'Photo',book:'Book',music:'Music',bless:'Wish',plan:'Plan',place:'Place',truth:'Truth'}));
// 下半年做的是迎接下一年，上半年就是当年
const calName=c=>{const e=Core.addDays(c.start,c.n-1),y=+e.slice(0,4)+(+e.slice(5,7)>6);return T(`给${c.to||'朋友'}的${y}新年倒数日历`,`${y} New Year Countdown for ${c.to||'a Friend'}`)};
// 小赖字体的弯撇号占一整格，英文单词里换成直的
const flat=s=>String(s??'').replace(/([A-Za-z])’(?=[A-Za-z])/g,"$1'");
const esc=s=>flat(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const $=i=>document.getElementById(i);
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const iconCache={};
const icon=type=>iconCache[type]||=picture([-4,-4,110,110],ICONS[ICON[type]](BRUSH));
function sceneArt(theme,n,tall){
  const c=LOOK[theme],k={...BRUSH,tall,doors:doorsFor(n)};
  return{c,k,art:(theme=='winter'?winterScene:summerScene)(k,c)};
}
// 蜡笔质感的界面：涂色块当背景，歪歪的线框当边框，同样只渲染一次
const wax=(c,dark,n=34)=>picture([0,0,420,130],`<rect x="-20" y="-20" width="460" height="170" fill="${c}"/>`+many(n,i=>{const x=i*(520/n)-60;return`<path d="M${x} 150Q${x+30+rnd(i)*16} 60 ${x+70+rnd(i+5)*20} -20" fill="none" stroke="${i%3?dark:'#fff'}" stroke-opacity="${i%3?.3:.16}" stroke-width="${5+rnd(i+9)*6}"/>`}));
const rough=(c,w)=>picture([0,0,160,160],`<g fill="none" stroke="${c}" stroke-linejoin="round" stroke-linecap="round"><path d="M34 13Q80 9 128 13Q148 16 147 36Q151 80 146 126Q143 147 124 147Q80 150 34 146Q13 144 13 124Q10 80 13 34Q15 14 34 13Z" stroke-width="${w}"/><path d="M30 17Q80 14 131 16Q146 20 144 40Q147 84 143 129" stroke-width="${w*.55}" stroke-opacity=".7"/></g>`);
const dress=c=>{for(const[k,v]of Object.entries({wax:wax(c.acc,'#5a1420'),honey:wax('#ffdc8a','#d98a2b'),cream:wax('#fffaf0','#ecd9b4',0),'r-ink':rough(INK,9),'r-acc':rough(c.acc,13),'r-line':rough('#b89468',8)}))document.body.style.setProperty('--'+k,`url("${v}")`)};
const BOX=[0,-300,1600,1480];
let drawn='',last;
// 画面放大多少；竖屏时露出中间 560 宽
const zoom=()=>{const m=$('stage'),W=m.clientWidth,H=m.clientHeight,s=Math.max(W/1600,Math.min(H/1000,W/560));return{W,H,s,tall:W/s<760}};
// days: [{date, open, icon, can, sel}]；同一场景只重画窗户状态
function drawStage(cal,days){
  last=[cal,days];const{theme,n}=cal,{tall}=zoom(),key=theme+n+tall,w=$('world');
  if(key!=drawn){
    drawn=key;const{c,k,art}=sceneArt(theme,n,tall);
    for(const[a,v]of[['sky',c.sky],['acc',c.acc],['acc2',c.acc2]])document.body.style.setProperty('--'+a,v);
    dress(c);
    const doors=k.doors.map(([x,y,ww,h],i)=>{
      const L=r=>`<span class="leaf ${r?'r':'l'}" style="background-image:url(&quot;${leaf(k,theme,c,ww/2,h,r,i==n-1)}&quot;)"></span>`;
      return`<button class="door" id="door-${i}" data-i="${i}" style="left:${x}px;top:${y}px;width:${ww}px;height:${h}px"><span class="in"></span>${L(0)}${L(1)}<span class="no"></span></button>`}).join('');
    w.innerHTML=`<img alt="" src="${picture(BOX,art,true)}">`+doors;
    $('air').innerHTML=many(16,i=>{const s=6+rnd(i)*9,p=theme=='summer';return`<i class="fall" style="left:${rnd(i+3)*100}%;width:${s*(p?1.4:1)}px;height:${s}px;background:${p?['#ff9db0','#fff6e2'][i%2]:'#fffdf6'};border-radius:${p?'80% 10% 80% 10%':'50%'};animation-duration:${11+rnd(i+8)*10}s;animation-delay:${-rnd(i+6)*20}s"></i>`});
  }
  days.forEach((d,i)=>{const e=$('door-'+i);if(!e)return;
    e.classList.toggle('open',!!d.icon);e.classList.toggle('can',!!d.can);e.classList.toggle('sel',!!d.sel);
    e.querySelector('.no').textContent=+d.date.slice(8);e.setAttribute('aria-label',Core.short(d.date)+[d.icon&&TYPE[d.icon],d.label].map(x=>x?T('，',', ')+x:'').join(''));
    const src=d.icon?icon(d.icon):'',box=e.querySelector('.in');if(box.dataset.k!=d.icon){box.dataset.k=d.icon;box.innerHTML=src?`<img alt="" src="${src}">`:''}
  });
}
function fit(){const{W,H,s,tall}=zoom();if(last&&!drawn.endsWith(tall))drawStage(...last);$('world').style.transform=`translate(${(W-1600*s)/2}px,${H-1000*s}px) scale(${s})`}
let toastT;function toast(t){$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),2600)}
