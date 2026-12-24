// 日历存在哪里：本机用文件夹，Vercel 上用私有的 Blob 存储。
const fs=require('fs'),path=require('path'),crypto=require('crypto'),zlib=require('zlib');
function files(dir){
  fs.mkdirSync(dir,{recursive:true});const f=id=>path.join(dir,id+'.json');
  return{
    async load(id){try{return JSON.parse(fs.readFileSync(f(id),'utf8'))}catch(e){if(e.code=='ENOENT')return null;throw e}},
    async save(id,o){const t=f(id)+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';fs.writeFileSync(t,JSON.stringify(o));fs.renameSync(t,f(id))},
    async remove(id){fs.unlinkSync(f(id))},
    async names(){return fs.readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>{const s=fs.statSync(path.join(dir,n));return{id:n.slice(0,-5),at:+s.mtime,size:s.size}})}};
}
function blob(sdk=require('@vercel/blob')){
  const f=id=>`calendars/${id}.json`;
  return{
    // 从 Vercel 的缓存读不占额度。缓存最多 4 分钟，加上服务器记住的 1 分钟，修改后朋友最晚 5 分钟看到。
    // 要改动时（fresh）读原件；没带日期的旧编号当初没设缓存时间，也读原件
    async load(id,fresh){const r=await sdk.get(f(id),{access:'private',useCache:!fresh&&/^[\w-]{22}-\d{6}$/.test(id)});if(!r||!r.stream)return null;
      const b=Buffer.from(await new Response(r.stream).arrayBuffer());return JSON.parse(b[0]==0x1f&&b[1]==0x8b?zlib.gunzipSync(b):b)},
    async save(id,o){// 压缩后再存，照片的 base64 能省约四分之一
      await sdk.put(f(id),zlib.gzipSync(JSON.stringify(o)),{access:'private',contentType:'application/gzip',allowOverwrite:true,cacheControlMaxAge:240})},
    async remove(id){await sdk.del(f(id))},
    async names(){const out=[];let cursor;do{const r=await sdk.list({prefix:'calendars/',limit:1000,cursor});for(const b of r.blobs)out.push({id:b.pathname.slice(10,-5),at:+new Date(b.uploadedAt),size:b.size});cursor=r.hasMore?r.cursor:null}while(cursor);return out}};
}
module.exports={files,blob};
