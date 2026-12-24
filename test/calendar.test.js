const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path');
const Core=require('../public/core.js'),{create}=require('../server.js');
const px='data:image/png;base64,iVBORw0KGgo=';
const sample=()=>({to:'小鱼',from:'我',theme:'summer',n:8,start:'2026-12-24',tz:'Asia/Singapore',days:[
 {type:'photo',mode:'jigsaw',img:px,title:'猫',text:'照片秘密'},{type:'book',mode:'direct',title:'《小王子》',author:'圣埃克苏佩里'},
 {type:'book',mode:'sudoku',title:'The Little Prince',isbn:'978-0-15-601219-5',link:'https://book.douban.com/subject/1/'},{type:'music',mode:'code',title:'遇见',link:'https://example.com/a'},
 {type:'bless',mode:'scratch',text:'愿你平安，愿你开心，愿你有好梦。'},{type:'plan',mode:'scratch',title:'一起看海'},{type:'music',mode:'direct',title:'A'},{type:'bless',mode:'direct',text:'最后的秘密'}]});
const c=Core.clean(sample());
test('8 天从 24 号到 31 号，跨年日期正确',()=>{const v=Core.view(c,'2026-12-24');assert.equal(v.days[7].date,'2026-12-31');assert.deepEqual(v.days.map(d=>d.open),[true,...Array(7).fill(false)]);assert.equal(Core.addDays('2026-12-31',1),'2027-01-01')});
test('没到日期的内容不会发出去',()=>{const v=Core.view(c,'2026-12-24');assert.deepEqual(Object.keys(v.days[1]),['date','open','wait']);assert.ok(!JSON.stringify(v).includes('秘密'));assert.equal(Core.solve(c,'2026-12-24',1,'小王子').locked,true);assert.equal(Core.solve(c,'2026-12-24',7,null,true).gift,undefined)});
test('谜题不透露答案，也不透露是哪种礼物',()=>{const q=Core.view(c,'2026-12-31').days.map(d=>d.puzzle);assert.ok(q.every(p=>!('type' in p)&&!('isbn' in p)));const s=JSON.stringify(q.slice(1));for(const w of['小王子','Little','9780156012195','douban','遇见','平安','看海'])assert.ok(!s.includes(w),w)});
test('判题',()=>{const s=(i,a,g)=>Core.solve(c,'2026-12-31',i,a,g).ok;assert.ok(s(2,'9780156012195'));assert.match(Core.solve(c,'2026-12-31',2,'',true).gift.link,/douban/);assert.ok(!s(2,'9780156012194'));assert.ok(s(2,'',true));assert.ok(!s(0,'x'));assert.ok(s(0,'done'));assert.ok(s(3,''));assert.ok(s(4,''))});
test('数独：唯一解、密码格对得上、简单和中等不用猜',()=>{
  const r=Core.rng('t');for(const level of['easy','mid','hard'])for(let t=0;t<25;t++){
    let d='978';for(let i=0;i<9;i++)d+=Math.floor(r()*10);d+=(10-[...d].reduce((a,x,i)=>a+x*(i%2?3:1),0)%10)%10;
    const q=Core.sudoku(d,level,'s'+t),sol=Core.sudokuSolve(q.grid,2);assert.equal(sol.length,1);assert.ok(q.keys.every(i=>!q.grid[i]));if(level!='hard')assert.ok(Core.logical(q.grid));
    let k=0;assert.equal(q.shown.map(x=>x!==''?x:sol[0][q.keys[k++]]).join(''),d);assert.equal(k,q.keys.length);assert.ok(d.startsWith('978')&&q.shown.slice(0,3).join('')=='978');
    assert.deepEqual(Core.sudoku(d,level,'s'+t),q);
  }});
