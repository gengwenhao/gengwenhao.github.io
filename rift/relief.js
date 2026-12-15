// A miniature relief in an oblique projection. The narrative and positions
// here are illustrative. This page doesn't request a player's match history.
(() => {
  const host=document.getElementById('relief');
  if (!host) return;
  let s=972;
  const rand=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
  const n=v=>Math.round(v*10)/10;
  const iso=(x,y,h=0)=>[n(386+(x-y)*3.17+(x+y-100)*.46), n(306+(x+y-100)*1.72-(x-y)*.56-h)];
  const path=(d,stroke,w,other='')=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" '+other+'/>';
  const line=(a,z=0)=>'M'+a.map(([x,y])=>iso(x,y,z)).join('L');
  const polygon=(a,fill,stroke='',w=1)=>'<path d="M'+a.join('L')+'Z" fill="'+fill+'" '+(stroke?'stroke="'+stroke+'" stroke-width="'+w+'"':'')+'/>';
  const el=(x,y,rx,ry,fill,stroke='none',w=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const use=(name,x,y,scale=1)=>'<use href="#'+name+'" transform="translate('+x+' '+y+') scale('+n(scale)+')"/>';
  const diamond=[[0,0],[100,0],[100,100],[0,100]];
  const edge=(z)=>diamond.map(([x,y])=>iso(x,y,z));
  const wood=(light,dark,mid)=>'<path fill="'+dark+'" d="M0 0l-8 -3 3 -4 -2 -.6 4 -7 -2 -1 5 -11 4.8 11 -1.6 1 4 7 -2 .5 3 4Z"/><path fill="'+mid+'" d="M0 0L-8 -3l4 -5 -3 .5 4 -7 -2 -.5 5 -11Z"/><path fill="'+light+'" d="M0 -26l-5 11 5 -2 -3 2 2 -1 -6 9 7 -3 -5 5 5 -2Z"/>';
  const structure=(a,b,c)=>el(0,0,12,6,'#0b1520',b,.9)+
    '<path d="M-6 -3l2 -15 4 3v15Z" fill="'+b+'"/><path d="M0 0v-15l5 -3 1 15Z" fill="'+c+'"/>'+
    '<path d="M-6 -18l6 3 6 -3 -6 -3Z" fill="'+a+'"/><path d="M0 -17l-3 -6 3 -7 3 7Z" fill="'+a+'"/>'+
    '<path d="M-4 -9l4 2 4 -2" stroke="'+a+'" fill="none"/>';
  let html=`<defs>
    <linearGradient id="deep" x1="0" y1="0" x2="1" y2=".3"><stop stop-color="#152d39"/><stop offset=".55" stop-color="#173037"/><stop offset="1" stop-color="#342d2f"/></linearGradient>
    <linearGradient id="rim"><stop stop-color="#5dbecc"/><stop offset=".38" stop-color="#243942"/><stop offset=".76" stop-color="#947952"/><stop offset="1" stop-color="#eed8a1"/></linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2=".1" y2="1"><stop stop-color="#1a5067"/><stop offset=".45" stop-color="#357888"/><stop offset="1" stop-color="#174155"/></linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2b4350"/><stop offset="1" stop-color="#0a131e"/></linearGradient>
    <linearGradient id="road"><stop stop-color="#76abba"/><stop offset=".5" stop-color="#9ea7a4"/><stop offset="1" stop-color="#c29679"/></linearGradient>
    <linearGradient id="column" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffc266" stop-opacity="0"/><stop offset="1" stop-color="#ffc266" stop-opacity=".38"/></linearGradient>
    <radialGradient id="ember"><stop stop-color="#fff5d4"/><stop offset=".22" stop-color="#ffcb76" stop-opacity=".76"/><stop offset="1" stop-color="#ffb155" stop-opacity="0"/></radialGradient>
    <radialGradient id="frost"><stop stop-color="#a3fafa"/><stop offset=".22" stop-color="#6edbf3" stop-opacity=".55"/><stop offset="1" stop-color="#5cdddd" stop-opacity="0"/></radialGradient>
    <radialGradient id="radio"><stop stop-color="#ddffff" stop-opacity=".23"/><stop offset=".8" stop-color="#cfccae" stop-opacity=".04"/><stop offset="1" stop-color="#f9d997" stop-opacity=".28"/></radialGradient>
    <radialGradient id="night"><stop stop-color="#0d141c"/><stop offset=".68" stop-color="#050911"/><stop offset="1" stop-color="#080c13" stop-opacity="0"/></radialGradient>
    <pattern id="fibre" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 1h1.5M3 4h1" stroke="#ddf9ff" opacity=".17" stroke-width=".8"/></pattern>
    <clipPath id="board"><path d="${line(diamond)}Z"/></clipPath>
    <g id="pine">${wood('#427373','#0a2228','#193c40')}</g><g id="fir">${wood('#637162','#18262a','#314341')}</g>
    <g id="gold-tower">${structure('#ffe9b0','#ba9165','#615043')}</g><g id="blue-tower">${structure('#c9f7fb','#70b3bc','#315968')}</g>
  </defs>`;
  html+=el(400,408,375,160,'url(#night)');
  for(const h of [-72,-53,-44]){
    html+=path(line(diamond,h)+'Z','url(#rim)',.75,'opacity=".34"');
  }
  for(const [x,y] of diamond)html+=path('M'+iso(x,y,-72)+'V'+iso(x,y)[1],'#90a2a2',.7,'stroke-dasharray="2 6"');
  for(const z of [-39,-28,-10,0]){
    html+=polygon(edge(z),'#111e29','url(#rim)',1.1);
    if (z===-28 || z===0)for(const i of [1,2]) {
      html+=polygon([edge(z)[i],edge(z)[i+1],edge(z-16)[i+1],edge(z-16)[i]],'url(#floor)','#233f4b');
      for(let a=0;a<=96;a+=4) {
        const x=i===1?100:a,y=i===1?a:100;
        html+=path('M'+iso(x,y,z-3)+'v'+(a%20===0?9:4),a%20===0?'#73a1a6':'#42616b',.75);
      }
    }
  }
  html+=polygon(edge(0),'url(#deep)');
  html+='<g clip-path="url(#board)">';
  // Parallel contour lines, shallow river and three roads.
  for(let i=0;i<21;i++){
    html+=path(line([[i*5,0],[i*5,100]]),'#c9e7e7',.4,'opacity=".16"');
    html+=path(line([[0,i*5],[100,i*5]]),'#c9e7e7',.4,'opacity=".16"');
  }
  const ri='M'+iso(-2,2)+'C'+iso(8,12)+' '+iso(22,10)+' '+iso(25,26)+'S'+iso(41,50)+' '+iso(50,50)+'S'+iso(76,58)+' '+iso(76,75)+'S'+iso(93,91)+' '+iso(102,98);
  for(const [w,c] of [[48,'#0c2029'],[42,'#365960'],[38,'url(#water)']])html+=path(ri,c,w);
  html+=path(ri,'#89b5b4',27,'opacity=".13" stroke-dasharray="1 6"');
  for(const r of [[[8,92],[8,22],[10,15],[18,8],[93,8]],[[8,92],[80,92],[88,88],[92,78],[92,8]],[[8,92],[92,8]]]){
    const d=line(r);
    for(const [w,c,o] of [[21,'#0a1519',.4],[16,'url(#road)',.27],[11,'#353c3a',.6],[1.2,'url(#road)',.8]])
      html+=path(d,c,w,'opacity="'+o+'" stroke-linejoin="round"'+(w<2?' stroke-dasharray="3 4"':''));
  }
  for(const [x,y] of [[18,79],[82,21]]) {
    for(const r of [18,13,8])html+=path(line([[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]],1)+'Z','url(#road)',1,'opacity=".63"');
  }
  const objects=[];
  function add(x,y,what){objects.push({y:iso(x,y)[1],what});}
  function hill(x,y,radius,height) {
    const wall=[];
    const top=[],bottom=[];
    for(let i=0;i<8;i++){
      const a=(i+.4)*Math.PI/4, r=radius*(rand()*.33+.81);
      const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r;
      bottom.push(iso(u,v,-2));top.push(iso(u,v,height+rand()*2));
    }
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      wall.push(polygon([bottom[i],bottom[j],top[j],top[i]],['#152530','#0c171f','#263641','#18252a'][i%4]));
    }
    const light=x>y;
    let rock=wall.join('')+polygon(top,light?'#394441':'#244449',light?'#647065':'#40686b',.9);
    for(let i=0;i<4;i++){
      const [u,v]=iso(x+(rand()-.5)*radius,y+(rand()-.5)*radius,height);
      rock+=use(light?'fir':'pine',u,v,.35+rand()*.52);
    }
    add(x,y,rock);
  }
  for(const h of [[18,33,5,9],[20,46,6,11],[19,62,5,8],[28,57,4,8],[31,42,6,8],[30,73,3,7],
    [43,20,7,11],[54,24,4,8],[65,17,5,8],[45,32,5,9],[59,31,4,6],
    [41,72,5,8],[36,80,3,7],[50,66,5,7],[57,80,5,7],[62,84,3,6],
    [71,45,5,10],[80,39,5,8],[82,53,5,11],[86,67,4,8],[57,56,2,5]])hill(...h);
  for(let i=0;i<730;i++){
    const x=rand()*100,y=rand()*100;
    if(Math.abs(x-y)<14||Math.abs(100-x-y)<7||Math.min(Math.abs(8-x),Math.abs(8-y),Math.abs(92-x),Math.abs(92-y))<3||
      Math.abs(x-y)>62 || Math.hypot(x-65,y-63)<15)continue;
    const [u,v]=iso(x,y);
    add(x,y,use(x>y?'fir':'pine',u,v,.35+rand()*.64));
  }
  html+=objects.sort((a,b)=>a.y-b.y).map(o=>o.what).join('');
  html+=polygon(edge(0),'url(#fibre)');
  html+='</g>'+path(line(diamond)+'Z','url(#rim)',1.2);
  for(const allied of [true,false]){
    for(const [x,y] of [[8,37],[8,68],[30,92],[63,92],[26,74],[40,60]]) {
      const [u,v]=iso(...(allied?[x,y]:[y,x]));
      html+=use(allied?'blue-tower':'gold-tower',u,v,.78);
      html+=el(u,v-19,12,12,'url(#'+(allied?'frost':'ember')+')');
    }
    const [x,y]=allied ? iso(12,88):iso(88,12);
    const a=allied?'#73e6ff':'#ffb96e',b=allied?'#d4ffff':'#fff4cc';
    html+=`<g transform="translate(${x} ${y})">
      <ellipse rx="42" ry="22" stroke="${a}" fill="#192b33"/>
      <ellipse rx="32" ry="17" stroke="${a}" stroke-width="4" fill="none" opacity=".47"/>
      <ellipse cy="-25" rx="60" ry="56" fill="url(#${allied?'frost':'ember'})"/>
      <path fill="${a}" d="M0 -58l-14 29L0 -3l14 -26Z"/><path d="M0 -58L-14 -29 0 -22Z" fill="${b}"/>
      <path d="M0 -22l14 -7L0 -3Z" fill="#090e23" opacity=".5"/>
      <path d="M-27 -24l11 9L-9 -1l-13 -7ZM27 -24l-11 9L9 -1l13 -7Z" fill="${b}"/></g>`;
  }
  html+=`<g transform="translate(443 366)">
    <ellipse rx="53" ry="29" fill="#122b36" stroke="#6c6c5a" stroke-width="7" stroke-dasharray="185 90" transform="rotate(10)"/>
    <ellipse rx="45" ry="23" fill="url(#radio)" stroke="#fbce88" stroke-dasharray="3 4"/>
    <path d="M-14 -12L0 -5 14 -12 7 -1 2 -1 0 7 -2 -1 -7 -1Z" fill="#ffde9e"/>
  </g>
  <path d="M236 362Q243 291 356 294T444 357" fill="none" stroke="#8fe8ff" stroke-width="2.5" stroke-dasharray="5 6" class="trail"/>
  <path d="M569 203Q540 274 457 296" fill="none" stroke="#f0aa75" stroke-width="2" opacity=".8" stroke-dasharray="4 5" class="trail"/>
  <ellipse cx="397" cy="296" rx="87" ry="45" fill="url(#radio)" stroke="#d3b477"/>
  <ellipse cx="397" cy="296" rx="68" ry="36" fill="none" stroke="#f5c67a" stroke-dasharray="2 5"/>
  <path d="M380 300L384 130H417L414 300Z" fill="url(#column)"/>
  `;
  for(const [x,y,allied] of [[288,305,true],[350,315,true],[391,297,true],[451,282,false],[488,261,false],[421,340,true]]) {
    const a=allied?'#84e2fa':'#ffa583';
    html+=`<g transform="translate(${x} ${y})">
      <ellipse cy="-9" rx="28" ry="28" fill="url(#${allied?'frost':'ember'})"/>
      <ellipse rx="12" ry="6" fill="#0a1722" stroke="${a}"/>
      <path d="M-6 -18L0 -24 6 -18 0 -5Z" fill="${a}" stroke="#fff6da" stroke-width=".8"/>
      <path d="M-6 -18L0 -5V-17Z" fill="#1c3041" opacity=".68"/></g>`;
  }
  host.innerHTML=html;
})();
