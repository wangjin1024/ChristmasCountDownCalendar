// 画面：同一套构图，由两种“画笔”(book / paper) 画出来。坐标系 1600×1000，小屋在正中。
const INK='#40291f';
const E=(x,y,a,b=a)=>`M${x-a} ${y}a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0Z`;
const R=(x,y,w,h,r=0)=>`M${x+r} ${y}h${w-2*r}q${r} 0 ${r} ${r}v${h-2*r}q0 ${r} ${-r} ${r}h${2*r-w}q${-r} 0 ${-r} ${-r}v${2*r-h}q0 ${-r} ${r} ${-r}Z`;
const G=(x,y,s,c,sx=1)=>`<g transform="translate(${x} ${y}) scale(${s*sx} ${s})">${c}</g>`;
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const rnd=i=>{const v=Math.sin(i*127.1+3.7)*43758.5;return v-Math.floor(v)};

function brush(book,tint="#1b1030"){
  // S 画色块；L 画线。o.f=阴影层级(剪纸)，o.h=蜡笔排线(绘本)，o.n=不描边
  const S=(d,c,o={})=>book
    ?`<path d="${d}" fill="${c}" ${o.n?'':`stroke="${INK}" stroke-width="${o.w||4}" stroke-linejoin="round"`}/>`+(o.h?`<path d="${d}" fill="url(#hatch)"/>`:'')
    :`<path d="${d}" fill="${c}" ${o.f===0?'':`filter="url(#sh${o.f||1})"`}/>`;
  const L=(d,c,w=4)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return{book,S,L,tint};
}
const defs=tint=>`<defs>
<filter id="crayon" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="4" result="a"/><feDisplacementMap in="SourceGraphic" in2="a" scale="9" xChannelSelector="R" yChannelSelector="G" result="w"/><feTurbulence type="fractalNoise" baseFrequency=".35 .5" numOctaves="3" seed="9" result="b"/><feDisplacementMap in="w" in2="b" scale="4" xChannelSelector="R" yChannelSelector="G" result="e"/><feColorMatrix in="b" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -8 0 0 0 6" result="m"/><feComposite in="e" in2="m" operator="in"/></filter>
<pattern id="hatch" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M3 0V13" stroke="#5a2f2a" stroke-opacity=".17" stroke-width="4"/><path d="M9 0V13" stroke="#fff" stroke-opacity=".2" stroke-width="3"/></pattern>
${[[1,3,3,.34],[2,8,7,.4],[3,15,14,.46]].map(([i,y,b,o])=>`<filter id="sh${i}" x="-20%" y="-20%" width="140%" height="150%"><feOffset in="SourceAlpha" dx="-1.1" dy="-1.5" result="o"/><feFlood flood-color="#fff6e2" flood-opacity=".75"/><feComposite in2="o" operator="in" result="lip"/><feOffset in="SourceGraphic" dx="1.3" dy="${1.4+i*.6}"/><feComponentTransfer result="edge"><feFuncR type="linear" slope=".6"/><feFuncG type="linear" slope=".55"/><feFuncB type="linear" slope=".58"/></feComponentTransfer><feDropShadow in="edge" dx="${y*.5}" dy="${y}" stdDeviation="${b*.6}" flood-color="${tint}" flood-opacity="${o}" result="d"/><feMerge><feMergeNode in="d"/><feMergeNode in="lip"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`).join('')}
<filter id="fibre" filterUnits="userSpaceOnUse" x="0" y="-300" width="1600" height="1480"><feTurbulence type="fractalNoise" baseFrequency=".5 .7" numOctaves="3"/><feDiffuseLighting lighting-color="#fff" surfaceScale=".9" diffuseConstant="1.18"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting><feComposite in2="SourceGraphic" operator="arithmetic" k1=".55" k2="0" k3=".46" k4="0"/><feComposite in2="SourceAlpha" operator="in"/></filter>
</defs>`;
// 包装成一张图片，滤镜只渲染一次，动画时不卡
function picture(k,box,body,bg){
  const[x,y,w,h]=box,r=`<rect x="${x}" y="${y}" width="${w}" height="${h}"`;
  const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${w*(w<400?3:1)}" height="${h*(w<400?3:1)}">${defs(k.tint)}${k.book?(bg?`${r} fill="#fff6e2"/>`:'')+`<g filter="url(#crayon)">${body}</g>`:(bg?`<g filter="url(#fibre)">${body}</g>`:body)}</svg>`;
  return'data:image/svg+xml,'+encodeURIComponent(s);
}