const spot=(o={})=>Core.clean({...sample(),days:sample().days.map((d,i)=>i==5?{type:'place',mode:'checkin',title:'鱼尾狮',spot:'1.2868, 103.8545',hint:'吐水的朋友',text:'长椅下面',...o}:d)});
test('位置：认得经纬度和地图链接',()=>{
  const g=s=>Core.geo(s)?.map(x=>+x.toFixed(4));
  for(const s of['1.2868, 103.8545','1.2868，103.8545','(1.2868,103.8545)',`1°17'12.48"N 103°51'16.2"E`,'https://www.google.com/maps/place/X/@1.3,103.9,17z/data=!3m1!8m2!3d1.2868!4d103.8545','https://www.google.com/maps/@1.2868,103.8545,17z','https://maps.google.com/?q=1.2868%2C103.8545','https://maps.apple.com/?ll=1.2868,103.8545&q=X'])assert.deepEqual(g(s),[1.2868,103.8545],s);
  assert.deepEqual(g('-33.8568, 151.2153'),[-33.8568,151.2153]);for(const s of['','鱼尾狮','99, 10','10, 190','1.28','https://maps.app.goo.gl/abc123'])assert.equal(Core.geo(s),null,s);
  assert.throws(()=>spot({spot:'鱼尾狮'}),/位置/);assert.throws(()=>spot({hint:''}),/线索/);
});
test('打卡：到了才揭晓，不透露位置，不能跳过',()=>{
  const day='2026-12-31',s=(c,a,g)=>Core.solve(c,day,5,a,g),c=spot(),q=JSON.stringify(Core.view(c,day).days[5]);
  for(const w of['1.28','103.','鱼尾狮','长椅','place'])assert.ok(!q.includes(w),w);
  assert.equal(s(c,{lat:1.2869,lng:103.8546,acc:10}).gift.text,'长椅下面');
  assert.deepEqual(s(c,{lat:1.2898,lng:103.8545,acc:99999}),{ok:false,near:'不到 500 米'});
  assert.ok(!s(c,{lat:1.2868,lng:103.8565,acc:10}).ok);assert.ok(s(spot({radius:300}),{lat:1.2868,lng:103.8565,acc:10}).ok);
  for(const a of['',null,{},{lat:'1.2868',lng:'103.8545'},[1.2868,103.8545]])assert.deepEqual(s(c,a,true),{ok:false,near:''});
  assert.ok(s(spot({skip:true}),'',true).ok);assert.equal(Core.solve(c,'2026-12-28',5,{lat:1.2868,lng:103.8545}).locked,true);
});
test('以前存成剪纸的日历照样能打开',()=>{const o={...c,style:'paper'};assert.ok(!('style' in Core.view(o,'2026-12-24')));assert.ok(!('style' in Core.clean(o)))});
test('真心话：要有话题和回答，刮开前不透露',()=>{
  const mk=o=>({...sample(),days:sample().days.map((d,i)=>i==5?{type:'truth',mode:'scratch',title:'第一印象',text:'很酷',...o}:d)}),c=Core.clean(mk());
  assert.deepEqual(Core.view(c,'2026-12-31').days[5].puzzle,{mode:'scratch'});assert.equal(Core.solve(c,'2026-12-31',5,'').gift.text,'很酷');assert.throws(()=>Core.clean(mk({text:''})),/还缺回答/);
  for(const type of['book','music','place'])assert.deepEqual(Core.view(Core.clean(mk({type,title:'秘密'})),'2026-12-31').days[5].puzzle,{mode:'scratch'});
});
test('英文：报错和日期跟着请求的语言走，默认中文',()=>{
  const b=sample();b.days[5]={};assert.throws(()=>Core.clean(b,true,'en'),{message:'Dec 29: No gift chosen yet'});assert.throws(()=>Core.clean(b),/12月29日/);
  assert.equal(Core.solve(c,'2026-12-24',1,'',false,'en').error,'This one opens on Dec 25');
  assert.equal(Core.solve(spot(),'2026-12-31',5,{lat:1.2898,lng:103.8545},false,'en').near,'less than 500 m');
});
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
    assert.match((await(await fetch(u+'/api/c/nope',{headers:{'X-Lang':'en'}})).json()).error,/can't be found/);
    const e=sample();e.to='新名字';assert.equal((await j('/api/edit/'+key,'PUT',e))[0],200);assert.equal((await j('/api/c/'+id))[1].to,'新名字');
    const raw=await fetch(u+'/..%2fserver.js');assert.equal(raw.status,404);assert.equal((await fetch(u+'/c/'+id)).status,200);assert.match(await(await fetch(u+'/config.js')).text(),/HOSTED/);
    assert.match((await fetch(u+'/style.css')).headers.get('content-type'),/css/);
    assert.equal((await j('/api/edit/'+key,'DELETE'))[0],200);assert.equal((await j('/api/c/'+id))[0],404);
  }finally{s.close();s.closeAllConnections();fs.rmSync(dir,{recursive:true})}
});
test('频率限制：新建每小时 10 本，换实例也算数，过一小时恢复',async()=>{
  const{handler}=require('../server.js'),{limiter,who}=require('../limit.js'),m=new Map(),store={async load(k){return m.get(k)??null},async save(k,v){m.set(k,v)}};
  let now=new Date('2026-12-25T00:00:00Z');
  const call=async(h,body,ip='1.1.1.1',method='POST',url='/api/calendars')=>{const r={h:{},setHeader(k,v){r.h[k]=v},writeHead(s){r.s=s},end(b){r.b=JSON.parse(b)}};await h({url,method,body,headers:{'x-real-ip':ip}},r);return r};
  const mk=()=>handler({store,now:()=>now,ip:q=>q.headers['x-real-ip']}),h=mk();
  assert.equal((await call(h,{})).s,400);
  for(let i=0;i<10;i++)assert.equal((await call(h,sample())).s,201);
  for(const x of[h,mk()]){const r=await call(x,sample());assert.equal(r.s,429);assert.equal(r.h['Retry-After'],3600);assert.match(r.b.error,/60 分钟/)}
  assert.equal((await call(h,sample(),'2.2.2.2')).s,201);assert.ok(![...m.keys()].join().includes('1.1.1.1'));
  assert.equal((await call(h,null,'1.1.1.1','GET','/api/c/'+[...m.keys()].find(k=>k.startsWith('limit-')))).s,404);
  now=new Date(+now+36e5);assert.equal((await call(mk(),sample())).s,201);
  const l=limiter(store);for(let i=0;i<120;i++)assert.equal(l.any('3.3.3.3',0),0);assert.equal(l.any('3.3.3.3',0),60);assert.equal(l.any('3.3.3.3',6e4),0);
  assert.equal(who('2001:db8:1:2:3::4'),who('2001:0db8:1:2::9'));assert.notEqual(who('2001:db8:1:2::1'),who('2001:db8:1:3::1'));assert.equal(who('::ffff:1.2.3.4'),'1.2.3.4');
});
test('省额度：做一本写一次，朋友来一次读一次，没改动不写；统计只有数字',async()=>{
  const{handler}=require('../server.js'),{newId}=require('../stats.js'),m=new Map(),count={load:0,save:0,names:0};
  const store={async load(k){count.load++;return structuredClone(m.get(k)??null)},async save(k,v){count.save++;m.set(k,structuredClone(v))},async remove(k){m.delete(k)},async names(){count.names++;return[...m.keys()].map(id=>({id,at:Date.parse('2026-12-20T00:00:00Z'),size:10}))}};
  let now=new Date('2026-12-31T04:00:00Z');const h=handler({store,now:()=>now,ip:()=>'1.1.1.1',password:'pw'});
  const call=async(url,method='GET',body,hh=h)=>{const r={setHeader(){},writeHead(s){r.s=s},end(b){r.b=JSON.parse(b)}};await hh({url,method,body,headers:{}},r);return r},st=async()=>{now=new Date(+now+3e5);return(await call('/api/stats','POST',{password:'pw'})).b};
  const a=(await call('/api/calendars','POST',sample())).b;assert.match(a.id,/-261231$/);assert.equal(count.save,1);assert.ok(newId(Date.parse('2026-12-31T16:00:00Z')).endsWith('-270101'));
  count.load=0;await Promise.all([1,2].map(()=>call('/api/c/'+a.id)));for(let i=0;i<8;i++)assert.ok((await call('/api/c/'+a.id+'/solve','POST',{day:i,giveup:true})).b.ok);assert.equal(count.load,1);
  assert.equal((await call('/api/edit/'+a.key,'PUT',sample())).s,200);assert.equal(count.save,1);
  await call('/api/edit/'+a.key,'PUT',{...sample(),to:'新名字'});assert.equal(count.save,2);assert.equal((await call('/api/c/'+a.id)).b.to,'新名字');
  m.set('A'.repeat(22),m.get(a.id));m.set('limit-x',{});
  assert.equal((await call('/api/stats','POST',{password:'x'})).s,403);assert.equal((await call('/api/stats','POST',{})).s,403);for(const password of['',undefined])assert.equal((await call('/api/stats','POST',{password:password??'x'},handler({store,password}))).s,403);
  const link=require('crypto').createHash('sha256').update('secret-link').digest('hex'),hl=handler({store,now:()=>now,password:'',statsLink:link});assert.equal((await call('/api/stats','POST',{password:'secret-link'},hl)).s,200);assert.equal((await call('/api/stats','POST',{password:link},hl)).s,403);count.names=0;
  let s=await st();assert.deepEqual([s.total,s.days[0].n,s.days[11].n],[2,1,1]);assert.ok(!/小鱼|名字|秘密/.test(JSON.stringify(s)));
  await call('/api/stats','POST',{password:'pw'});assert.equal(count.names,1);
  await call('/api/edit/'+a.key,'DELETE');assert.equal((await call('/api/c/'+a.id)).s,404);assert.equal((await st()).total,1);
  for(let i=0;i<10;i++)await call('/api/stats','POST',{password:'x'});assert.equal((await call('/api/stats','POST',{password:'x'})).s,429);
});
test('Vercel Blob 存储：私有、不走缓存、能改能删',async()=>{
  const m=new Map(),seen=[];const sdk={async get(p,o){seen.push(o);return m.has(p)?{stream:new Blob([m.get(p)]).stream()}:null},async put(p,b,o){seen.push(o);m.set(p,b)},async del(p){m.delete(p)},async list(o){const a=[...m.keys()].filter(k=>k.startsWith(o.prefix)),i=+(o.cursor||0);return{blobs:a.slice(i,i+1).map(pathname=>({pathname,size:5,uploadedAt:new Date(0)})),hasMore:i+1<a.length,cursor:String(i+1)}}};
  const s=require('../store.js').blob(sdk);assert.equal(await s.load('a'),null);await s.save('a',{x:1});assert.deepEqual(await s.load('a'),{x:1});await s.save('b',{});assert.deepEqual(await s.names(),[{id:'a',at:0,size:5},{id:'b',at:0,size:5}]);await s.remove('a');assert.equal(await s.load('a'),null);
  assert.ok(seen.every(o=>o.access=='private'));assert.equal(seen[0].useCache,false);
  // 新编号走缓存，编辑时读原件；存的是压缩过的，以前没压缩的也能读
  const id='A'.repeat(22)+'-261225',big={x:'ab1/'.repeat(5000)};seen.length=0;await s.save(id,big);assert.equal(seen[0].cacheControlMaxAge,240);assert.ok(m.get(`calendars/${id}.json`).length<2000);
  assert.deepEqual(await s.load(id),big);await s.load(id,true);assert.deepEqual(seen.slice(1).map(o=>o.useCache),[true,false]);m.set('calendars/old.json','{"y":2}');assert.deepEqual(await s.load('old'),{y:2});
});
