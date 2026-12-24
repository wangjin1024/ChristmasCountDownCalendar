// 规则核心：浏览器和服务器共用。日期锁、谜题出题、判题都在这里。
(function(root,make){typeof module=='object'&&module.exports?module.exports=make():root.Core=make()})(this,()=>{
const MODES={photo:['direct','jigsaw'],book:['direct','cipher'],music:['direct','code'],bless:['direct','scratch'],plan:['direct','scratch']};
const FIELDS={photo:{title:40,text:300},book:{title:60,author:40,isbn:20,hint:120,text:300},music:{title:60,artist:40,link:400,hint:120,text:300},bless:{text:300},plan:{title:60,when:40,text:300}};
const NEED={photo:['img'],book:['title'],music:['title'],bless:['text'],plan:['title']};
const LABEL={img:'照片',title:'名字',text:'祝福',isbn:'ISBN',link:'歌曲链接'};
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
function rng(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.codePointAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// 把 13 位 ISBN 变成图案密码：每个图案代表一个数字，算式按顺序都能推出唯一答案
function cipher(isbn,r){
  const ds=shuffle([...new Set(isbn)].map(Number),r),sym=shuffle([0,1,2,3,4,5,6,7,8,9],r),of={};
  const k=ds.findIndex(d=>d>0);[ds[0],ds[k]]=[ds[k],ds[0]];ds.forEach((d,i)=>of[d]=sym[i]);
  const eqs=ds.map((d,i)=>{
    if(!i)return[of[d],'+',of[d],2*d];
    const y=ds[Math.floor(r()*i)],w=r();
    if(w<.3&&y>1)return[of[d],'×',of[y],d*y];
    return w<.6&&d>=y?[of[d],'−',of[y],d-y]:[of[d],'+',of[y],d+y];
  });
  return{row:[...isbn].map(d=>of[d]),eqs};
}
// 检查一天的内容；返回缺少的东西，空字符串表示填好了
function missing(d){
  if(!d||!MODES[d.type])return'还没选礼物';
  const need=[...NEED[d.type]];if(d.mode=='cipher')need.push('isbn');if(d.mode=='code')need.push('link');
  for(const k of need)if(!d[k])return'还缺'+(d.type=='plan'&&k=='title'?'约定':LABEL[k]);
  if(d.isbn&&!isbn13(d.isbn))return'ISBN 不对，请核对一下';
  if(d.link&&!/^https?:\/\/[^\s]+$/i.test(d.link))return'链接要以 https:// 开头';
  return'';
}
function cleanDay(d){
  d=d&&typeof d=='object'?d:{};if(!MODES[d.type])return{};
  const old={title:'cipher',isbn:'cipher',scramble:'scratch'},m=old[d.mode]||d.mode,o={type:d.type,mode:MODES[d.type].includes(m)?m:'direct'};
  for(const[k,n]of Object.entries(FIELDS[d.type]))o[k]=str(d[k],n);
  if(['photo','book'].includes(d.type)&&typeof d.img=='string'&&d.img.length<1.4e6&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d.img))o.img=d.img;
  if(d.type=='photo')o.size=d.size==4?4:3;
  return o;
}
function clean(c,strict=true){
  c=c&&typeof c=='object'?c:{};
  const n=c.n==7?7:8,o={to:str(c.to,16),from:str(c.from,16),style:c.style=='paper'?'paper':'book',theme:c.theme=='summer'?'summer':'winter',n,start:c.start,tz:c.tz};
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
  if(d.mode=='cipher')Object.assign(q,{hint:d.hint},cipher(isbn13(d.isbn),rng(seed)));
  if(d.mode=='code')Object.assign(q,{hint:d.hint,link:d.link});
  return q;
}
function view(c,today,id=''){
  return{to:c.to,from:c.from,style:c.style,theme:c.theme,n:c.n,start:c.start,tz:c.tz,today,days:c.days.map((d,i)=>{
    const date=addDays(c.start,i);
    if(diff(today,date)<0)return{date,open:false,wait:diff(date,today)};
    return{date,open:true,wait:0,puzzle:d.type&&!missing(d)?puzzle(d,id+'/'+i):null};
  })};
}
const giftOf=d=>({...d,isbn:d.isbn?isbn13(d.isbn):''});
function solve(c,today,i,answer,giveup){
  const d=c.days[i];if(!d||!d.type)return{ok:false,error:'没有这一天'};
  const date=addDays(c.start,i);if(diff(today,date)<0)return{ok:false,locked:true,error:short(date)+'才能打开'};
  const right={direct:()=>true,jigsaw:()=>answer==='done',scratch:()=>true,code:()=>true,cipher:()=>String(answer)==isbn13(d.isbn)}[d.mode]();
  return giveup===true||right?{ok:true,gift:giftOf(d)}:{ok:false};
}
return{MODES,FIELDS,Bad,clean,cleanDay,missing,view,solve,isbn13,addDays,diff,todayIn,goodTz,isDate,short,cipher,rng,shuffle};
});