/* ---------- 小零件 ---------- */
function pine(k,x,y,s,c,snow){
  const t=(a,b,w)=>`M0 ${a}Q${w*.25} ${(a+b)/2} ${w} ${b}Q${w*.75} ${b+16} ${w*.5} ${b+3}Q${w*.25} ${b+18} 0 ${b+5}Q${-w*.25} ${b+18} ${-w*.5} ${b+3}Q${-w*.75} ${b+16} ${-w} ${b}Q${-w*.25} ${(a+b)/2} 0 ${a}Z`;
  const cap=(a,w)=>`M0 ${a}Q${w*.3} ${a+34} ${w} ${a+50}Q${w*.6} ${a+66} ${w*.35} ${a+50}Q0 ${a+76} ${-w*.35} ${a+50}Q${-w*.6} ${a+66} ${-w} ${a+50}Q${-w*.3} ${a+34} 0 ${a}Z`;
  return G(x,y,s,k.S(R(-11,-40,22,42),'#8a5638')+[[-150,-30,88],[-215,-100,70],[-275,-170,50]].map(([a,b,w])=>k.S(t(a,b,w),c,{h:1})+(k.book?'':many(5,i=>{const x=(i-2)*w*.3;return`<circle cx="${x.toFixed(1)}" cy="${(b-13-Math.abs(i-2)*-3).toFixed(1)}" r="3" fill="#fff1d8" opacity=".85"/>`})+k.L(many(4,i=>`M${((i-1.5)*w*.27).toFixed(1)} ${b-34}l-6 11m6 -11l6 11`),'#0c3b40',2.5))+(snow?k.S(cap(a,w*.42),'#fffdf6',{n:1,f:1}):'')).join(''));
}
function palm(k,x,y,s,c,flip=1){
  const fr=[-62,-34,-6,24,52].map((a,i)=>[a,150-Math.abs(i-2)*12]);
  const f=(sx)=>fr.map(([a,l],i)=>`<g transform="scale(${sx} 1) rotate(${a})">${k.S(`M0 0Q${l*.45} ${-l*.36} ${l} ${l*.16}Q${l*.8} ${l*.06} ${l*.72} ${l*.13}Q${l*.62} ${-l*.02} ${l*.5} ${l*.08}Q${l*.42} ${-l*.05} ${l*.28} ${l*.06}Q${l*.2} ${-l*.02} 0 0Z`,i%2?c[1]:c[0],{h:1})}${k.book?'':k.L(`M8 -2Q${l*.45} ${-l*.22} ${l*.86} ${l*.06}`,'#fff1d8',2)}</g>`).join('');
  return G(x,y,s,k.S('M-16 0Q-6 -150 34 -285L54 -280Q24 -150 20 0Z','#b98556',{h:1})+many(6,i=>k.L(`M${-9+i*6} ${-40-i*40}q14 8 26 0`,'#8a5a38',4))+`<g transform="translate(44 -284)">${f(-1)}${f(1)}${k.S(E(-10,12,11),'#8a5638')}${k.S(E(10,14,11),'#a06a44')}</g>`,flip);
}
const face=(k,x,y,g=9)=>`<g fill="${INK}"><ellipse cx="${x-g}" cy="${y}" rx="3.2" ry="4.2"/><ellipse cx="${x+g}" cy="${y}" rx="3.2" ry="4.2"/></g><g fill="#f58f84" opacity=".85"><ellipse cx="${x-g-9}" cy="${y+8}" rx="6" ry="4"/><ellipse cx="${x+g+9}" cy="${y+8}" rx="6" ry="4"/></g>`;
const cat=k=>k.S('M26 -8Q62 -4 54 -40Q50 -52 42 -42Q46 -22 22 -26Z','#ef9a4e')+k.S('M-28 0Q-36 -56 0 -58Q36 -56 28 0Z','#f3a75c',{h:1})+k.S(E(0,-14,15,16),'#fff3dc',{n:1,f:0})+k.S('M-34 -86L-32 -120L-12 -106Q0 -110 12 -106L32 -120L34 -86Q36 -54 0 -54Q-36 -54 -34 -86Z','#f3a75c')+k.S(E(0,-70,13,10),'#fff3dc',{n:1,f:0})+face(k,0,-82,14)+k.L('M-5 -70Q-2 -66 0 -70Q2 -66 5 -70',INK,3)+k.S('M-30 -60Q0 -44 30 -60L31 -48Q0 -32 -31 -48Z','#d8413c')+k.S('M10 -46L26 -48L28 -16L14 -14Z','#d8413c');
const snowman=k=>k.S(E(0,-30,36,32),'#fffdf6',{h:0})+k.S(E(0,-78,26,25),'#fffdf6')+k.S('M-24 -66Q0 -52 24 -66L25 -56Q0 -42 -25 -56Z','#3f8f7a')+k.S('M-22 -92Q0 -86 22 -92L18 -122Q0 -130 -18 -122Z','#d8413c')+k.S(E(0,-128,8),'#fffdf6')+face(k,0,-82,8)+k.S('M-2 -78L18 -73L-1 -70Z','#f2883c',{w:3})+k.L('M-34 -40L-58 -60M-50 -53L-58 -46M34 -40L56 -62',INK,4)+`<circle cx="0" cy="-36" r="3.5" fill="${INK}"/><circle cx="0" cy="-20" r="3.5" fill="${INK}"/>`;
const otter=k=>k.S('M20 -6Q70 2 74 -26Q56 -18 24 -28Z','#8d5f43')+k.S('M-28 0Q-34 -64 0 -66Q34 -64 28 0Z','#a5714f',{h:1})+k.S(E(0,-24,17,22),'#f6dfbd',{n:1,f:0})+k.S(E(-27,-108,9),'#8d5f43')+k.S(E(27,-108,9),'#8d5f43')+k.S('M-36 -88Q-36 -120 0 -120Q36 -120 36 -88Q36 -58 0 -58Q-36 -58 -36 -88Z','#a5714f')+k.S(E(0,-76,21,15),'#f6dfbd',{n:1,f:0})+face(k,0,-92,16)+k.S(E(0,-83,7,5),INK,{n:1,f:0})+k.L('M-7 -73Q-3 -68 0 -73Q3 -68 7 -73',INK,3)+k.S('M36 -44L48 -44L42 -14Z','#e8a75c')+k.S(E(42,-54,14,13),'#ff9db0')+k.S('M24 -40Q38 -32 44 -34L42 -24Q26 -24 20 -32Z','#8d5f43');
const lamp=k=>k.S(R(-6,-210,12,210),'#4b4a63')+k.S(R(-15,-14,30,16,4),'#4b4a63')+k.S('M-20 -256L20 -256L14 -210L-14 -210Z','#ffd66b')+k.S('M-28 -256L0 -282L28 -256Z','#4b4a63')+k.S('M-26 -260Q-10 -284 0 -290Q12 -284 26 -260Q10 -268 -26 -260Z','#fffdf6',{n:1});
const pot=(k,c)=>k.S('M-20 -30L20 -30L14 0L-14 0Z',c)+[-44,-16,16,44].map(a=>`<g transform="translate(0 -30) rotate(${a})">${k.S('M0 0Q-14 -28 0 -54Q14 -28 0 0Z','#4fa06a')}</g>`).join('');
const flower=(k,c)=>many(5,i=>`<g transform="rotate(${i*72})">${k.S(E(0,-13,9,12),c,{w:3})}</g>`)+k.S(E(0,0,6),'#ffd24d',{w:3});
const cart=k=>k.S('M-70 -190Q0 -250 70 -190Z','#ff7d6e')+k.S('M-24 -199Q0 -232 24 -199L24 -190L-24 -190Z','#fff6e2',{n:1,f:0})+k.S(R(-5,-190,10,112),'#fff6e2')+k.S(R(-68,-88,136,66,8),'#5cc4ba',{h:1})+k.S(R(-52,-74,104,36,6),'#fff6e2')+k.S('M-20 -46L-8 -46L-14 -40Z','#e8a75c',{w:3})+[[-28,'#ff9db0'],[0,'#ffd24d'],[28,'#a8dc8c']].map(([x,c])=>k.S(E(x,-59,10),c,{w:3})).join('')+k.S(E(-40,-16,19),'#fff6e2')+k.S(E(40,-16,19),'#fff6e2')+k.S(E(-40,-16,5),INK,{n:1})+k.S(E(40,-16,5),INK,{n:1});

