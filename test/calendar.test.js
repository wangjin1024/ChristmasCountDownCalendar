const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path');
const Core=require('../public/core.js'),{create}=require('../server.js');
const px='data:image/png;base64,iVBORw0KGgo=';
const sample=()=>({to:'小鱼',from:'我',style:'paper',theme:'summer',n:8,start:'2026-12-24',tz:'Asia/Singapore',days:[
 {type:'photo',mode:'jigsaw',img:px,title:'猫',text:'照片秘密'},{type:'book',mode:'title',title:'《小王子》',author:'圣埃克苏佩里'},
 {type:'book',mode:'isbn',title:'The Little Prince',isbn:'978-0-15-601219-5'},{type:'music',mode:'code',title:'遇见',link:'https://example.com/a'},
 {type:'bless',mode:'scramble',text:'愿你平安，愿你开心，愿你有好梦。'},{type:'plan',mode:'scratch',title:'一起看海'},{type:'music',mode:'direct',title:'A'},{type:'bless',mode:'direct',text:'最后的秘密'}]});
const c=Core.clean(sample());
test('8 天从 24 号到 31 号，跨年日期正确',()=>{const v=Core.view(c,'2026-12-24');assert.equal(v.days[7].date,'2026-12-31');assert.deepEqual(v.days.map(d=>d.open),[true,...Array(7).fill(false)]);assert.equal(Core.addDays('2026-12-31',1),'2027-01-01')});
test('没到日期的内容不会发出去',()=>{const v=Core.view(c,'2026-12-24');assert.deepEqual(Object.keys(v.days[1]),['date','open','wait']);assert.ok(!JSON.stringify(v).includes('秘密'));assert.equal(Core.solve(c,'2026-12-24',1,'小王子').locked,true);assert.equal(Core.solve(c,'2026-12-24',7,null,true).gift,undefined)});
test('谜面不带答案',()=>{const s=JSON.stringify(Core.view(c,'2026-12-31').days.slice(1,4));assert.ok(!s.includes('小王子')&&!s.includes('Little')&&!s.includes('2195')&&!s.includes('遇见'))});
test('判题',()=>{const t='2026-12-31',s=(i,a,g)=>Core.solve(c,t,i,a,g).ok;assert.ok(s(1,' 小王子 '));assert.ok(!s(1,'小王'));assert.ok(s(2,'2195'));assert.ok(!s(2,'2194'));assert.ok(s(4,['愿你平安，','愿你开心，','愿你有好梦。']));assert.ok(!s(4,['愿你开心，','愿你平安，','愿你有好梦。']));assert.ok(!s(0,'x'));assert.ok(s(0,'done'));assert.ok(s(1,'',true))});
test('ISBN 校验',()=>{assert.equal(Core.isbn13('0156012197'),'9780156012195');assert.equal(Core.isbn13('9780156012196'),'')});
test('时区决定今天是哪天',()=>{const n=new Date('2026-12-24T17:00:00Z');assert.equal(Core.todayIn('Asia/Singapore',n),'2026-12-25');assert.equal(Core.todayIn('America/New_York',n),'2026-12-24')});
test('拒绝危险链接和没填完的日历',()=>{const a=sample();a.days[3].link='javascript:alert(1)';assert.throws(()=>Core.clean(a),/链接/);const b=sample();b.days[5]={};assert.throws(()=>Core.clean(b),/12月29日/)});
test('服务器：创建、锁定、过了零点解锁、编辑、删除',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cal-'));let now=new Date('2026-12-24T15:59:00Z');const s=create({dir,now:()=>now});await new Promise(r=>s.listen(0,r));const u='http://localhost:'+s.address().port;
  const j=async(p,m='GET',b)=>{const r=await fetch(u+p,{method:m,body:b&&JSON.stringify(b)});return[r.status,await r.json()]};
  try{
    const[st,{id,key}]=await j('/api/calendars','POST',sample());assert.equal(st,201);
    assert.equal((await j(`/api/c/${id}/solve`,'POST',{day:1,answer:'小王子'}))[0],403);
    now=new Date('2026-12-24T16:00:00Z');
    assert.equal((await j(`/api/c/${id}/solve`,'POST',{day:1,answer:'小王子'}))[1].gift.title,'《小王子》');
    assert.equal((await j('/api/edit/'+id+'.wrong'))[0],404);
    const e=sample();e.to='新名字';assert.equal((await j('/api/edit/'+key,'PUT',e))[0],200);assert.equal((await j('/api/c/'+id))[1].to,'新名字');
    const raw=await fetch(u+'/..%2fserver.js');assert.equal(raw.status,404);assert.ok((await(await fetch(u+'/c/'+id)).text()).includes('HOSTED'));
    assert.match((await fetch(u+'/style.css')).headers.get('content-type'),/css/);
    assert.equal((await j('/api/edit/'+key,'DELETE'))[0],200);assert.equal((await j('/api/c/'+id))[0],404);
  }finally{s.close();s.closeAllConnections();fs.rmSync(dir,{recursive:true})}
});
