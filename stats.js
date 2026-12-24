// 统计：只数数，不读日历内容。Blob 的写入和列目录都占免费额度，所以能不写就不写：
// 新建日期藏在编号末尾；“被打开过”“拆到最后一扇”每本各只记一次。
const crypto=require('crypto'),Core=require('./public/core.js');
const TZ='Asia/Singapore',KEEP=5*6e4,ID=/^[\w-]{22}(?:-(\d\d)(\d\d)(\d\d))?$/;
const day=t=>Core.todayIn(TZ,new Date(t)),newId=t=>crypto.randomBytes(16).toString('base64url')+'-'+day(t).slice(2).replaceAll('-','');
function stats(store){
  const seen=new Set();let cache,at=-Infinity;
  return{
    // kind：open 打开过，done 拆到最后一扇
    async mark(kind,id){const k=kind+'-'+id;if(seen.has(k))return;
      try{if(!await store.load(k))await store.save(k,{});if(seen.size>2e4)seen.clear();seen.add(k)}catch(e){console.error('stats',e)}}, // 记不上不影响拆礼物
    async read(t){
      if(cache&&t-at<KEEP)return cache;
      const all=await store.names(),marks=new Set(all.map(x=>x.id)),days={};let total=0,open=0,done=0;
      for(const x of all){const m=ID.exec(x.id);if(!m)continue;total++;if(marks.has('open-'+x.id))open++;if(marks.has('done-'+x.id))done++;
        const d=m[1]?`20${m[1]}-${m[2]}-${m[3]}`:day(x.at);days[d]=(days[d]||0)+1} // 旧日历的编号里没有日期，用最后保存的那天
      const now=day(t);at=t;
      return cache={total,open,done,bytes:all.reduce((s,x)=>s+x.size,0),at:t,days:Array.from({length:14},(_,i)=>{const d=Core.addDays(now,-i);return{date:d,n:days[d]||0}})};
    }};
}
const sha=s=>crypto.createHash('sha256').update(String(s)).digest();
const same=(a,b)=>crypto.timingSafeEqual(sha(a),sha(b));
module.exports={stats,newId,same,ID};