/* ---------- 四个场景 ---------- */
// 7 天：阁楼 1 扇；8 天：阁楼 2 扇。最后一天永远是大门
const doorsFor=n=>[...(n==8?[[737,343,52,70],[811,343,52,70]]:[[765,322,70,78]]),[647,484,76,96],[762,484,76,96],[877,484,76,96],[647,648,76,94],[877,648,76,94],[754,660,92,160]];
const LOOK={
 'book-winter':{sky:'#86aed0',title:'#fffaf0',acc:'#c93f3b',acc2:'#3f7d63',shut:'#3f8f7a',wall:'#e0694f',tree:['#2f7560','#4d9478'],far:['#b9d3e6','#dbe8ee']},
 'paper-winter':{sky:'#1d3b66',title:'#fff4d6',acc:'#c8393c',acc2:'#28537f',shut:'#1f6a5c',wall:'#cf4440',tree:['#1c5a5a','#2d7a70'],far:['#8fb8d2','#c5dcea']},
 'book-summer':{sky:'#8fd8e6',title:'#40291f',acc:'#e2574c',acc2:'#3aa899',shut:'#3fa89a',wall:'#ffb3a7',tree:['#4fae5e','#7cc35f'],far:['#cdbfe6','#a994cf']},
 'paper-summer':{sky:'#c9446c',title:'#fff4d6',acc:'#d9456b',acc2:'#ffab6b',shut:'#f07a55',wall:'#2f9e98',tree:['#0f6f66','#1f8d78'],far:['#c9476f','#96305f']}};
