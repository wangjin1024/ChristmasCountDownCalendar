// 页面流程：制作（/ 和 /e/钥匙）与收礼物（/c/编号）。
{
const HOST=!!window.HOSTED,path=location.pathname,KEY='cal-draft-v2';
const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC',today=()=>Core.todayIn(cal?.tz||tz);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const MODE={direct:['直接看','打开窗就能看到'],jigsaw:['拼图','切成拼图块，拼好才知道是什么'],sudoku:['数独密码','解出 9×9 数独里的彩色格子，拼成一串数字，最后发现是 ISBN'],code:['神秘的码','朋友扫了才知道是一首歌'],checkin:['到场打卡','走到那个地方，手机定位对上才能揭晓'],scratch:['刮刮卡','刮开一层纸，才知道写了什么']};
let kept={};
let cal=null,sel=0,editKey='',screen='make',friend=null;
const blank=()=>({to:'',from:'',theme:'summer',n:8,start:Core.todayIn(tz),tz,days:Array.from({length:8},()=>({}))});
async function api(p,method='GET',body){const r=await fetch(p,{method,headers:body?{'Content-Type':'application/json'}:{},body:body&&JSON.stringify(body)}),o=await r.json();if(!r.ok&&!o.locked)throw new Error(o.error||'出错了');return o}

/* ---------- 示例 ---------- */
function snap(theme,box){return new Promise(ok=>{
  const{art}=sceneArt(theme,8),im=new Image();im.onerror=()=>ok('');
  im.onload=()=>{try{const c=document.createElement('canvas');c.width=900;c.height=900;c.getContext('2d').drawImage(im,box[0],box[1]+300,box[2],box[2],0,0,900,900);ok(c.toDataURL('image/jpeg',.85))}catch{ok('')}};
  im.src=picture(BOX,art,true)})}
async function sample(){
  const c={...blank(),to:'小鱼',from:'阿橘'};
  const[a,b]=await Promise.all([snap('summer',[575,738,158]),snap('winter',[890,735,190])]);
  c.days=[{type:'photo',mode:'jigsaw',size:3,img:a,title:'海边的小水獭',text:'它拿着冰淇淋，比我们还会过夏天。'},
   {type:'music',mode:'code',title:'遇见',artist:'孙燕姿',link:'https://open.spotify.com/search/%E5%AD%99%E7%87%95%E5%A7%BF%20%E9%81%87%E8%A7%81',hint:'记得把声音打开',text:'适合戴上耳机，傍晚在海边慢慢走。'},
   {type:'book',mode:'sudoku',level:'mid',title:'The Little Prince',author:'Antoine de Saint-Exupéry',isbn:'9780156012195',hint:'不着急，只解彩色格子也可以',text:'这是英文版，睡前读几页刚刚好。'},
   {type:'truth',mode:'scratch',title:'我对你的第一印象',text:'以为你很酷，结果你开口第一句是问我哪里有好吃的。'},
   {type:'plan',mode:'scratch',title:'一起去看一次日出',when:'明年春天',text:'我负责闹钟，你负责早餐。'},
   {type:'place',mode:'checkin',radius:300,skip:true,title:'鱼尾狮公园',spot:'1.2868, 103.8545',hint:'有位朋友天天对着海湾吐水，我们第一张合照就在它面前。',text:'那天的风很大，照片里我们头发都是乱的。再来拍一张吧。'},
   {type:'photo',mode:'direct',size:3,img:b,title:'门口的雪人',text:'以后找个下雪的地方，我们也堆一个。'},
   {type:'bless',mode:'direct',text:'今年最后一扇窗也打开了。谢谢你陪我走到这里，明年也请多多关照。'}];
  return c;
}

/* ---------- 快速版：7 天都预设好，一次只问一个问题 ---------- */
const PICK={
  truth:['我对你的第一印象','一直没好意思告诉你的一件事','你做过最让我感动的事','我最佩服你的一点','我欠你的一句谢谢'],
  place:['我们第一次见面的地方','我们最常去的那家店','想带你去的地方'],
  plan:['一起去看一次日出','一起去一座没去过的城市','每个月好好吃一顿饭','一起学一样新东西'],
  bless:['愿你新的一年，有人陪你吃饭，有歌陪你走路，有好梦陪你睡觉。','愿你想做的事都做得成，不想做的事都推得掉。','谢谢你陪我走到这里，明年也请多多关照。']};
const picks=(t,k)=>`<div class="picks" role="group" aria-label="点一个直接用">${PICK[t].map(x=>`<button type="button" data-fill="${k}" aria-pressed="${cal.days[sel][k]==x}">${x}</button>`).join('')}</div>`;
const QUICK=[
  ['photo','哪张照片，你一看就会笑？','会切成拼图，TA 拼好才看得到',(f,p)=>p('选一张照片')+f('text','背后的故事（可选）','那天发生了什么',{area:1})],
  ['music','哪首歌，想让 TA 也听听？','只写歌名就行',f=>f('title','歌名','例如：遇见')+f('link','歌曲链接（可选，填了会变成神秘的码）','粘贴 Spotify 或其他音乐链接',{at:'type="url" inputmode="url"'})],
  ['book','哪本书，你想塞到 TA 手里？','只写书名就行',f=>f('title','书名','例如：小王子')+f('isbn','ISBN（可选，填了会变成数独）','书背面条码下的 13 位数字',{at:'inputmode="numeric"'})],
  ['place','选一个地方，让 TA 去打卡','TA 只看到线索，走到那里才揭晓',f=>placeHTML()+f('title','地点名字（到了才显示）','搜到后会自动填')+'<div class="f"><span>给 TA 的线索</span></div>'+picks('place','hint')+f('hint','也可以自己写线索','例如：我们第一次一起看海的地方')+f('text','到了以后告诉 TA（可选）','一段回忆，或者：礼物藏在长椅下面',{area:1})],
  ['truth','说一句真心话','选一个话题，写下你的回答',f=>picks('truth','title')+f('title','话题','也可以自己写一个')+f('text','你的真心话','写给 TA 看的，放心说',{area:1})],
  ['plan','明年想和 TA 一起做什么？','点一个，或者自己写',f=>picks('plan','title')+f('title','约定','例如：一起去看日出')],
  ['bless','最后一天，送 TA 一句祝福','点一个直接用，也可以改几个字',f=>picks('bless','text')+f('text','祝福','愿你……',{area:1})]];
const quick=()=>cal.quick!=null;
const presets=()=>[...QUICK.map(([type])=>({type,mode:type=='photo'?'jigsaw':type=='place'?'checkin':'scratch',size:3,...(type=='place'?{radius:300}:{}),...(type=='truth'?{title:PICK.truth[0]}:{})})),{}];
const written=()=>cal.days.some(d=>d.img||d.text||d.link||d.isbn||d.title&&d.type!='truth');
function startQuick(){cal={...cal,n:7,days:presets(),quick:0};kept={};sel=0;save();make()}
function step(n){cal.quick=Math.max(0,Math.min(8,n));sel=Math.max(0,Math.min(6,cal.quick-1));save();show();$('panel').scrollTop=0;scrollTo(0,0);$('q-t')?.focus({preventScroll:true})}
function quickEditor(){
  const n=cal.quick,d=cal.days[sel];
  const nav=t=>`<div class="row nav">${n?'<button type="button" class="link" id="q-back">上一步</button>':'<button type="button" class="link" id="q-leave">我想自己慢慢搭</button>'}${n>0&&n<8&&Core.missing(d)?'<button type="button" class="link" id="q-skip">先跳过</button>':''}<button type="button" class="btn" id="q-next">${t}</button></div>`;
  if(!n){$('editor').innerHTML=`<p class="tip">填好名字，接下来 7 个问题，一天一份惊喜。</p>${nav('开始')}`;return}
  if(n==8){
    const left=dates().filter((_,i)=>Core.missing(cal.days[i])).length;
    $('editor').innerHTML=`<h2 id="q-t" tabindex="-1">${left?`还差 ${left} 天`:'都写好啦'}</h2><p class="tip">${left?'点一下没写的那天，补上就能生成':'可以先预览，也可以直接生成链接发给 TA'}</p><div class="sum">${dates().map((x,i)=>{const e=cal.days[i],m=Core.missing(e);return`<button type="button" data-day="${i}"><img alt="" src="${icon(e.type)}"><b>${Core.short(x)}</b><span class="${m?'todo':''}">${m||esc(e.title||e.text||TYPE[e.type])}</span></button>`}).join('')}</div><div class="row nav"><button type="button" class="link" id="q-back">上一步</button><button type="button" class="link" id="q-leave">去细调每一天</button></div>`;return}
  const[type,ask,tip,form]=QUICK[sel],F=Core.FIELDS[type];if(type=='place'&&d.mode!='checkin')Object.assign(d,{mode:'checkin',radius:300});
  $('editor').innerHTML=`<div class="dots" role="img" aria-label="第 ${n} 天，共 7 天">${QUICK.map((_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</div><div class="ask"><img alt="" src="${icon(type)}"><div><small>${Core.short(dates()[sel])}</small><h2 id="q-t" tabindex="-1">${ask}</h2><p class="tip">${tip}</p></div></div>${form((k,l,p,o)=>field(k,l,p,{max:F[k],...o}),photo)}${nav(n==7?'写好了':'下一个')}`;
}
/* ---------- 制作 ---------- */
const save=()=>{if(!editKey&&!store.set(KEY,cal))toast('草稿太大，浏览器存不下了，请别关闭页面')};
const dates=()=>Array.from({length:cal.n},(_,i)=>Core.addDays(cal.start,i));
function title(c){$('title').textContent=calName(c);const e=Core.addDays(c.start,c.n-1);$('sub').textContent=`${Core.short(c.start)}到${Core.short(e)}，每天开一扇窗`}
function makeStage(){title(cal);drawStage(cal,dates().map((date,i)=>{const d=cal.days[i];return{date,sel:i==sel,icon:d.type&&!Core.missing(d)?d.type:'',label:Core.missing(d)||'已填好'}}))}
function strip(){
  $('strip').innerHTML=dates().map((d,i)=>`<button type="button" class="date" data-day="${i}" aria-pressed="${i==sel}"><b>${+d.slice(8)}</b><span>${cal.days[i].type?(Core.missing(cal.days[i])?'待填':TYPE[cal.days[i].type].slice(0,2)):'空'}</span></button>`).join('');
  const left=dates().filter((_,i)=>Core.missing(cal.days[i])).length;$('left').textContent=!cal.to?'还没写朋友的名字':left?`还有 ${left} 天没填好`:'都填好了，可以送出';
}
const field=(k,label,ph,o={})=>`<label class="f" for="d-${k}"><span>${label}</span>${o.area?`<textarea autocomplete="off" id="d-${k}" data-k="${k}" rows="3" maxlength="${o.max}" placeholder="${ph}">${esc(cal.days[sel][k])}</textarea>`:`<input autocomplete="off" id="d-${k}" data-k="${k}" maxlength="${o.max}" placeholder="${ph}" value="${esc(cal.days[sel][k])}" ${o.at||''}>`}</label>`;
const photo=l=>{const d=cal.days[sel];return`<div class="up">${d.img?`<img alt="已上传" src="${esc(d.img)}">`:''}<label class="btn ghost" for="d-img">${d.img?'换一张':l}<input type="file" id="d-img" accept="image/*"></label></div>`};
function editor(){
  if(quick()){quickEditor();return openMap()}
  const d=cal.days[sel],t=d.type,F=Core.FIELDS[t]||{},f=(k,l,p,o)=>field(k,l,p,{max:F[k],...o});
  const forms={
    photo:()=>photo('上传照片')+f('title','照片的名字','例如：海边那天')+f('text','想说的话','背后的故事',{area:1}),
    book:()=>f('title','书名','例如：小王子')+f('author','作者','解开后才会显示')+f('isbn','ISBN（数独密码的谜底）','书背面条码下的 13 位数字',{at:'inputmode="numeric"'})+f('link','豆瓣链接（可选）','不填就用 ISBN 自动找',{at:'type="url" inputmode="url"'})+f('hint','小提示（可选）','别说破这是一本书')+f('text','推荐理由','为什么想送给 TA',{area:1})+photo('上传封面（可选）'),
    music:()=>f('title','歌名','例如：遇见')+f('artist','歌手','解开后才会显示')+f('link','歌曲链接（会变成神秘的码）','粘贴 Spotify 或其他音乐链接',{at:'type="url" inputmode="url"'})+f('hint','小提示（可选）','别说破这是一首歌')+f('text','想说的话','为什么是这首歌',{area:1}),
    truth:()=>picks('truth','title')+f('title','话题','选一个，或者自己写')+f('text','你的真心话','写给 TA 看的，放心说',{area:1}),
    bless:()=>picks('bless','text')+f('text','写一段祝福','愿你……',{area:1}),
    plan:()=>picks('plan','title')+f('title','约定或愿望','例如：一起去看日出')+f('when','什么时候','例如：明年春天')+f('text','想说的话','我负责闹钟，你负责早餐',{area:1}),
    place:()=>f('title','这是哪里','例如：第一次见面的咖啡馆')+placeHTML()+f('spot','位置（也可以直接贴经纬度）','例如 1.2868, 103.8545')+f('hint','给朋友的线索（猜出去哪里）','例如：我们第一次一起看海的地方',{area:1})+f('text','到了以后告诉 TA','一段回忆，或者：礼物藏在左边第二张长椅下面',{area:1})+photo('上传照片（可选）')};
  $('editor').innerHTML=`<div class="row head"><h2>${Core.short(dates()[sel])}送什么？</h2>${t?'<button type="button" class="link" id="wipe">清空这一天</button>':''}</div><div class="types">${Object.keys(TYPE).map(k=>`<button type="button" data-type="${k}" aria-pressed="${k==t}"><img alt="" src="${icon(k)}">${TYPE[k]}</button>`).join('')}</div>`+(t?forms[t]()+`<h3>朋友怎么打开它？</h3><div class="modes">${Core.MODES[t].map(m=>`<button type="button" data-mode="${m}" aria-pressed="${m==d.mode}"><b>${MODE[m][0]}</b><span>${MODE[m][1]}</span></button>`).join('')}</div>${d.mode=='jigsaw'?`<div class="seg" role="group" aria-label="拼图块数">${[3,4].map(n=>`<button type="button" data-size="${n}" aria-pressed="${(d.size||3)==n}">${n*n} 块</button>`).join('')}</div>`:''}${d.mode=='sudoku'?`<div class="seg" role="group" aria-label="数独难度">${[['easy','简单'],['mid','中等'],['hard','困难']].map(([k,t])=>`<button type="button" data-level="${k}" aria-pressed="${(d.level||'mid')==k}">${t}</button>`).join('')}</div>`:''}${d.mode=='checkin'?`<div class="seg" role="group" aria-label="离多近算到">${[[100,'100 米内'],[300,'300 米内'],[1000,'1 公里内']].map(([k,t])=>`<button type="button" data-radius="${k}" aria-pressed="${(d.radius||100)==k}">${t}</button>`).join('')}</div><div class="seg" role="group" aria-label="去不了怎么办">${[[0,'必须到现场'],[1,'去不了也能看']].map(([k,t])=>`<button type="button" data-skip="${k}" aria-pressed="${!!d.skip==!!k}">${t}</button>`).join('')}</div>`:''}<div class="row"><p id="miss" role="status"></p><button type="button" class="btn ghost" id="try">试玩这一天</button></div>`:'<p class="tip">先选一种礼物，再填内容。</p>');
  status();openMap();
}
function status(){const m=Core.missing(cal.days[sel]);if($('miss')){$('miss').textContent=m;$('try').disabled=!!m}
  if($('map')){const u=mapLink(cal.days[sel].spot);$('map').hidden=!u;if(u)$('map').href=u;showSpot(cal.days[sel].spot)}}
function touch(){
  // 快速版里填了链接或 ISBN，就自动换成对应的谜题
  if(quick()){const d=cal.days[sel];if(d.type=='music')d.mode=d.link?'code':'scratch';if(d.type=='book')d.mode=d.isbn?'sudoku':'scratch'}
  document.querySelectorAll('[data-fill]').forEach(b=>b.setAttribute('aria-pressed',cal.days[sel][b.dataset.fill]==b.textContent));
  save();makeStage();strip();status()}
function show(){const b=document.body.classList;b.toggle('quick',quick());b.toggle('q0',cal.quick===0);b.toggle('q8',cal.quick===8);strip();editor();makeStage()}
// 记下选好的位置；name 是搜到的名字
function setSpot([a,b],name){const d=cal.days[sel];d.spot=`${a.toFixed(5)}, ${b.toFixed(5)}`;if($('d-spot'))$('d-spot').value=d.spot;if(name){d.title=name.slice(0,60);$('d-title').value=d.title}touch()}
const openMap=()=>{if($('map-box'))mountMap(cal.days[sel].spot,p=>setSpot(p))};
let found=[];
async function find(){
  const q=$('find').value.trim(),go=$('find-go'),box=$('found');if(!q)return $('find').focus();
  go.disabled=true;box.innerHTML='<p class="tip">正在找……</p>';
  try{found=await searchPlace(q);if(!box.isConnected)return;box.innerHTML=found.length?found.map((x,i)=>`<button type="button" data-found="${i}"><b>${esc(x.name)}</b><span>${esc(x.full)}</span></button>`).join(''):'<p class="tip">没找到。换个名字，或者直接在地图上点一下</p>'}
  catch{box.innerHTML='<p class="tip">搜索暂时用不了，可以直接在地图上点一下</p>'}
  go.disabled=false;
}
function pick(i){if(quick())return step(i+1);sel=i;show()}
function basics(){
  $('to').value=cal.to;$('from').value=cal.from;$('start').value=cal.start;
  for(const k of['theme','n'])document.querySelectorAll(`[name=${k}]`).forEach(e=>e.checked=e.value==cal[k]);
  if(sel>=cal.n)sel=0;
}
function make(){
  screen='make';document.body.classList.remove('view');$('panel').hidden=false;$('sim').hidden=$('keep').hidden=$('own').hidden=true;basics();show();fit();$('quick').hidden=!!editKey||quick();
  $('send').textContent=editKey?'保存修改':'生成分享链接';$('remove').hidden=!editKey;$('demo').hidden=$('clear').hidden=!!editKey;
}
async function shrink(file){
  const u=URL.createObjectURL(file);
  try{const im=new Image();im.src=u;await im.decode();
    for(const[m,q]of[[1200,.82],[900,.75],[700,.65]]){const s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,im.width*s);c.height=Math.max(1,im.height*s);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',q);if(d.length<4.8e5)return d}
    throw 0}finally{URL.revokeObjectURL(u)}
}
$('panel').addEventListener('input',e=>{const t=e.target,k=t.dataset.k;
  if(k){cal.days[sel][k]=t.value;return touch()}
  if(t.id=='to'||t.id=='from'){cal[t.id]=t.value;touch()}});
$('panel').addEventListener('change',async e=>{const t=e.target;
  if(t.id=='d-img'&&t.files[0]){const i=sel;try{cal.days[i].img=await shrink(t.files[0])}catch{return toast('这张图片打不开，换一张试试')}save();if(i==sel)editor();makeStage();strip();return}
  if(t.id=='start'){if(Core.isDate(t.value)){cal.start=t.value;save();show()}return}
  if(['theme','n'].includes(t.name)){cal[t.name]=t.name=='n'?+t.value:t.value;if(sel>=cal.n)sel=0;save();show()}});
$('panel').addEventListener('keydown',e=>{if(e.key=='Enter'&&!e.isComposing&&e.target.id=='find'){e.preventDefault();return find()}if(e.key=='Enter'&&!e.isComposing&&quick()&&e.target.matches('input:not([type=file])')){e.preventDefault();$('q-next')?.click()}});
$('panel').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=cal.days[sel],x=b.dataset;
  if(x.day)return pick(+x.day);
  if(b.id=='find-go')return find();
  if(x.found){const p=found[x.found];$('found').innerHTML='';setSpot([p.lat,p.lng],p.name);return showSpot(d.spot,true)}
  if(x.fill){d[x.fill]=b.textContent;$('d-'+x.fill).value=d[x.fill];return touch()}
  if(b.id=='q-back')return step(cal.quick-1);
  if(b.id=='q-skip')return step(cal.quick+1);
  if(b.id=='q-next'){const m=cal.quick?Core.missing(d):cal.to.trim()?'':'写上朋友的名字吧';if(m){toast(m);return(cal.quick?$('editor').querySelector(d.type=='place'&&!d.spot?'#find':'[data-k]'):$('to')).focus()}return step(cal.quick+1)}
  if(b.id=='q-leave'){delete cal.quick;if(!written())cal.days=blank().days;save();return make()}
  if(b.id=='quick'){if(written()&&x.sure!='1'){x.sure='1';const old=b.textContent;b.textContent='会盖掉现在的内容，再点一次';setTimeout(()=>{x.sure='';b.textContent=old},3500);return}return startQuick()}
  if(x.type){if(x.type!=d.type){// 换类型就是空白表单；换回来时还能找回这一天刚才填的
    if(d.type)kept[sel+d.type]=d;cal.days[sel]=kept[sel+x.type]||{type:x.type,mode:Core.MODES[x.type][1],size:3}}save();editor();makeStage();strip();$('editor').querySelector(`[data-type=${x.type}]`).focus();return}
  if(x.mode||x.size||x.level){if(x.mode)d.mode=x.mode;else if(x.level)d.level=x.level;else d.size=+x.size;save();editor();touch();$('editor').querySelector(x.mode?`[data-mode=${x.mode}]`:x.level?`[data-level=${x.level}]`:`[data-size="${x.size}"]`).focus();return}
  if(x.radius||x.skip){if(x.radius)d.radius=+x.radius;else d.skip=x.skip=='1';editor();touch();$('editor').querySelector(x.radius?`[data-radius="${x.radius}"]`:`[data-skip="${x.skip}"]`).focus();return}
  if(b.id=='wipe'){if(x.sure!='1'){x.sure='1';b.textContent='确定清空？再点一次';return}for(const t in TYPE)delete kept[sel+t];cal.days[sel]={};editor();touch();toast(Core.short(dates()[sel])+'已清空');return}
  if(b.id=='mine'){b.disabled=true;b.textContent='正在定位……';try{const p=await whereAmI();d.spot=`${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;if(cal.days[sel]==d){setSpot([p.lat,p.lng]);showSpot(d.spot,true)}else save();if(p.acc>200)toast('定位不太准，请在地图上核对一下')}catch(e){toast(e.message)}b.disabled=false;b.textContent='用我现在的位置';return}
  if(b.id=='try'){const c={...cal,days:cal.days.slice(0,cal.n)},i=sel,date=dates()[i];return play({puzzle:Core.view(c,date,'try').days[i].puzzle,date,fake:fakeAt(d),ask:async(a,g)=>Core.solve(c,date,i,a,g)})}
  if(b.id=='preview')return preview();
  if(b.id=='keep-try'){const days=cal.days.slice(0,cal.n);if(days.some(d=>Core.missing(d)))return toast('把每一天都填好，就能看纪念图了');return showKeepsake(cal,async()=>days,b,editKey&&backLink(editKey.split('.')[0]))}
  if(b.id=='demo'||b.id=='clear'){if(cal.days.some(d=>d.type)&&x.sure!='1'){x.sure='1';const old=b.textContent;b.textContent='会盖掉现在的内容，再点一次';setTimeout(()=>{x.sure='';b.textContent=old},3500);return}cal=b.id=='demo'?await sample():blank();kept={};sel=0;save();make();return}
  if(b.id=='remove'){if(x.sure!='1'){x.sure='1';b.textContent='删掉就找不回来了，再点一次';return}try{await api('/api/edit/'+editKey,'DELETE');location.href='/'}catch(e){toast(e.message)}return}
  if(b.id=='send')return send(b);
});
async function send(b){
  let c;try{c=Core.clean({...cal,days:cal.days.slice(0,cal.n)})}catch(e){const i=dates().findIndex((_,i)=>Core.missing(cal.days[i]));if(cal.to&&i>=0)pick(i);else{if(quick())step(0);$('to').focus()}return toast(e.message)}
  if(!HOST){$('card').innerHTML='<h2 id="ct">内容都填好了</h2><p>这里是试玩版，还不能生成给朋友的链接。网站部署上线后，点这个按钮就会得到专属链接。</p><div class="row"><button class="btn" data-shut>知道了</button></div>';return dlg().showModal()}
  b.disabled=true;
  try{const r=editKey?await api('/api/edit/'+editKey,'PUT',c):await api('/api/calendars','POST',c);editKey=r.key;
    const u=location.origin+'/c/'+r.id,k=location.origin+'/e/'+r.key;history.replaceState(null,'','/e/'+r.key);
    try{localStorage.removeItem(KEY)}catch{}delete cal.quick;make();
    $('card').innerHTML=`<h2 id="ct">日历做好了</h2><label class="f" for="u-c"><span>发给${esc(c.to)}的链接</span><input id="u-c" readonly value="${esc(u)}"></label><button class="btn" data-copy="u-c">复制链接</button><label class="f" for="u-e"><span>你自己的编辑链接，请收好，别发给朋友</span><input id="u-e" readonly value="${esc(k)}"></label><button class="btn ghost" data-copy="u-e">复制编辑链接</button><div class="row"><button class="link" data-shut>关闭</button></div>`;dlg().showModal();
  }catch(e){toast(e.message)}finally{b.disabled=false}
}

// 制作的人不在现场，试玩时可以假装到了
const fakeAt=d=>{const p=d.mode=='checkin'&&Core.geo(d.spot);return p?{lat:p[0],lng:p[1],acc:0}:null};
/* ---------- 收礼物 ---------- */
// 纪念图二维码的链接：#keep 表示扫开后直接看纪念图
const backLink=id=>location.origin+'/c/'+id+'#keep';
// src: {view(), solve(day,answer,giveup), id, now?}
async function openAs(src){
  friend=src;src.done=new Map(src.id?Object.entries(store.get('opened-'+src.id)||{}):[]);screen='view';document.body.classList.add('view');$('panel').hidden=true;await refresh();fit();
}
async function refresh(){const v=friend.v=await friend.view();title(v);friendStage()}
function friendStage(){const v=friend.v;$('own').hidden=!friend.id;$('keep').hidden=!v.days.every(d=>d.open&&d.puzzle&&(friend.scan||friend.done.has(d.date)));drawStage(v,v.days.map((d,i)=>{const got=friend.done.has(d.date)&&d.open&&d.puzzle;return{date:d.date,icon:got?friend.done.get(d.date):'',can:d.open&&!got,label:got?'已打开':d.open?'可以打开':'还没到日子'}}))}
async function askDay(me,i,a,g){
  const d=me.v.days[i];
  // 打卡成功的位置只记在朋友自己的手机上，用来重看
  const k='spot-'+(me.id||'')+d.date,r=await me.solve(i,a||me.id&&store.get(k)||me[k]||'',g);if(r.ok&&a?.lat!=null){me[k]=a;if(me.id)store.set(k,a)}return r;
}
// 重新取一遍每天的礼物，画纪念图用
async function collect(me){
  const out=[];for(let i=0;i<me.v.n;i++){const r=await askDay(me,i,'',true);if(!r.ok&&me.done.has(me.v.days[i].date))throw{say:`${Core.short(me.v.days[i].date)}那天要重新打一次卡，才能画进来`};
    // 扫码的人没到过现场，不透露地点
    out.push(r.ok?r.gift:{type:'place',title:'秘密地点',text:'到现场打过卡才能看到'})}return out;
}
async function tap(i,el){
  if(!friend.v.days[i].open)try{await refresh()}catch{}
  const d=friend.v.days[i];
  if(!d.open){el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');return toast(`${Core.short(d.date)}才能打开，还有 ${d.wait} 天`)}
  if(!d.puzzle)return toast('这一天还没填好');
  const me=friend,solved=me.done.has(d.date);
  play({puzzle:d.puzzle,date:d.date,solved,fake:me.fake?.(i),ask:(a,g)=>askDay(me,i,a,g),done(type){if(!me.done.has(d.date)&&TYPE[type]){me.done.set(d.date,type);if(me.id)store.set('opened-'+me.id,Object.fromEntries(me.done));if(friend==me)friendStage()}}});
}
function preview(){
  const c={...cal,to:cal.to||'朋友',days:cal.days.slice(0,cal.n)};let now=today();if(Core.diff(now,c.start)<0||Core.diff(now,Core.addDays(c.start,c.n-1))>0)now=c.start;
  const src={view:async()=>Core.view(c,src.now,'try'),solve:async(i,a,g)=>Core.solve(c,src.now,i,a,g),fake:i=>fakeAt(c.days[i]),now};
  const bar=()=>{$('sim-day').textContent=Core.short(src.now);$('prev').disabled=Core.diff(src.now,c.start)<0;$('next').disabled=src.now==Core.addDays(c.start,c.n-1)};
  const go=n=>{src.now=Core.addDays(src.now,n);bar();refresh()};$('prev').onclick=()=>go(-1);$('next').onclick=()=>go(1);$('back').onclick=()=>make();
  $('sim').hidden=false;bar();openAs(src);scrollTo(0,0);
}
$('world').addEventListener('click',e=>{const b=e.target.closest('.door');if(!b)return;const i=+b.dataset.i;screen=='make'?pick(i):tap(i,b)});
$('dlg').addEventListener('click',e=>{const c=e.target.closest('[data-copy]');
  if(c){const i=$(c.dataset.copy);navigator.clipboard.writeText(i.value).then(()=>c.textContent='已复制',()=>{i.select();toast('请手动复制')})}
  if(e.target==$('dlg')&&!$('jig')&&!$('foil')||e.target.closest('[data-shut]'))$('dlg').close()});
$('dlg').addEventListener('close',stopPlay);
$('keep').onclick=()=>{const me=friend;showKeepsake(me.v,()=>collect(me),$('keep'),me.id&&backLink(me.id))};
// 字体按用到的字分片下载，不挡住页面先显示
const font=document.createElement('link');font.rel='stylesheet';font.href='fonts/xiaolai.css';document.head.append(font);
const ro=new ResizeObserver(fit);ro.observe($('stage'));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&screen=='view'&&friend?.id)refresh().catch(()=>{})});
async function boot(){
  const m=HOST&&/^\/(c|e)\/([\w.-]+)$/.exec(path);
  try{
    if(m&&m[1]=='c'){const id=m[2],u='/api/c/'+id;await openAs({id,scan:location.hash=='#keep',view:()=>api(u),solve:(day,answer,giveup)=>api(u+'/solve','POST',{day,answer,giveup})});if(friend.scan&&!$('keep').hidden)$('keep').click();return}
    if(m){editKey=m[2];cal=(await api('/api/edit/'+editKey)).cal;cal.days=Array.from({length:8},(_,i)=>cal.days[i]||{});return make()}
  }catch(e){$('title').textContent='打不开这本日历';$('sub').textContent=e.message;$('panel').hidden=true;document.body.classList.add('view');drawStage({theme:'winter',n:7},[]);return fit()}
  const d=store.get(KEY);cal=d&&Core.isDate(d.start)&&Core.goodTz(d.tz)&&d.days?.length==8?{...blank(),...d,days:d.days.map(Core.cleanDay)}:HOST?{...blank(),n:7,days:presets(),quick:0}:await sample();if(!(Number.isInteger(cal.quick)&&cal.quick>=0&&cal.quick<9))delete cal.quick;else sel=Math.max(0,Math.min(6,cal.quick-1));make();
}
boot();
}
