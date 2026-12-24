// 零依赖的小服务器：保存日历、发分享链接、按服务器时间判断哪扇窗能开。
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),Core=require('./public/core.js'),{files}=require('./store.js');
const PUB=path.join(__dirname,'public'),MAX=4.4e6;
const MIME={'.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const token=n=>crypto.randomBytes(n).toString('base64url'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function handler({store,now=()=>new Date()}){
  const load=id=>/^[\w-]{22}$/.test(id)?store.load(id):null;
  const owned=async key=>{const[id,secret]=String(key).split('.'),r=await load(id||'');return r&&secret&&crypto.timingSafeEqual(Buffer.from(hash(secret)),Buffer.from(r.key))?[id,r]:null};
  const parsed=req=>{try{return req.body}catch{throw new Core.Bad('内容格式不对')}}; // Vercel 已经读好的请求体
  const body=async req=>parsed(req)??new Promise((ok,no)=>{let n=0;const a=[];req.on('data',b=>{n+=b.length;if(n>MAX){no(new Core.Bad('图片太大了'));a.length=0}else a.push(b)}).on('end',()=>{try{ok(JSON.parse(Buffer.concat(a)))}catch{no(new Core.Bad('内容格式不对'))}}).on('error',no)});
  return async(req,res)=>{
    const head={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store'};
    const json=(o,s=200)=>{res.writeHead(s,{...head,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(o))};
    try{
      const p=decodeURIComponent(new URL(req.url,'http://x').pathname),m=req.method;let k;
      if(p=='/api/calendars'&&m=='POST'){
        const c=Core.clean(await body(req)),id=token(16),secret=token(24);await store.save(id,{key:hash(secret),cal:c});return json({id,key:id+'.'+secret},201);
      }
      if(k=/^\/api\/edit\/([\w.-]+)$/.exec(p)){
        const o=await owned(k[1]);if(!o)return json({error:'找不到这本日历'},404);const[id,r]=o;
        if(m=='GET')return json({id,cal:r.cal});
        if(m=='PUT'){r.cal=Core.clean(await body(req));await store.save(id,r);return json({id,key:k[1]})}
        if(m=='DELETE'){await store.remove(id);return json({ok:true})}
      }
      if(k=/^\/api\/c\/([\w-]+)(\/solve)?$/.exec(p)){
        const r=await load(k[1]);if(!r)return json({error:'找不到这本日历'},404);const today=Core.todayIn(r.cal.tz,now());
        if(!k[2]&&m=='GET')return json(Core.view(r.cal,today,k[1]));
        if(k[2]&&m=='POST'){const b=await body(req)||{},o=Core.solve(r.cal,today,Number.isInteger(b.day)?b.day:-1,b.answer,b.giveup);return json(o,o.locked?403:200)}
      }
      if(p=='/config.js'){res.writeHead(200,{...head,'Content-Type':MIME['.js']});return res.end('window.HOSTED=true')}
      if(p.startsWith('/api/'))return json({error:'没有这个接口'},404);
      if(m!='GET'&&m!='HEAD')return json({error:'不支持'},405);
      const page=p=='/'||/^\/(c|e)\/[\w.-]+$/.test(p),f=path.join(PUB,page?'index.html':p);
      if(!f.startsWith(PUB+path.sep)||!MIME[path.extname(f)]||!fs.existsSync(f)){res.writeHead(404,head);return res.end('404')}
      const d=fs.readFileSync(f);
      res.writeHead(200,{...head,'Content-Type':MIME[path.extname(f)]});res.end(m=='HEAD'?'':d);
    }catch(e){if(e instanceof Core.Bad)json({error:e.message},400);else if(e instanceof URIError)json({error:'地址不对'},400);else{console.error(e);json({error:'服务器出错了，稍后再试'},500)}}
  };
}
const create=({dir=process.env.DATA_DIR||path.join(__dirname,'data'),now}={})=>http.createServer(handler({store:files(dir),now}));
module.exports={create,handler};
if(require.main===module){const port=+process.env.PORT||3000;create().listen(port,()=>console.log('倒数日历：http://localhost:'+port))}