const RINGS={winter:['#28537f','#3f74a2','#6d9fc2','#a9cbdd','#ffecc0'],summer:['#e5606f','#f58269','#ffab6b','#ffd085','#fff3cc']};

function backdrop(k,th,c){
  let o='';
  if(k.book){
    o+=k.S('M-20 -320H1620V1200H-20Z',c.sky,{n:1});
    o+=many(70,i=>k.L(`M${-60+rnd(i)*1600} ${-290+i*16}q${90+rnd(i+9)*90} ${-24+rnd(i+5)*30} ${220+rnd(i+3)*200} 0`,th=='winter'?'#a9c8e0':'#b4e8ee',9));
    if(th=='winter'){
      o+=k.S(E(1090,170,54),'#ffe9a6')+k.S(E(1112,154,44),c.sky,{n:1});
      o+=many(34,i=>k.S(E(rnd(i)*1600,-280+rnd(i+50)*760,4+rnd(i+7)*5),'#fffdf6',{n:1}));
    }else{
      o+=many(14,i=>`<g transform="translate(1070 170) rotate(${i*360/14})">${k.L('M0 -74V-98','#ffb62e',9)}</g>`)+k.S(E(1070,170,58),'#ffd24d',{h:1})+face(k,1070,166,16)+k.L('M1062 180Q1070 190 1078 180',INK,4);
      o+=[[360,190,1],[1330,290,.8],[560,-60,.9],[1010,-110,.7],[170,330,.7]].map(([x,y,s])=>cloud(k,x,y,s)).join('');
    }
  }else{
    const r=RINGS[th];
    o+=k.S('M-20 -320H1620V1200H-20Z',c.sky,{f:0});
    o+=[820,670,530,400,285].map((q,i)=>k.S(blob(800,430,q,i),r[i],{f:3})).join('');
    if(th=='winter')o+=many(26,i=>k.S(star(rnd(i)*1600,-260+rnd(i+50)*560,7+rnd(i+7)*8),i%3?'#fff4d6':'#ffd36e')).trim();
    o+=[[330,210,1.1],[1290,170,1],[500,20,.7],[1130,330,.7]].map(([x,y,s])=>cloud(k,x,y,s)).join('');
  }
  return o;
}
const star=(x,y,r)=>'M'+many(10,i=>{const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.45:r;return`${(x+q*Math.cos(a)).toFixed(1)} ${(y+q*Math.sin(a)).toFixed(1)}${i<9?'L':''}`})+'Z';
const blob=(x,y,r,s)=>{const n=16,p=Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI,q=r*(1+.035*Math.sin(a*5+s*2));return[x+q*Math.cos(a),y+q*Math.sin(a)]});const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let d='M'+m(p[n-1],p[0]);p.forEach((q,i)=>d+=`Q${q} ${m(q,p[(i+1)%n])}`);return d+'Z'};
const cloud=(k,x,y,s)=>G(x,y,s,k.S('M-90 30Q-120 30 -112 2Q-100 -22 -70 -14Q-60 -56 -16 -50Q18 -72 48 -38Q90 -44 92 -8Q124 -4 112 30Z','#fffdf6',{f:2}));

