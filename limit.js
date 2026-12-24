// 访问频率限制：按 IP 计数，防止有人刷接口、占满存储。
const crypto=require('crypto'),net=require('net');
const MIN=6e4,HOUR=60*MIN,CREATE=10; // 每个 IP 每小时最多新建 10 本
// IPv6 用户手里有一整段地址，按前 64 位算一个人
function who(ip){
  ip=String(ip||'').trim().replace(/^::ffff:(?=\d+\.)/i,'');if(!net.isIPv6(ip))return ip;
  const[a,b]=ip.split('%')[0].split('::'),x=a?a.split(':'):[],y=b?b.split(':'):[];
  return[...x,...(b==null?[]:Array(Math.max(0,8-x.length-y.length)).fill('0')),...y].slice(0,4).map(h=>parseInt(h,16).toString(16)).join(':')+'::';
}
// 内存计数：每个服务器实例各记各的。返回 0 表示放行，否则是还要等多少秒
function counter(max,ms){
  const m=new Map();
  return(k,t)=>{if(m.size>5000)for(const[x,e]of m)if(t>=e.end)m.delete(x);
    let e=m.get(k);if(!e||t>=e.end)m.set(k,e={n:0,end:t+ms});return ++e.n>max?Math.ceil((e.end-t)/1000):0};
}
function limiter(store){
  const all=counter(120,MIN),edit=counter(30,10*MIN),login=counter(10,10*MIN),burst=counter(CREATE,HOUR),made=new Map(); // made：还没写进存储的新建时间
  return{
    any:(ip,t)=>all(who(ip),t),
    edit:(ip,t)=>edit(who(ip),t),
    login:(ip,t)=>login(who(ip),t),
    // 一小时内做到第 3 本，才在存储里也记一份，换了实例也算数；一般人只做一两本，不多占写入额度。只存 IP 的哈希；编号不是 22 位，当不了日历打开
    async create(ip,t){
      const k=who(ip),wait=burst(k,t);if(wait)return wait;
      const id='limit-'+crypto.createHmac('sha256',process.env.BLOB_READ_WRITE_TOKEN||'local').update(k).digest('hex').slice(0,32);
      try{const a=((await store.load(id))?.at||[]).filter(x=>t-x<HOUR);if(a.length>=CREATE)return Math.ceil((a[0]+HOUR-t)/1000);
        const mine=[...(made.get(k)||[]).filter(x=>t-x<HOUR),t],now=[...a,...mine];
        if(now.length<3){if(made.size>5000)made.clear();made.set(k,mine)}else{made.delete(k);await store.save(id,{at:now})}}catch(e){console.error('limit',e)} // 计数出错不挡正常用户
      return 0;
    }};
}
module.exports={limiter,who};
