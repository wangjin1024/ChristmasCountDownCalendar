// 规则核心：浏览器和服务器共用。日期锁、谜题出题、判题都在这里。
(function(root,make){typeof module=='object'&&module.exports?module.exports=make():root.Core=make()})(this,()=>{
const MODES={photo:['direct','jigsaw'],book:['direct','sudoku','scratch'],music:['direct','code','scratch'],bless:['direct','scratch'],plan:['direct','scratch'],place:['direct','checkin','scratch'],truth:['direct','scratch']};
const FIELDS={photo:{title:40,text:300},book:{title:60,author:40,isbn:20,link:400,hint:120,text:300},music:{title:60,artist:40,link:400,hint:120,text:300},bless:{text:300},plan:{title:60,when:40,text:300},place:{title:60,spot:900,hint:200,text:300},truth:{title:60,text:300}};
const NEED={photo:['img'],book:['title'],music:['title'],bless:['text'],plan:['title'],place:['title'],truth:['title','text']};
const LABEL={img:'照片',title:'名字',text:'祝福',isbn:'ISBN',link:'歌曲链接',spot:'位置',hint:'线索'},SAY={plan:{title:'约定'},truth:{title:'话题',text:'回答'}};
class Bad extends Error{}
const str=(v,n)=>typeof v=='string'?v.trim().slice(0,n):'';
const isDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)==s;
const addDays=(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
const diff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/864e5);
const todayIn=(tz,now=new Date())=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));return`${p.year}-${p.month}-${p.day}`};
const goodTz=tz=>{try{new Intl.DateTimeFormat('en',{timeZone:tz});return typeof tz=='string'&&!!tz}catch{return false}};
function isbn13(s){
  let d=String(s||'').toUpperCase().replace(/[^0-9X]/g,'');
  if(/^\d{9}[\dX]$/.test(d)){
    if([...d].reduce((t,c,i)=>t+(c=='X'?10:+c)*(10-i),0)%11)return'';
    d='978'+d.slice(0,9);d+=(10-[...d].reduce((t,c,i)=>t+c*(i%2?3:1),0)%10)%10;
  }
  return/^97[89]\d{10}$/.test(d)&&[...d].reduce((t,c,i)=>t+c*(i%2?3:1),0)%10==0?d:'';
}
// 位置：认经纬度（小数或度分秒）和带坐标的地图链接，返回 [纬度, 经度]，看不懂就返回 null
function geo(s){
  s=String(s||'').trim();try{s=decodeURIComponent(s)}catch{}
  const N='(-?\\d{1,3}(?:\\.\\d+)?)',P=N+'\\s*[,，]\\s*\\+?'+N,find=r=>new RegExp(r,'i').exec(s);let m,a;
  if(/^https?:/i.test(s))m=find('!3d'+N+'!4d'+N)||find('[?&](?:q|query|ll|sll|coordinate|destination|daddr|center)=(?:loc:)?'+P)||find('@'+P);
  else if(a=[...s.matchAll(/(\d+)\s*°\s*(\d+)\s*['′’]\s*(\d+(?:\.\d+)?)\s*["″”]\s*([NSEW])/gi)],a.length==2)m=[0,...a.map(x=>(+x[1]+x[2]/60+x[3]/3600)*(/[SW]/i.test(x[4])?-1:1))];
  else m=find('^[(（]?\\s*'+P+'\\s*[)）]?$');
  const p=m&&[+m[1],+m[2]];return p&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180?p:null;
}
// 两点距离，单位米
function distance(a,b){const r=Math.PI/180,h=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742e3*Math.asin(Math.min(1,Math.sqrt(h)))}
const place=a=>a&&typeof a=='object'&&Number.isFinite(a.lat)&&Number.isFinite(a.lng)&&Math.abs(a.lat)<=90&&Math.abs(a.lng)<=180?[a.lat,a.lng]:null;
// 手机定位有误差，最多替它多算 100 米
const arrived=(d,a)=>{const g=geo(d.spot),p=place(a);return!!g&&!!p&&distance(g,p)<=(d.radius||100)+Math.min(100,Math.max(0,+a.acc||0))};
// 只说大概多远，不给准确距离
const near=(d,a)=>{const g=geo(d.spot),p=place(a);if(!g||!p)return'';const m=distance(g,p),k=[[500,'500 米'],[1e3,'1 公里'],[3e3,'3 公里'],[1e4,'10 公里'],[5e4,'50 公里']].find(x=>m<=x[0]);return k?`不到 ${k[1]}`:'超过 50 公里'};
function rng(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.codePointAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* ---------- 数独：格子是 0–80，0 表示空 ---------- */
const PEERS=Array.from({length:81},(_,i)=>{const y=i/9|0,x=i%9,s=new Set();for(let k=0;k<9;k++){s.add(y*9+k);s.add(k*9+x);s.add((y-y%3+(k/3|0))*9+x-x%3+k%3)}s.delete(i);return[...s]});
const UNITS=[];for(let k=0;k<9;k++){const a=[],b=[],c=[];for(let j=0;j<9;j++){a.push(k*9+j);b.push(j*9+k);c.push(((k/3|0)*3+(j/3|0))*9+k%3*3+j%3)}UNITS.push(a,b,c)}
const can=(g,i)=>{let m=1022;for(const p of PEERS[i])m&=~(1<<g[p]);return m};
const bits=m=>{let n=0;for(;m;m&=m-1)n++;return n};
const NUM=[1,2,3,4,5,6,7,8,9];
// 找最多 max 个解，返回解的数组
function sudokuSolve(grid,max=2,order=NUM){
  const g=[...grid],out=[];
  (function go(){
    let at=-1,best=10,mask=0;
    for(let i=0;i<81;i++)if(!g[i]){const m=can(g,i),n=bits(m);if(n<best){best=n;at=i;mask=m;if(n<2)break}}
    if(at<0){out.push([...g]);return}
    for(const v of order)if(mask>>v&1){g[at]=v;go();g[at]=0;if(out.length>=max)return}
  })();
  return out;
}
// 只靠“唯一候选数”和“唯一位置”能不能推到底，不用猜
function logical(grid){
  const g=[...grid];for(let more=true;more;){more=false;
    for(let i=0;i<81;i++)if(!g[i]){const m=can(g,i);if(!m)return false;if(!(m&m-1)){g[i]=31-Math.clz32(m);more=true}}
    for(const u of UNITS)for(const v of NUM){if(u.some(i=>g[i]==v))continue;const at=u.filter(i=>!g[i]&&can(g,i)>>v&1);if(at.length==1){g[at[0]]=v;more=true}}
  }return g.every(Boolean);
}
const LEVEL={easy:[38,logical],mid:[30,logical],hard:[25,g=>sudokuSolve(g).length==1]};
// ISBN 前面几位直接给出，藏起最后几位（最多 6 位，0 不藏，因为数独里没有 0），每位对应数独里一个空格
function sudoku(isbn,level,seed){
  const r=rng(seed+isbn+level),[clues,ok]=LEVEL[level]||LEVEL.mid;
  const hide=[...isbn].map((d,i)=>[+d,i]).filter(([d,i])=>d&&i>2).slice(-6),shown=[...isbn].map((d,i)=>hide.some(h=>h[1]==i)?'':d);
  for(;;){
    const full=sudokuSolve(Array(81).fill(0),1,shuffle(NUM,r))[0];
    // 打乱行、列，避免总是同一种盘面
    const mix=()=>shuffle([0,1,2],r).flatMap(b=>shuffle([0,1,2],r).map(k=>b*3+k)),R=mix(),C=mix(),sol=Array.from({length:81},(_,i)=>full[R[i/9|0]*9+C[i%9]]);
    const keys=[];for(const[d]of hide)keys.push(shuffle([...sol.keys()].filter(i=>sol[i]==d&&!keys.includes(i)),r)[0]);
    const g=[...sol];keys.forEach(i=>g[i]=0);if(!ok(g))continue;
    let left=81-keys.length;for(const i of shuffle([...sol.keys()].filter(i=>!keys.includes(i)),r)){if(left<=clues)break;g[i]=0;if(ok(g))left--;else g[i]=sol[i]}
    return{grid:g,keys,shown};
  }
}
// 检查一天的内容；返回缺少的东西，空字符串表示填好了
function missing(d){
  if(!d||!MODES[d.type])return'还没选礼物';
  const need=[...NEED[d.type]];if(d.mode=='sudoku')need.push('isbn');if(d.mode=='code')need.push('link');if(d.mode=='checkin'){need.unshift('spot');need.push('hint')}
  for(const k of need)if(!d[k])return'还缺'+(SAY[d.type]?.[k]||LABEL[k]);
  if(d.spot&&!geo(d.spot))return'看不懂这个位置，请贴经纬度';
  if(d.isbn&&!isbn13(d.isbn))return'ISBN 不对，请核对一下';
  if(d.link&&!/^https?:\/\/[^\s]+$/i.test(d.link))return'链接要以 https:// 开头';
  return'';
}
function cleanDay(d){
  d=d&&typeof d=='object'?d:{};if(!MODES[d.type])return{};
  const old={title:'sudoku',isbn:'sudoku',cipher:'sudoku',scramble:'scratch'},m=old[d.mode]||d.mode,o={type:d.type,mode:MODES[d.type].includes(m)?m:'direct'};
  for(const[k,n]of Object.entries(FIELDS[d.type]))o[k]=str(d[k],n);
  if(['photo','book','place'].includes(d.type)&&typeof d.img=='string'&&d.img.length<6.5e5&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d.img))o.img=d.img;
  if(d.type=='book')o.level=['easy','mid','hard'].includes(d.level)?d.level:'mid';
  if(d.type=='place'){o.radius=[100,300,1000].includes(d.radius)?d.radius:100;o.skip=d.skip===true}
  if(d.type=='photo')o.size=d.size==4?4:3;
  return o;
}
function clean(c,strict=true){
  c=c&&typeof c=='object'?c:{};
  const n=c.n==7?7:8,o={to:str(c.to,16),from:str(c.from,16),theme:c.theme=='summer'?'summer':'winter',n,start:c.start,tz:c.tz};
  if(!isDate(o.start))throw new Bad('开始日期不对');if(!goodTz(o.tz))throw new Bad('时区不对');
  if(strict&&!o.to)throw new Bad('写上朋友的名字吧');
  o.days=Array.from({length:n},(_,i)=>cleanDay(c.days?.[i]));
  if(strict)o.days.forEach((d,i)=>{const m=missing(d);if(m)throw new Bad(`${short(addDays(o.start,i))}：${m}`)});
  return o;
}
const short=s=>`${+s.slice(5,7)}月${+s.slice(8)}日`;
// 只返回朋友此刻可以看到的东西。谜题不说是哪种礼物，解开才知道
function puzzle(d,seed){
  const q={mode:d.mode};
  if(d.mode=='jigsaw')Object.assign(q,{img:d.img,size:d.size,seed});
  if(d.mode=='sudoku')Object.assign(q,{hint:d.hint},sudoku(isbn13(d.isbn),d.level,seed));
  if(d.mode=='checkin')Object.assign(q,{hint:d.hint,skip:!!d.skip});
  if(d.mode=='code')Object.assign(q,{hint:d.hint,link:d.link});
  return q;
}
function view(c,today,id=''){
  return{to:c.to,from:c.from,theme:c.theme,n:c.n,start:c.start,tz:c.tz,today,days:c.days.map((d,i)=>{
    const date=addDays(c.start,i);
    if(diff(today,date)<0)return{date,open:false,wait:diff(date,today)};
    return{date,open:true,wait:0,puzzle:d.type&&!missing(d)?puzzle(d,id+'/'+i):null};
  })};
}
const giftOf=d=>({...d,isbn:d.isbn?isbn13(d.isbn):''});
function solve(c,today,i,answer,giveup){
  const d=c.days[i];if(!d||!d.type)return{ok:false,error:'没有这一天'};
  const date=addDays(c.start,i);if(diff(today,date)<0)return{ok:false,locked:true,error:short(date)+'才能打开'};
  const right={direct:()=>true,jigsaw:()=>answer==='done',scratch:()=>true,code:()=>true,checkin:()=>arrived(d,answer),sudoku:()=>String(answer)==isbn13(d.isbn)}[d.mode]();
  if(right||giveup===true&&(d.mode!='checkin'||d.skip))return{ok:true,gift:giftOf(d)};
  return d.mode=='checkin'?{ok:false,near:near(d,answer)}:{ok:false};
}
return{geo,distance,MODES,FIELDS,Bad,clean,cleanDay,missing,view,solve,isbn13,addDays,diff,todayIn,goodTz,isDate,short,sudoku,sudokuSolve,logical,PEERS,rng,shuffle};
});