const flake=(x,y,r)=>`<g transform="translate(${x} ${y})" stroke="#fffdf6" stroke-width="3.5" stroke-linecap="round" fill="none">${many(6,i=>`<path transform="rotate(${i*60})" d="M0 0V${-r}M0 ${-r*.55}l5 -5M0 ${-r*.55}l-5 -5"/>`)}</g>`;
function winterScene(k,c){
  const{S,L}=k,snow='#fffdf6';let o=backdrop(k,'winter',c);
  o+=S('M-20 700Q180 540 390 660Q600 540 820 640Q1060 520 1260 650Q1440 560 1620 660V1200H-20Z',c.far[0],{f:3,h:1});
  o+=[[70,.62],[180,.75],[300,.6],[430,.7],[1160,.66],[1290,.8],[1420,.62],[1530,.74]].map(([x,s],i)=>pine(k,x,745+i%3*8,s,c.tree[1],0)).join('');
  o+=S('M-20 790Q240 690 520 770Q800 700 1090 765Q1360 690 1620 770V1200H-20Z',c.far[1],{f:3});
  if(!k.book)o+=[[60,735],[215,718],[420,735],[1110,735],[1240,722],[1400,712],[1560,735]].map(([x,y])=>flake(x,y,16)).join('');
  o+='<!--|trees|850-->';
  o+=[[120,1.15,840],[330,1.35,850],[510,.95,815],[1115,1.05,820],[1310,1.4,850],[1500,1.15,845]].map(([x,s,y],i)=>pine(k,x,y,s,c.tree[i%2],1)).join('');
  o+='<!--|house|823-->';
  o+=S(R(905,235,46,130),'#b5564a',{h:1})+S('M896 240Q900 216 928 220Q958 216 960 240Z',snow);
  o+=[[934,196,12],[950,172,15],[972,146,19]].map(([x,y,r])=>S(E(x,y,r*1.2,r),'#eef4f6')).join('');
  o+=S(R(605,425,390,398),c.wall,{f:3,h:1});
  o+=many(9,i=>L(`M612 ${470+i*40}H988`,k.book?'#a8432f':'#b23431',3));
  if(!k.book)o+=many(4,j=>many(12,i=>`<path d="M${614+i*31+j%2*15} ${626+j*46}q15 20 30 0" fill="none" stroke="#f08a6c" stroke-width="2.5"/>`));o+=S('M800 232L1000 440H600Z',c.wall,{h:1,f:1});
  o+=S(R(605,602,390,16),'#fff1d8');
  o+=S('M800 196L1034 436Q1038 456 1016 458L800 262L584 458Q562 456 566 436Z','#8a5638',{f:2});
  o+=S('M800 184Q816 188 1036 428Q1046 446 1028 450Q1014 454 1006 434Q996 462 978 440Q966 420 954 398Q940 408 928 378Q900 372 880 326Q850 316 800 258Q750 316 720 326Q700 372 672 378Q660 408 646 398Q634 420 622 440Q604 462 594 434Q586 454 572 450Q554 446 564 428Q784 188 800 184Z',snow,{f:2});
  const bulbs=['#ffd24d','#f2705f','#7fd0c0','#ffffff'];
  o+=L('M606 452Q670 484 735 456Q800 484 865 456Q930 484 994 452',INK,3)+many(13,i=>S(E(612+i*31.4,462+Math.abs(Math.sin(i*.785))*8,6,8),bulbs[i%4],{w:2}));
  o+=frames(k,'#fff1d8',snow);
  o+=S(R(735,816,130,18,6),'#c9b7a4')+S('M728 820Q760 806 800 812Q845 806 872 820Q860 828 800 824Q745 828 728 820Z',snow,{n:1});
  o+='<!--|ground|0-->';
  o+=S('M-20 850Q250 790 560 830Q640 812 745 832Q800 838 860 832Q980 808 1080 830Q1350 790 1620 850V1200H-20Z',snow,{f:3});
  o+=S('M752 836Q800 842 850 836Q880 900 1000 1200H600Q720 900 752 836Z',k.book?'#dfe9f0':'#d6e6ef',{n:1,f:0});
  o+=many(24,i=>L(`M${rnd(i)*1600} ${880+rnd(i+20)*100}q16 -8 34 0`,'#c9dbe6',4));
  o+='<!--|cast|884-->';
  o+=G(478,872,1,lamp(k))+G(640,874,1,cat(k))+G(966,876,.95,snowman(k));
  o+=G(1150,890,1,gift(k,'#d8413c','#ffd24d'))+G(1212,896,.75,gift(k,'#3f8f7a','#fff1d8'));
  return o;
}
const gift=(k,a,b)=>k.S(R(-34,-56,68,56,3),a,{h:1})+k.S(R(-40,-70,80,20,4),a)+k.S(R(-7,-70,14,70),b,{w:3})+k.S('M0 -70Q-34 -104 -30 -76Q-22 -66 0 -70Q34 -104 30 -76Q22 -66 0 -70Z',b,{w:3});

