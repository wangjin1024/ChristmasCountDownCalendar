// 统计：只数文件，不读内容，也不为统计多写任何东西。新建日期藏在编号末尾。
const crypto=require('crypto'),Core=require('./public/core.js');
const TZ='Asia/Singapore',KEEP=5*6e4,ID=/^[\w-]{22}(?:-(\d\d)(\d\d)(\d\d))?$/;
const day=t=>Core.todayIn(TZ,new Date(t)),newId=t=>crypto.randomBytes(16).toString('base64url')+'-'+day(t).slice(2).replaceAll('-','');
function stats(store){
  let cache,at=-Infinity;
  return{
    async read(t){
      if(cache&&t-at<KEEP)return cache;
      const all=await store.names(),days={};let total=0;
      for(const x of all){const m=ID.exec(x.id);if(!m)continue;total++;const d=m[1]?`20${m[1]}-${m[2]}-${m[3]}`:day(x.at);days[d]=(days[d]||0)+1} // 旧日历的编号里没有日期，用最后保存的那天
      const now=day(t);at=t;
      return cache={total,bytes:all.reduce((s,x)=>s+x.size,0),at:t,days:Array.from({length:14},(_,i)=>{const d=Core.addDays(now,-i);return{date:d,n:days[d]||0}})};
    }};
}
const sha=s=>crypto.createHash('sha256').update(String(s)).digest();
// 专属链接里那串随机字符的 SHA-256。原文有 144 位随机数，从这里反推不出来；要换链接就换这一行
const LINK='6ff868dd2019729dab64d312456b2558143f0e77fa9e8589e16c3e57aa771313';
const allowed=(input,password,link=LINK)=>[link&&Buffer.from(link,'hex'),password&&sha(password)].some(h=>h&&crypto.timingSafeEqual(sha(input),h));
module.exports={stats,newId,allowed,ID};
