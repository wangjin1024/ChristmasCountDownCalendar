// 规则核心：浏览器和服务器共用。日期锁、谜题出题、判题都在这里。
(function(root,make){typeof module=='object'&&module.exports?module.exports=make():root.Core=make()})(this,()=>{
const MODES={photo:['direct','jigsaw'],book:['direct','title','isbn'],music:['direct','code'],bless:['direct','scramble','scratch'],plan:['direct','scratch']};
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
// 比对答案时忽略大小写、空格、书名号等标点
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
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
function phrases(t){
  let p=t.match(/[^，。！？、；,.!?;\n]+[，。！？、；,.!?;\n]*/g)||[t];
  if(p.length<3){const words=/\s/.test(t.trim())?t.trim().split(/(?<=\s)/):[...t],n=Math.min(6,Math.max(2,Math.ceil(words.length/4))),q=Math.ceil(words.length/n);p=[];for(let i=0;i<words.length;i+=q)p.push(words.slice(i,i+q).join(''))}
  while(p.length>7){let k=0;for(let i=1;i<p.length-1;i++)if((p[i]+p[i+1]).length<(p[k]+p[k+1]).length)k=i;p.splice(k,2,p[k]+p[k+1])}
  return p.map(x=>x.trim()).filter(Boolean);
}
// 检查一天的内容；返回缺少的东西，空字符串表示填好了
function missing(d){
  if(!d||!MODES[d.type])return'还没选礼物';
  const need=[...NEED[d.type]];if(d.mode=='isbn')need.push('isbn');
  for(const k of need)if(!d[k])return'还缺'+(d.type=='plan'&&k=='title'?'约定':LABEL[k]);
  if(d.isbn&&!isbn13(d.isbn))return'ISBN 不对，请核对一下';
  if(d.link&&!/^https?:\/\/[^\s]+$/i.test(d.link))return'链接要以 https:// 开头';
  if(['title','code'].includes(d.mode)&&!norm(d.title))return'名字里要有文字或数字';
  if(d.mode=='scramble'&&phrases(d.text).length<2)return'祝福太短，打不乱，再多写几个字';
  return'';
}
function cleanDay(d){
  d=d&&typeof d=='object'?d:{};if(!MODES[d.type])return{};
  const o={type:d.type,mode:MODES[d.type].includes(d.mode)?d.mode:'direct'};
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
function tiles(t,r){
  const a=[...norm(t)];if(a.length>10||!/\p{Script=Han}/u.test(t))return null;
  const pool=shuffle([...'月星海风树花梦光雪鱼猫山夜春歌时'].filter(c=>!a.includes(c)),r);
  return shuffle([...a,...pool.slice(0,Math.max(3,12-a.length))],r);
}
const blanks=t=>t.replace(/[\p{L}\p{N}]/gu,'□');
// 只返回朋友此刻可以看到的东西
function puzzle(d,seed){
  const r=rng(seed),q={type:d.type,mode:d.mode};
  if(d.mode=='jigsaw')Object.assign(q,{img:d.img,size:d.size,seed});
  if(d.mode=='title')Object.assign(q,{hint:d.hint,author:d.author,blanks:blanks(d.title),tiles:tiles(d.title,r)});
  if(d.mode=='isbn')Object.assign(q,{hint:d.hint,author:d.author,head:isbn13(d.isbn).slice(0,9)});
  if(d.mode=='code')Object.assign(q,{hint:d.hint,link:d.link,blanks:blanks(d.title),tiles:tiles(d.title,r)});
  if(d.mode=='scramble'){const p=phrases(d.text);let s=shuffle(p,r);if(s.join()==p.join())s=[...s.slice(1),s[0]];q.pieces=s}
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
  const right={direct:()=>true,jigsaw:()=>answer==='done',scratch:()=>true,title:()=>norm(answer)==norm(d.title),code:()=>norm(answer)==norm(d.title),isbn:()=>String(answer).replace(/\D/g,'')==isbn13(d.isbn).slice(9),scramble:()=>Array.isArray(answer)&&answer.join('')==phrases(d.text).join('')}[d.mode]();
  return giveup===true||right?{ok:true,gift:giftOf(d)}:{ok:false};
}
return{MODES,FIELDS,Bad,clean,cleanDay,missing,view,solve,isbn13,addDays,diff,todayIn,goodTz,isDate,short,phrases,norm,rng,shuffle};
});