// 窗框、窗台
function frames(k,c,sill){const n=k.doors.length-1;return k.doors.map(([x,y,w,h],i)=>{const p=w<60?6:9;return k.S(R(x-p,y-p,w+2*p,h+(i==n?p:2*p),3),c,{f:1})+(i==n?'':k.S(R(x-p-4,y+h+4,w+2*p+8,12,4),sill,{f:1}))}).join('')}

function summerScene(k,c){
  const{S,L}=k,w='#fff6e2';let o=backdrop(k,'summer',c);
  // 滨海湾远景与超级树
  const far={f:2,h:1},a=c.far[0],b=c.far[1];
  o+=[[318,.95],[412,1.3],[505,1]].map(([x,q])=>G(x,700,q,S('M-9 0Q-7 -120 -46 -190Q0 -170 46 -190Q7 -120 9 0Z',b,far)+many(5,i=>L(`M${(i-2)*3} -60Q${(i-2)*5} -130 ${(i-2)*18} -182`,a,2.5))+S('M-74 -196Q0 -146 74 -196Q0 -232 -74 -196Z',a,far))).join('');
  o+=[1075,1158,1241].map(x=>S(`M${x} 700L${x+8} 440H${x+42}L${x+58} 700Z`,a,far)+many(9,i=>L(`M${x+12} ${462+i*24}H${x+42+i}`,b,4))).join('')+S('M1046 440Q1040 412 1062 414H1318Q1346 412 1358 398Q1352 442 1312 443Z',b,far)+many(6,i=>S(E(1090+i*38,408,9,8),'#4fae7a',{w:3}));
  const sea=k.book?['#4fbccb','#7fd6da']:['#17808c','#2aa3a5'];
  o+=S('M-20 672Q400 660 800 672Q1200 662 1620 672V1200H-20Z',sea[0],{f:2,h:1});
  o+=many(26,i=>L(`M${rnd(i)*1600} ${692+rnd(i+31)*90}q14 -10 28 0t28 0`,'#d8f5f0',4));
  o+=G(420,730,.9,S('M-46 0H46L30 24H-30Z','#e2574c')+S('M-2 -6V-78L-40 -6Z',w)+S('M6 -6V-66L38 -6Z','#ffd24d'));
  o+=S('M-20 800Q240 740 560 790Q800 770 1060 790Q1360 740 1620 800V1200H-20Z',k.book?'#8fd07c':'#4fb58a',{f:3,h:1});
  o+='<!--|trees|850-->';
  o+=[[70,1.5,850,1],[222,1.12,840,-1],[1428,1.15,840,1],[1545,1.55,860,-1]].map(([x,q,y,f])=>palm(k,x,y,q,c.tree,f)).join('');
  o+=[[545,840,1.5],[1052,840,1.5],[1110,846,1.1]].map(([x,y,q])=>G(x,y,q,many(5,i=>`<g transform="rotate(${(i-2)*30})">${S('M0 0Q-15 -30 0 -62Q15 -30 0 0Z',c.tree[i%2],{h:1})}</g>`)+G(0,-14,.6,flower(k,'#ff8fa8')))).join('');
  o+='<!--|house|823-->';
  // 彩色店屋
  o+=S('M594 446Q600 404 652 396Q664 330 716 316Q742 250 800 246Q858 250 884 316Q936 330 948 396Q1000 404 1006 446Z',w,{f:3});
  o+=S('M616 440Q624 416 668 410Q680 346 728 330Q752 268 800 264Q848 268 872 330Q920 346 932 410Q976 416 984 440Z',c.wall,{h:1,f:1});
  o+=S(E(800,230,15),k.book?'#ffd24d':'#ffd085');
  o+=S(R(605,440,390,383),c.wall,{f:3,h:1})+S(R(590,434,420,20,5),w,{f:2});
  o+=[605,731,849,975].map(x=>S(R(x,454,20,366),w,{f:1})).join('');
  // 花砖
  o+=[[629,776],[873,776]].map(([x,y])=>many(3,i=>S(R(x+i*32,y,30,34,2),i%2?'#ffd085':'#fff6e2',{w:3,f:1})+S(star(x+15+i*32,y+17,11),i%2?'#e2574c':'#3aa899',{n:1,f:0}))).join('');
  // 扇形气窗
  o+=[685,800,915].map(x=>S(`M${x-47} 484V474Q${x} 446 ${x+47} 474V484Z`,'#ffd085',{f:1})).join('');
  o+=frames(k,w,k.book?'#ffd24d':'#ffd085');
  // 条纹遮阳篷
  o+=many(12,i=>{const x=584+i*36;return S(`M${600+i*33.4} 598H${633.4+i*33.4}L${x+36} 632Q${x+36} 648 ${x+18} 648Q${x} 648 ${x} 632Z`,i%2?w:c.acc,{f:1,w:3})});
  // 灯笼
  o+=[612,988].map(x=>L(`M${x} 648V664`,INK,3)+S(E(x,680,15,17),'#e2574c',{w:3})+S(R(x-7,694,14,6),'#ffd24d',{w:3})).join('');
  o+=S(R(735,816,130,16,5),w,{f:1});
  o+='<!--|ground|0-->';
  o+=S('M-20 850Q300 806 620 830Q800 840 980 830Q1300 806 1620 850V1200H-20Z',k.book?'#ffe3a6':'#ffdf9c',{f:3});
  o+=many(40,i=>S(E(rnd(i)*1600,872+rnd(i+20)*110,3),'#e9b96c',{n:1,f:0}));
  o+='<!--|cast|884-->';
  o+=G(738,842,.8,pot(k,'#e2574c'))+G(862,842,.8,pot(k,'#e2574c'));
  o+=G(646,882,1,otter(k))+G(1190,884,1.1,cart(k));
  // 椰子饮料与花
  o+=G(966,868,1,S(E(0,-26,30,28),'#6fbf5a',{h:1})+S(E(0,-46,20,8),w)+L('M4 -48L18 -84L32 -88','#e2574c',6)+`<g transform="translate(-16 -52) scale(.8)">${flower(k,'#ff8fa8')}</g>`);
  o+=[[420,900,1.5,'#ff7d8e'],[466,922,1.1,'#fff6e2'],[372,926,1.1,'#ffb347'],[1330,912,1.4,'#ff7d8e'],[1384,930,1.1,'#fff6e2'],[70,910,1.4,'#ffb347']].map(([x,y,s,q])=>G(x,y,s,flower(k,q))).join('');
  return o;
}

