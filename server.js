// 零依赖的小服务器：保存日历、发分享链接、按服务器时间判断哪扇窗能开。
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),Core=require('./public/core.js');
const PUB=path.join(__dirname,'public'),MAX=12e6;
const MIME={'.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const token=n=>crypto.randomBytes(n).toString('base64url'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function create({dir=process.env.DATA_DIR||path.join(__dirname,'data'),now=()=>new Date()}={}){
  fs.mkdirSync(dir,{recursive:true});
  const file=id=>path.join(dir,id+'.json');
  const load=id=>{if(!/^[\w-]{22}$/.test(id))return null;try{return JSON.parse(fs.readFileSync(file(id),'utf8'))}catch(e){if(e.code=='ENOENT')return null;throw e}};
  const save=(id,o)=>{const t=file(id)+'.'+token(6)+'.tmp';fs.writeFileSync(t,JSON.stringify(o));fs.renameSync(t,file(id))};
  const owned=key=>{const[id,secret]=String(key).split('.'),r=load(id||'');return r&&secret&&crypto.timingSafeEqual(Buffer.from(hash(secret)),Buffer.from(r.key))?[id,r]:null};
  const body=req=>new Promise((ok,no)=>{let n=0;const a=[];req.on('data',b=>{n+=b.length;if(n>MAX){no(new Core.Bad('图片太大了'));a.length=0}else a.push(b)}).on('end',()=>{try{ok(JSON.parse(Buffer.concat(a)))}catch{no(new Core.Bad('内容格式不对'))}}).on('error',no)});
  return http.createServer(async(req,res)=>{
    const head={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store'};
    const json=(o,s=200)=>{res.writeHead(s,{...head,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(o))};
    try{
      const p=decodeURIComponent(new URL(req.url,'http://x').pathname),m=req.method;let k;
      if(p=='/api/calendars'&&m=='POST'){
        const c=Core.clean(await body(req)),id=token(16),secret=token(24);save(id,{key:hash(secret),cal:c});return json({id,key:id+'.'+secret},201);
      }
      if(k=/^\/api\/edit\/([\w.-]+)$/.exec(p)){
        const o=owned(k[1]);if(!o)return json({error:'找不到这本日历'},404);const[id,r]=o;
        if(m=='GET')return json({id,cal:r.cal});
        if(m=='PUT'){r.cal=Core.clean(await body(req));save(id,r);return json({id,key:k[1]})}
        if(m=='DELETE'){fs.unlinkSync(file(id));return json({ok:true})}
      }
      if(k=/^\/api\/c\/([\w-]+)(\/solve)?$/.exec(p)){
        const r=load(k[1]);if(!r)return json({error:'找不到这本日历'},404);const today=Core.todayIn(r.cal.tz,now());
        if(!k[2]&&m=='GET')return json(Core.view(r.cal,today,k[1]));
        if(k[2]&&m=='POST'){const b=await body(req)||{},o=Core.solve(r.cal,today,Number.isInteger(b.day)?b.day:-1,b.answer,b.giveup);return json(o,o.locked?403:200)}
      }
      if(p.startsWith('/api/'))return json({error:'没有这个接口'},404);
      if(m!='GET'&&m!='HEAD')return json({error:'不支持'},405);
      const page=p=='/'||/^\/(c|e)\/[\w.-]+$/.test(p),f=path.join(PUB,page?'index.html':p);
      if(!f.startsWith(PUB+path.sep)||!MIME[path.extname(f)]||!fs.existsSync(f)){res.writeHead(404,head);return res.end('404')}
      let d=fs.readFileSync(f);if(page)d=d.toString().replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="/"><script>window.HOSTED=true</script>');
      res.writeHead(200,{...head,'Content-Type':MIME[path.extname(f)]});res.end(m=='HEAD'?'':d);
    }catch(e){if(e instanceof Core.Bad)json({error:e.message},400);else if(e instanceof URIError)json({error:'地址不对'},400);else{console.error(e);json({error:'服务器出错了'},500)}}
  });
}
module.exports={create};
if(require.main===module){const port=+process.env.PORT||3000;create().listen(port,()=>console.log('倒数日历：http://localhost:'+port))}
