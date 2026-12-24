// 零依赖的小服务器：保存日历、发分享链接、按服务器时间判断哪扇窗能开。
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),Core=require('./public/core.js'),{files}=require('./store.js'),{limiter}=require('./limit.js'),{stats,newId,same,ID}=require('./stats.js');
const PUB=path.join(__dirname,'public'),MAX=4.4e6;
const MIME={'.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const token=n=>crypto.randomBytes(n).toString('base64url'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
// ip：怎么认出访客。请求头能伪造，所以默认只信连接本身的地址
function handler({store,now=()=>new Date(),ip=req=>req.socket?.remoteAddress,password=process.env.STATS_PASSWORD}){
  const limit=limiter(store),stat=stats(store);
  const load=id=>ID.test(id)?store.load(id,true):null;
  // 朋友看和拆：同一本一分钟内只读一次存储
  const near=new Map(),peek=(id,t)=>{const e=near.get(id);if(e&&t-e.t<6e4)return e.r;if(!ID.test(id))return null;
    if(near.size>=100)near.delete(near.keys().next().value);
    const r=Promise.resolve(store.load(id)).then(x=>{if(!x)near.delete(id);return x},e=>{near.delete(id);throw e});near.delete(id);near.set(id,{t,r});return r};
  const owned=async key=>{const[id,secret]=String(key).split('.'),r=await load(id||'');return r&&secret&&crypto.timingSafeEqual(Buffer.from(hash(secret)),Buffer.from(r.key))?[id,r]:null};
  const parsed=(req,T)=>{try{return req.body}catch{throw new Core.Bad(T('内容格式不对','That content couldn\'t be read'))}}; // Vercel 已经读好的请求体
  const body=async(req,T)=>parsed(req,T)??new Promise((ok,no)=>{let n=0;const a=[];req.on('data',b=>{n+=b.length;if(n>MAX){no(new Core.Bad(T('图片太大了','The photos are too large')));a.length=0}else a.push(b)}).on('end',()=>{try{ok(JSON.parse(Buffer.concat(a)))}catch{no(new Core.Bad(T('内容格式不对','That content couldn\'t be read')))}}).on('error',no)});
  return async(req,res)=>{
    const lang=req.headers['x-lang']=='en'?'en':'zh',T=(zh,en)=>Core.say(zh,en,lang);
    const head={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store'};
    const json=(o,s=200)=>{res.writeHead(s,{...head,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(o))};
    const busy=s=>{res.setHeader('Retry-After',s);const m=Math.ceil(s/60);json({error:T(`操作太频繁了，请 ${m} 分钟后再试`,`Too many requests. Please try again in ${m} ${m>1?'minutes':'minute'}`)},429)};
    try{
      const p=decodeURIComponent(new URL(req.url,'http://x').pathname),m=req.method,from=ip(req),t=+now();let k,wait;
      if(p.startsWith('/api/')&&(wait=limit.any(from,t)))return busy(wait);
      if(p=='/api/calendars'&&m=='POST'){
        const c=Core.clean(await body(req,T),true,lang);if(wait=await limit.create(from,t))return busy(wait);
        const id=newId(t),secret=token(24);await store.save(id,{key:hash(secret),cal:c});return json({id,key:id+'.'+secret},201);
      }
      if(k=/^\/api\/edit\/([\w.-]+)$/.exec(p)){
        const o=await owned(k[1]);if(!o)return json({error:T('找不到这本日历','This calendar can\'t be found')},404);const[id,r]=o;
        if(m=='GET')return json({id,cal:r.cal});
        if(m=='PUT'){if(wait=limit.edit(from,t))return busy(wait);const c=Core.clean(await body(req,T),true,lang);if(JSON.stringify(c)!=JSON.stringify(r.cal)){r.cal=c;await store.save(id,r);near.delete(id)}return json({id,key:k[1]})}
        if(m=='DELETE'){await store.remove(id);near.delete(id);return json({ok:true})}
      }
      if(k=/^\/api\/c\/([\w-]+)(\/solve)?$/.exec(p)){
        const r=await peek(k[1],t);if(!r)return json({error:T('找不到这本日历','This calendar can\'t be found')},404);const today=Core.todayIn(r.cal.tz,now());
        if(!k[2]&&m=='GET')return json(Core.view(r.cal,today,k[1]));
        if(k[2]&&m=='POST'){const b=await body(req,T)||{},o=Core.solve(r.cal,today,Number.isInteger(b.day)?b.day:-1,b.answer,b.giveup,lang);return json(o,o.locked?403:200)}
      }
      if(p=='/api/stats'&&m=='POST'){
        if(!password)return json({error:'还没设置 STATS_PASSWORD'},503);
        const b=await body(req,T);if(!same(b?.password??'',password)){wait=limit.login(from,t);return wait?busy(wait):json({error:'密码不对'},403)}
        return json(await stat.read(t));
      }
      if(p=='/config.js'){res.writeHead(200,{...head,'Content-Type':MIME['.js']});return res.end('window.HOSTED=true')}
      if(p.startsWith('/api/'))return json({error:T('没有这个接口','No such endpoint')},404);
      if(m!='GET'&&m!='HEAD')return json({error:T('不支持','Not supported')},405);
      const page=p=='/'||/^\/(c|e)\/[\w.-]+$/.test(p),f=path.join(PUB,page?'index.html':p=='/stats'?'stats.html':p);
      if(!f.startsWith(PUB+path.sep)||!MIME[path.extname(f)]||!fs.existsSync(f)){res.writeHead(404,head);return res.end('404')}
      const d=fs.readFileSync(f);
      res.writeHead(200,{...head,'Content-Type':MIME[path.extname(f)]});res.end(m=='HEAD'?'':d);
    }catch(e){if(e instanceof Core.Bad)json({error:e.message},400);else if(e instanceof URIError)json({error:T('地址不对','That address isn\'t valid')},400);else{console.error(e);json({error:T('服务器出错了，稍后再试','Something went wrong on the server. Please try again later')},500)}}
  };
}
const create=({dir=process.env.DATA_DIR||path.join(__dirname,'data'),now}={})=>http.createServer(handler({store:files(dir),now}));
module.exports={create,handler};
if(require.main===module){const port=+process.env.PORT||3000;create().listen(port,()=>console.log('倒数日历：http://localhost:'+port))}