/* ---------- 门扇 ---------- */
function leaf(k,th,c,w,h,right,big){
  const{S,L}=k;let o=S(R(2,2,w-4,h-4,2),c.shut,{f:0,h:1,w:4});
  if(th=='winter'){
    o+=L(`M${w/3} 6V${h-6}M${w*2/3} 6V${h-6}`,k.book?'#2b6a5a':'#185549',2)+S(R(4,12,w-8,9),'#fff1d8',{w:2})+S(R(4,h-21,w-8,9),'#fff1d8',{w:2});
  }else{
    const n=big?14:8,s=(h-20)/n;o+=many(n,i=>S(R(7,10+i*s,w-14,s*.55,1),k.book?'#8fd8c8':'#ffa07c',{w:1.5,f:1}));
  }
  if(big)o+=S(E(right?10:w-10,h*.66,4.5),'#ffd24d',{w:2});
  return picture(k,[0,0,w,h],o);
}

/* ---------- 礼物图标 100×100 ---------- */
const ICONS={
 song:k=>k.S(R(8,14,66,72,3),'#e2574c',{h:1,w:3})+k.S(E(60,50,33),'#3a3346',{w:3})+k.L('M60 25A25 25 0 0 1 85 50M60 75A25 25 0 0 1 35 50','#8b83a0',2.5)+k.S(E(60,50,12),'#ffd24d',{w:3})+k.S(E(60,50,3),'#fff',{n:1,f:0}),
 photo:k=>`<g transform="rotate(-6 50 50)">${k.S(R(16,8,68,82,2),'#fffdf6',{w:3})}${k.S(R(23,15,54,50),'#8fcbe0',{w:2,f:0})}${k.S('M23 65V52L42 34L56 50L64 42L77 54V65Z','#4fa06a',{w:2,f:0})}${k.S(E(64,28,7),'#ffd24d',{w:2,f:0})}</g>`,
 book:k=>k.S('M6 24Q30 10 50 24Q70 10 94 24V82Q70 70 50 84Q30 70 6 82Z','#3aa899',{w:3})+k.S('M12 22Q32 10 50 24V76Q32 64 12 74Z','#fffdf6',{w:3})+k.S('M88 22Q68 10 50 24V76Q68 64 88 74Z','#fffdf6',{w:3})+k.L('M20 34Q32 28 42 35M20 46Q32 40 42 47M20 58Q32 52 42 59M58 35Q68 28 80 34M58 47Q68 40 80 46','#c9a78c',3)+k.S('M66 18L76 18V44L71 38L66 45Z','#e2574c',{w:2}),
 moment:k=>k.S(star(50,52,42),'#ffd24d',{w:3,h:1})+face(k,50,50,10)+k.L('M45 60Q50 66 55 60',INK,3),
 place:k=>k.S(E(50,88,24,7),'#8fcbe0',{w:3})+k.S('M50 88Q16 52 18 34Q22 6 50 6Q78 6 82 34Q84 52 50 88Z','#e2574c',{w:3,h:1})+k.S(E(50,36,20),'#fffdf6',{w:3})+face(k,50,33,8)+k.L('M45 42Q50 47 55 42',INK,3),
 food:k=>k.L('M34 26Q28 16 36 8M50 26Q44 16 52 8M66 26Q60 16 68 8','#e9967a',4)+k.S(E(50,42,38,13),'#fff1d8',{w:3})+k.S(E(50,42,31,9),'#ef8a4a',{w:2,f:0})+k.S(E(38,41,8,5),'#fffdf6',{w:2,f:0})+k.S(E(38,41,3.5,2.5),'#ffc02e',{n:1,f:0})+k.S(E(60,43,8,4),'#4fa06a',{w:2,f:0})+k.S('M12 42Q14 84 36 88H64Q86 84 88 42Q50 68 12 42Z','#e2574c',{w:3,h:1}),
 thanks:k=>k.S('M50 88Q8 58 10 34Q14 10 36 14Q46 16 50 28Q54 16 64 14Q86 10 90 34Q92 58 50 88Z','#f0606a',{w:3,h:1})+face(k,50,44,11)+k.L('M45 54Q50 60 55 54',INK,3),
 letter:k=>k.S(R(8,22,84,60,4),'#fff1d8',{w:3})+k.L('M10 80L40 52M90 80L60 52','#c9a78c',3)+k.S('M8 24L50 60L92 24Q90 20 86 20H14Q10 20 8 24Z','#ffdcb8',{w:3})+k.S('M50 66Q34 54 38 46Q44 40 50 48Q56 40 62 46Q66 54 50 66Z','#d8413c',{w:3})
};
