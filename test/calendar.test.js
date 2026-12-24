const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path');
const Core=require('../public/core.js'),{create}=require('../server.js');
const px='data:image/png;base64,iVBORw0KGgo=';
const sample=()=>({to:'小鱼',from:'我',style:'paper',theme:'summer',n:8,start:'2026-12-24',tz:'Asia/Singapore',days:[
 {type:'photo',mode:'jigsaw',img:px,title:'猫',text:'照片秘密'},{type:'book',mode:'direct',title:'《小王子》',author:'圣埃克苏佩里'},
 {type:'book',mode:'cipher',title:'The Little Prince',isbn:'978-0-15-601219-5'},{type:'music',mode:'code',title:'遇见',link:'https://example.com/a'},
 {type:'bless',mode:'scratch',text:'愿你平安，愿你开心，愿你有好梦。'},{type:'plan',mode:'scratch',title:'一起看海'},{type:'music',mode:'direct',title:'A'},{type:'bless',mode:'direct',text:'最后的秘密'}]});
const c=Core.clean(sample());
test('8 天从 24 号到 31 号，跨年日期正确',()=>{const v=Core.view(c,'2026-12-24');assert.equal(v.days[7].date,'2026-12-31');assert.deepEqual(v.days.map(d=>d.open),[true,...Array(7).fill(false)]);assert.equal(Core.addDays('2026-12-31',1),'2027-01-01')});
test('没到日期的内容不会发出去',()=>{const v=Core.view(c,'2026-12-24');assert.deepEqual(Object.keys(v.days[1]),['date','open','wait']);assert.ok(!JSON.stringify(v).includes('秘密'));assert.equal(Core.solve(c,'2026-12-24',1,'小王子').locked,true);assert.equal(Core.solve(c,'2026-12-24',7,null,true).gift,undefined)});
test('谜题不透露答案，也不透露是哪种礼物',()=>{const q=Core.view(c,'2026-12-31').days.map(d=>d.puzzle);assert.ok(q.every(p=>!('type' in p)&&!('isbn' in p)));const s=JSON.stringify(q.slice(1));for(const w of['小王子','Little','9780156012195','遇见','平安','看海'])assert.ok(!s.includes(w),w)});
test('判题',()=>{const s=(i,a,g)=>Core.solve(c,'2026-12-31',i,a,g).ok;assert.ok(s(2,'9780156012195'));assert.ok(!s(2,'9780156012194'));assert.ok(s(2,'',true));assert.ok(!s(0,'x'));assert.ok(s(0,'done'));assert.ok(s(3,''));assert.ok(s(4,''))});
test('图案密码：按顺序推，每个图案都有唯一答案',()=>{
  const r=Core.rng('t');for(let t=0;t<500;t++){
    let d='978';for(let i=0;i<9;i++)d+=Math.floor(r()*10);d+=(10-[...d].reduce((a,x,i)=>a+x*(i%2?3:1),0)%10)%10;
    const q=Core.cipher(d,Core.rng('s'+t)),v={};
    for(const[a,op,b,n]of q.eqs){const ok=[0,1,2,3,4,5,6,7,8,9].filter(x=>{const y=a==b?x:v[b];assert.notEqual(y,undefined);return(op=='+'?x+y:op=='−'?x-y:x*y)==n});assert.equal(ok.length,1);v[a]=ok[0]}
    assert.equal(q.row.map(i=>v[i]).join(''),d);
  }});
test('ISBN 校验',()=>{assert.equal(Core.isbn13('0156012197'),'9780156012195');assert.equal(Core.isbn13('9780156012196'),'')});
test('时区决定今天是哪天',()=>{const n=new Date('2026-12-24T17:00:00Z');assert.equal(Core.todayIn('Asia/Singapore',n),'2026-12-25');assert.equal(Core.todayIn('America/New_York',n),'2026-12-24')});
test('拒绝危险链接和没填完的日历',()=>{const a=sample();a.days[3].link='javascript:alert(1)';assert.throws(()=>Core.clean(a),/链接/);const b=sample();b.days[5]={};assert.throws(()=>Core.clean(b),/12月29日/)});
test('服务器：创建、锁定、过了零点解锁、编辑、删除',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cal-'));let now=new Date('2026-12-24T15:59:00Z');const s=create({dir,now:()=>now});await new Promise(r=>s.listen(0,r));const u='http://localhost:'+s.address().port;
  const j=async(p,m='GET',b)=>{const r=await fetch(u+p,{method:m,body:b&&JSON.stringify(b)});return[r.status,await r.json()]};
  try{
    const[st,{id,key}]=await j('/api/calendars','POST',sample());assert.equal(st,201);
    assert.equal((await j(`/api/c/${id}/solve`,'POST',{day:1,answer:''}))[0],403);
    now=new Date('2026-12-24T16:00:00Z');
    assert.equal((await j(`/api/c/${id}/solve`,'POST',{day:1,answer:''}))[1].gift.title,'《小王子》');
    assert.equal((await j('/api/edit/'+id+'.wrong'))[0],404);
    const e=sample();e.to='新名字';assert.equal((await j('/api/edit/'+key,'PUT',e))[0],200);assert.equal((await j('/api/c/'+id))[1].to,'新名字');
    const raw=await fetch(u+'/..%2fserver.js');assert.equal(raw.status,404);assert.ok((await(await fetch(u+'/c/'+id)).text()).includes('HOSTED'));
    assert.match((await fetch(u+'/style.css')).headers.get('content-type'),/css/);
    assert.equal((await j('/api/edit/'+key,'DELETE'))[0],200);assert.equal((await j('/api/c/'+id))[0],404);
  }finally{s.close();s.closeAllConnections();fs.rmSync(dir,{recursive:true})}
});
