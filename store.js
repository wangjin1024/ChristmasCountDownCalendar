// 日历存在哪里：本机用文件夹，Vercel 上用私有的 Blob 存储。
const fs=require('fs'),path=require('path'),crypto=require('crypto');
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
    // useCache:false：修改之后朋友马上看到新内容
    async load(id){const r=await sdk.get(f(id),{access:'private',useCache:false});return r&&r.stream?new Response(r.stream).json():null},
    async save(id,o){await sdk.put(f(id),JSON.stringify(o),{access:'private',contentType:'application/json',allowOverwrite:true})},
    async remove(id){await sdk.del(f(id))},
    async names(){const out=[];let cursor;do{const r=await sdk.list({prefix:'calendars/',limit:1000,cursor});for(const b of r.blobs)out.push({id:b.pathname.slice(10,-5),at:+new Date(b.uploadedAt),size:b.size});cursor=r.hasMore?r.cursor:null}while(cursor);return out}};
}
module.exports={files,blob};
