'use strict';
const $ = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const root = document.documentElement;
const header = $('header'), menu = $('.menu'), theme = $('.theme');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const scene = $('.scene'), canvas = $('canvas'), ctx = canvas.getContext('2d');
const home = $('#home'), progress = $('#progress');
let day = root.dataset.theme === 'day';
let switching = false;
const favicon = $('link[rel="icon"]');
const nightIcon = favicon.href;
function setSummitIcon(light){
  const next = light ? favicon.dataset.dayHref : nightIcon;
  favicon.setAttribute('href',next);
}

function applyTheme(){
  root.dataset.theme = day ? 'day' : 'night';
  setSummitIcon(day);
  theme.setAttribute('aria-checked', String(day));
  theme.title = day ? 'Switch to Dark Mode' : 'Switch to Light Mode';
  $('meta[name="theme-color"]').content = day ? '#fbfaf6' : '#061123';
  try { localStorage.setItem('dn-theme', root.dataset.theme); } catch {}
  paint(performance.now());
}
theme.addEventListener('click', async () => {
  if(switching) return;
  day = !day;
  if (!document.startViewTransition || reduce.matches) return applyTheme();
  const box = theme.getBoundingClientRect();
  const x = box.left + box.width/2, y = box.top + box.height/2;
  const r = Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  switching=true;
  const transition = document.startViewTransition(applyTheme);
  try{
    await transition.ready;
    root.animate({clipPath:[0,r].map(v=>'circle('+v+'px at '+x+'px '+y+'px)')},
      {duration:830,easing:'cubic-bezier(.6,0,.18,1)',pseudoElement:'::view-transition-new(root)'});
    await transition.finished;
  }catch{applyTheme()}finally{switching=false}
});
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  header.classList.toggle('open',open);
}
matchMedia('(max-width:1100px)').addEventListener('change',()=>toggleMenu(false));
menu.onclick = () => toggleMenu(!header.classList.contains('open'));
document.addEventListener('click', e => {if(!header.contains(e.target)||e.target.closest('a'))toggleMenu(false)});
document.addEventListener('keydown', e => {
  if(e.key==='Escape' && header.classList.contains('open')) {toggleMenu(false);menu.focus()}
});
header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget))toggleMenu(false)});
const clock = new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York',hour12:true});
function tick(){$('.location time').textContent = clock.format(new Date())}
tick();setInterval(tick,10000);

// Build controls from the same skill lists that remain readable without JS.
const groups = all('.skillsets article');
const categories = $('.categories');
function selectGroup(index){
  groups.forEach((group,i)=>{
    group.hidden = i!==index;
    categories.children[i].setAttribute('aria-pressed',String(i===index));
  });
}
groups.forEach((group,i)=>{
  const button = document.createElement('button');
  button.type='button';
  button.textContent = group.querySelector('h3').textContent;
  group.id='skills-'+i;
  button.setAttribute('aria-controls',group.id);
  button.onclick=()=>selectGroup(i);
  categories.append(button);
});
selectGroup(0);

// The complete lists are present in the HTML even with scripts disabled.
const filters = all('.filters button');
const credentials = all('.credential');
filters.forEach(button => {
  button.onclick = () => {
    filters.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    credentials.forEach(card=>{
      card.hidden=button.dataset.filter!=='all' && card.dataset.subject!==button.dataset.filter;
    });
    requestUpdate();
  };
});
$('.filters').hidden=false;

const people=all('.people button'), quotes=all('.quotes figure');
function readQuote(index) {
  people.forEach((button,i)=>{
    button.setAttribute('aria-pressed',String(i===index));
    quotes[i].hidden = index!==i;
  });
}
people.forEach((button,i)=>{
  button.onclick=()=>readQuote(i);
  button.addEventListener('keydown',event=>{
    const deltas={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1};
    if(!(event.key in deltas)) return;
    event.preventDefault();
    const next=(i+deltas[event.key]+people.length)%people.length;
    people[next].focus();
    readQuote(next);
  });
});
$('.people').hidden=false;
readQuote(0);

all('.honors strong').forEach(el=>el.insertAdjacentHTML('afterbegin','<svg class="icon" aria-hidden="true"><use href="#award"/></svg>'));

// A stack of contour lines echoes the alpine silhouette while the timeline scrolls.
const ridge=$('.ridge');
for(let i=0;i<32;i++){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  let d='M0 207';
  for(let x=0;x<=460;x+=2){
    const peak=(mid,w,h)=>Math.max(0,h-Math.abs(mid-x)*h/w);
    let y=Math.max(peak(142+i,116,120),peak(240-i*.8,152,175),peak(320+i*1.4,118,108),peak(65,55,74));
    y+=(Math.sin(x*.139+i*.12)*5+Math.sin(x*.037+i*.2)*7+Math.cos(x*.42)*1.5);
    d+='L'+x+' '+(207-y*(1-i/37)+i*.6).toFixed(2);
  }
  path.setAttribute('d',d);path.setAttribute('stroke-width','.8');
  path.setAttribute('opacity',String(.92-i*.023));ridge.append(path);
}

if(!reduce.matches && 'IntersectionObserver' in window){
  const observer = new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.remove('waiting');observer.unobserve(entry.target)}
  }),{rootMargin:'0px 0px 20px 0px'});
  all('.reveal').forEach(el=>{if(el.getBoundingClientRect().top>innerHeight){el.classList.add('waiting');observer.observe(el)}});
}
// The vertical connector and the summit track use the same four scroll stops.
const aboutPhoto=$('.portrait');
const clamp=n=>Math.max(0,Math.min(1,n));
function makeTrack(id,graphic,stops){
 const jobs=all(id+' .timeline .job'),waypoints=all(graphic+' circle');
 const routeLine=$(graphic+' .route-line'),art=all(graphic+' .course-art');
 return function updateTrack(){
  if(!jobs.length)return;
  const tops=jobs.map(job=>job.getBoundingClientRect().top+11);
  const focus=innerHeight*.54;

  let filled=0;
  jobs.forEach((job,i)=>{
    const reached=reduce.matches||tops[i]<=focus;
    const part=reduce.matches?1:clamp((focus-tops[i])/Math.max(1,(tops[i+1]??tops[i]+1)-tops[i]));
    job.style.setProperty('--linked',String(part));
    job.classList.toggle('reached',reached);
    job.classList.toggle('here',!reduce.matches && reached && (tops[i+1]??Infinity)>focus);
    waypoints[i].classList.toggle('reached',reached);
    art[i]?.classList.toggle("reached",reached);
    if(reached)filled=stops[i]+((stops[i+1]??1)-stops[i])*part;
  });
  routeLine.style.strokeDashoffset=String(1-filled);
 };
}
const career=makeTrack('#experience','.route',[0,.245,.49,1]);
const education=makeTrack('#education','.study',[0,.747,.874,1]);
function journey(){
  career();
  education();
  const area=aboutPhoto.getBoundingClientRect();
  if(area.bottom>0 && area.top<innerHeight){
    const travel=clamp((innerHeight-area.top)/(innerHeight+area.height));
    aboutPhoto.style.setProperty('--pitch', (reduce.matches?0:(.5-travel)*12)+'deg');
  }
}

// Build a color-pencil rendering from the supplied photo, entirely in-browser.
// Two passes of hatching give the sketch a subtly changing hand-drawn texture.
function setupPortrait(button){
  const img=button.querySelector('img'), panel=button.querySelector('canvas');
  const label=button.querySelector('.portrait-label');
  const w=panel.width,h=panel.height, pen=panel.getContext('2d');
  const layer=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  let sketch=true, inView=false, running=0, ready=false, last=0;
  let burst=-1, cx=w*.5,cy=h*.48, targetX=cx,targetY=cy, radius=0, hover=false;
  const original=layer(), strokes=layer(), grain=layer(), flecks=[];
  const color=original.getContext('2d',{willReadFrequently:true});
  function prepare(){
    const scale=w/img.naturalWidth;
    color.drawImage(img,0,0,w,img.naturalHeight*scale);
    const pixels=color.getImageData(0,0,w,h), d=pixels.data;
    const [r,g,b]=d;
    for(let y=0;y<h;y++){
      // Only erase background connected to the outer edges of each scanline.
      for(let dir of [1,-1]){
        for(let x=dir===1?0:w-1; x>=0&&x<w;x+=dir){
          const k=4*(x+w*y);
          if(Math.abs(d[k]-r)+Math.abs(d[k+1]-g)+Math.abs(d[k+2]-b)>(y<430?83:39))break;
          d[k+3]=0;
        }
      }
      for(let x=0;x<w;x++){
        const k=4*(x+w*y);
        const fade=clamp((h*.945-y-Math.abs(x-w/2)*.24)/(h*.135));
        d[k+3]*=fade;
      }
    }
    color.putImageData(pixels,0,0);
    const random=Math.random;
    for(const [canvas,count,depth] of [[strokes,54000,1],[grain,15000,.52]]){
      const p=canvas.getContext('2d');
      p.lineCap='round';
      if(depth===1){p.globalAlpha=.62;p.drawImage(original,0,0)}
      for(let i=0;i<count;i++){
        const x=Math.floor(random()*w), y=Math.floor(random()*h), k=4*(x+w*y);
        if(!d[k+3])continue;
        const detail=(y>164&&y<515&&x>265&&x<570);
        const len=(detail?3+random()*8:10+random()*36)*depth;
        const angle=(i%5===0?.72:2.14)+.36*Math.sin(x/97+y/59)+(random()-.5)*.52;
        const dx=Math.cos(angle)*len*.5,dy=Math.sin(angle)*len*.5;
        const tone=(random()-.48)*(detail?26:78);
        const ink='rgb('+(d[k]+tone)+','+(d[k+1]+tone)+','+(d[k+2]+tone)+')';
        p.globalAlpha=d[k+3]/255*(.45+.5*random())*(detail ? .58 : 1);
        p.strokeStyle=ink;p.lineWidth=(.7+random()*2.4)*depth;
        p.beginPath();p.moveTo(x-dx,y-dy);p.lineTo(x+dx,y+dy);p.stroke();
        if(depth===1 && i%7===0)flecks.push({x,y,dx,dy,ink,phase:random()*Math.PI*2,force:20+random()*105});
      }
    }
    button.classList.add('drawn');
    ready=true;draw(performance.now());
  }
  function draw(time){
    if(!ready)return;
    pen.clearRect(0,0,w,h);
    const t=reduce.matches||burst<0?1:clamp((time-burst)/920);
    const phase=t*t*(3-2*t);
    const amount=sketch?phase:1-phase;
    pen.globalAlpha=1-amount;pen.drawImage(original,0,0);
    pen.globalAlpha=amount;pen.drawImage(strokes,0,0);
    if(amount>0){
      pen.globalAlpha=amount*.55;
      const tick=reduce.matches?0:Math.floor(time/155);
      pen.drawImage(grain,1.6*Math.cos(tick*4),1.9*Math.sin(tick*5));
    }
    pen.globalAlpha=1;
    cx+=(targetX-cx)*.25;cy+=(targetY-cy)*.25;
    radius+=((hover&&sketch&&!reduce.matches?120:0)-radius)*.2;
    if(radius>1){
      pen.save();pen.beginPath();pen.arc(cx,cy,radius,0,Math.PI*2);pen.clip();
      pen.drawImage(original,0,0);pen.restore();
    }
    const kick=Math.sin(Math.PI*phase);
    if(kick>.001||radius>1){
      pen.lineWidth=2.2;pen.lineCap='round';
      for(const f of flecks){
        const dist=Math.hypot(f.x-cx,f.y-cy);
        const wave=radius>1?clamp(1-Math.abs(dist-radius)/55):0;
        if(!wave&&kick<.001)continue;
        const theta=f.phase+phase*2.7+time*.001;
        const push=f.force*(kick+wave*.2);
        const x=f.x+Math.cos(theta)*push, y=f.y+Math.sin(theta)*push;
        pen.globalAlpha=Math.min(.87,kick+wave*.8);
        pen.strokeStyle=f.ink;
        pen.beginPath();pen.moveTo(x-f.dx,y-f.dy);pen.lineTo(x+f.dx,y+f.dy);pen.stroke();
      }
      pen.globalAlpha=1;
    }
  }
  function loop(now){
    running=0;
    if(!inView||!ready||document.hidden)return;
    const active=now-burst<975||hover||radius>1;
    if(now-last>=(active?24:150)){draw(now);last=now}
    if(!reduce.matches&&(sketch||active))running=requestAnimationFrame(loop);
  }
  function wake(){if(!running&&inView&&ready)running=requestAnimationFrame(loop)}
  function loadPortrait(){
    if(ready||!img.naturalWidth||button.disabled)return;
    try{prepare();wake()}catch{button.disabled=true}
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(es=>{
      inView=es[0].isIntersecting;
      if(inView){loadPortrait();wake()}
    },{rootMargin:'200px'}).observe(button);
  }else inView=true;
  img.addEventListener('load',()=>{if(inView)loadPortrait()});
  if(img.complete&&inView)loadPortrait();
  button.addEventListener('pointermove',ev=>{
    if(ev.pointerType==='touch'||reduce.matches)return;
    const box=panel.getBoundingClientRect();
    targetX=w*(ev.clientX-box.left)/box.width;targetY=h*(ev.clientY-box.top)/box.height;
    hover=targetY<h*.92;
    button.style.setProperty('--yaw',((targetX/w-.5)*13)+'deg');wake();
  });
  button.addEventListener('pointerleave',()=>{hover=false;button.style.setProperty('--yaw','0deg');wake()});
  button.addEventListener('click',()=>{
    if(!ready||(!reduce.matches&&burst>0&&performance.now()-burst<920))return;
    sketch=!sketch;burst=performance.now();hover=false;
    label.textContent=sketch?'Show Photo':'Show Sketch';
    button.setAttribute('aria-label',sketch?'Show original photograph of Deepanshu Narang':'Show pencil sketch of Deepanshu Narang');
    draw(burst);wake();
  });
  document.addEventListener('visibilitychange',wake);
  reduce.addEventListener('change',()=>{hover=false;radius=0;draw(performance.now());wake()});
}
if(aboutPhoto && 'HTMLCanvasElement' in window)setupPortrait(aboutPhoto);

const sections = all('main section'), links=all('nav a');
let queued=false,visible=true,frame=0,previous=0;
function updateScroll(){
  queued=false;
  journey();
  const y=Math.max(0,scrollY);
  header.classList.toggle('scrolled',y>45);
  progress.style.transform='scaleX('+(y/Math.max(1,root.scrollHeight-innerHeight))+')';
  const active = sections.filter(el=>el.getBoundingClientRect().top<=innerHeight*.35).pop();
  const current = y+innerHeight>=root.scrollHeight-3 ? 'contact' : active?.id;
  links.forEach(a=>{
    if(a.hash==='#'+current)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  visible = y<home.offsetHeight && !document.hidden;
  scene.style.transform = reduce.matches ? '' : 'translate3d(0,'+Math.min(y,home.offsetHeight)*.24+'px,0)';
  if(visible && !reduce.matches && !frame)frame=requestAnimationFrame(animate);
}
function requestUpdate(){if(!queued){queued=true;requestAnimationFrame(updateScroll)}}
addEventListener('scroll',requestUpdate,{passive:true});
document.addEventListener('visibilitychange',requestUpdate);
reduce.addEventListener('change',()=>{requestUpdate();paint(performance.now())});
if('ResizeObserver' in window)new ResizeObserver(requestUpdate).observe(document.body);

// Translate the artwork's 960 × 540 coordinates through the current cover crop.
const backdrop=$('.scene .night');
let landscape;
function measureScene(){
  const height=backdrop.offsetHeight, scale=Math.max(w/960,height/540);
  const [px,py]=getComputedStyle(backdrop).objectPosition.split(' ').map(v=>parseFloat(v)/100);
  const title=$(".hero h1");
  landscape={titleY:title.offsetTop+title.offsetHeight*.74,scale,x:(w-960*scale)*px,y:backdrop.offsetTop+(height-540*scale)*py,compact:height<h-5};
}
// Paint the figure on a fine-grained layer so its lighting follows the cabin.
const actor=document.createElement('canvas');
actor.width=256;actor.height=268;
const brush=actor.getContext('2d');
const fibers=Array.from({length:760},()=>[Math.random()*54-30,-Math.random()*54,Math.random()*1.5,Math.random()]);
function porch(t){
  const c=brush, {x,y,scale}=landscape;
  c.save();
  c.setTransform(4,0,0,4,136,244);
  c.clearRect(-34,-61,64,67);
  c.lineJoin=c.lineCap='round';
  const ink=day?'#3a2b24':'#131521', light=day?'#ffdb8b':'#e79a48', wood=day?'#8a4723':'#60321f',skin=day?'#c17b46':'#89452c';
  function wash(x1,y1,x2,y2,...tones){
    const g=c.createLinearGradient(x1,y1,x2,y2);
    tones.forEach((tone,i)=>g.addColorStop(i/(tones.length-1),tone));
    return g;
  }
  const cloth=day?wash(0,-33,14,-28,'#5f6155','#393c32','#6b5535','#c98b40'):wash(-1,-33,14,-28,'#344355','#181d29','#191722','#804324');
  const denim=wash(-13,-21,2,-12,day?'#616363':'#384259','#25212a',ink);
  const hair=wash(-5,-13,7,-7,day?'#6f4930':'#201c23','#20191a',day?'#402518':'#1c1416','#985828');
  function path(d,fill,stroke,width=1){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
  }
  function line(d,color,width){path(d,null,color,width)}
  function oval(x,y,a,b,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()}
  const phase=t%8, sip=reduce.matches?0:.5-.5*Math.cos(Math.PI*Math.min(clamp((phase-3.2)/1.1),clamp((6.4-phase)/1.1)));
  const typing=reduce.matches?0:Math.sin(23*t)*.55;
  oval(-3,-.7,29,2.05,'#2f190d66');oval(-7,-.5,20,1.15,'#100e18ad');
  // Slatted chair and two legs resting on the deck.
  line('M-6 -1L-2 -18L16 -18L20 -1M11 -17L20 -38',ink,3.6);
  line('M-6 -1L-2 -18H16L20 -1M11 -17L20 -38',wood,2.6);
  line('M11 -17L20 -38M-2 -18H15',light,.7);
  path('M6 -23L-16 -22Q-19 -21 -19 -17L-21 -5L-15 -4L-12 -15L6 -13Z','#101625');
  path('M-21 -6L-27 -3Q-29 -1 -26 -1H-15L-16 -6Z',ink);
  path('M9 -24L-10 -23Q-14 -22 -14 -18L-12 -4L-6 -4L-7 -14Q17 -12 12 -22Z',denim,ink,.55);
  line('M-12 -7L-13 -19L-9 -21H3',day?'#aaa388':'#58637b',.52);
  path('M-12 -6L-18 -3Q-21 0 -17 0H-5L-6 -5Z',ink);
  line('M-18 -.6H-6','#cca788',1);
  line('M3 -34L-3 -25L-13 '+(-24+typing),ink,4);
  oval(-14,-24+typing,2.8,1.2,skin);
  // Hoodie with a warm rim from the cabin.
  path('M-2 -21L-1 -32Q0 -41 6 -41Q16 -40 14 -29L12 -18Q6 -17 -2 -21Z',cloth,ink,.45);
  path('M4 -39Q18 -45 15 -34L11 -32L5 -36Z',cloth);
  line('M9 -40Q18 -41 15 -34L13 -25',light,.57);
  c.save();c.translate(2,-38);c.rotate(.12-.25*sip);
  path('M-5 -10L3 -10L4 -1L2 2L-2 1L-2 -2L-5 -2L-6 -5L-7 -5Z',skin);
  path('M-6 -9Q-10 -14 -4 -14Q6 -18 7 -10Q7 -6 4 -3L1 -6L0 -5L-2 -10Z',hair);
  line('M-4 -14Q5 -17 7 -10L5 -5',light,.72);
  path('M-6 -4L-3 -4L0 -6L-2 -2L-5 -1Z','#31202a');
  line('M-6 -8L-1 -8','#1a1520',1.2);
  line('M-6 -8L-5 -8','#a6eeff',.8);
  c.restore();
  // Laptop with a lit display, keyboard and reflected light.
  const glow=c.createRadialGradient(-13,-33,0,-13,-33,18);
  glow.addColorStop(0,day?'#fff8d022':'#9cc7f656');glow.addColorStop(1,'#55aaff00');
  oval(-13,-33,18,18,glow);
  path('M-28 -35L-17 -34L-13 -23L-24 -23Z',wash(-26,-34,-16,-22,'#87847a','#373945','#1c2029'),ink,.5);
  line('M-17 -34L-13 -23H-2',day?'#e3e6d4':'#bddeee',.8);
  line('M-24 -22H-2','#101528',1.6);
  oval(-21,-29,1.1,1.25,'#fff6cd');
  // Wrist follows the cup on a smooth arc. The elbow bends toward the torso.
  const mx=-9+2*sip-4*Math.sin(sip*Math.PI),my=-27-14*sip+typing*(1-sip);
  const arm='M7 -34L'+(6-3*sip)+' '+(-24-6*sip)+'L'+(mx+3)+' '+(my+1);
  line(arm,ink,6);line(arm,cloth,4.9);
  line('M12 -17L16 -26H3',wood,2);line('M16 -27H3',light,.7);
  c.save();c.translate(mx,my);c.rotate(.52*sip);
  oval(3,0,2.2,2.2,skin);
  line('M2 -1Q6 -2 3 2','#ffe5ad',.9);
  path('M-3 -2H2.4L2 3H-2Z','#ffe6b6','#6c4836',.4);
  oval(-.3,-2,2.4,.6,'#593423');
  c.restore();
  if(sip<.8)for(let j=0;j<2;j++){
    const u=(t*.64+j*.5)%1;
    c.globalAlpha=(1-u)*.8;
    line('M'+mx+' '+(my-3-u*6)+'q'+(2*Math.sin(t*4+j))+' -2 0 -4','#fff9e8',.8);
  }
  c.globalAlpha=1;
  c.globalCompositeOperation='source-atop';
  for(const [u,v,length,tone] of fibers){
    c.fillStyle=tone>.5?'#ffe4a01e':'#0b0b1d30';
    c.fillRect(u,v,length,.36);
  }
  c.fillStyle=wash(-19,-42,14,-26,...(day?['#ffe69845','#efac5320','#90511305','#ffbc5040']:['#12224762','#0e1c342c','#170f1e26','#ff832933']));
  c.fillRect(-32,-58,60,60);
  c.restore();
  ctx.save();
  ctx.translate(x+scale*(day?737:744),y+scale*(day?383:375));
  ctx.scale(scale,scale);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(actor,-34,-61,64,67);
  ctx.restore();
}
function sky(t){
  const c=ctx,{compact,scale,x,y}=landscape;
  c.save();
  if(day){
    const span=compact?w*.43:w*.56,base=compact?landscape.titleY:Math.max(119,y+scale*123);
    const left=compact?w*.57:w*.44;
    const group=(t*(compact?17:24)+100)%(span+110)-80;
    for(let i=0;i<7;i++){
      const k=i%2?1:-1,n=Math.ceil(i/2);
      const bx=left+group-(n*23+(k>0?9:0))*(compact?.66:1)+80;
      const by=base+k*n*(compact?5:10)+Math.sin(t*1.3+i)*4;
      const flap=Math.sin(t*5.5+i*.8);
      c.save();c.translate(bx,by);c.scale(compact?.56:.76+.12*(i%3),compact?.5:.86);
      c.globalAlpha=.84*clamp((bx-left)/(compact?30:55))*clamp((w-bx)/38);
      c.fillStyle='#253747';c.beginPath();c.moveTo(-11,-6*flap);
      c.quadraticCurveTo(-5,-6*flap-2,0,0);c.quadraticCurveTo(4,-7*flap-2,10,-6*flap);
      c.quadraticCurveTo(5,-4*flap,1,2);c.lineTo(-1,2);c.quadraticCurveTo(-6,-4*flap,-11,-6*flap);c.fill();c.restore();
    }
  }else{
    const u=(t%7.5)/1.55;
    if(u<1){
      const dist=Math.min(w*(compact?.37:.45),460),sx=w*.94-u*dist,sy=(compact?landscape.titleY-30:h*.066)+u*dist*.32;
      c.translate(sx,sy);c.rotate(-.31);c.globalAlpha=Math.sin(u*Math.PI);
      const tail=dist*.44,g=c.createLinearGradient(0,0,tail,0);
      g.addColorStop(0,'#ffffef');g.addColorStop(.35,'#bedcff99');g.addColorStop(1,'#abcfff00');
      c.fillStyle=g;c.shadowBlur=8;c.shadowColor='#aaccff';c.beginPath();c.moveTo(0,-1.4);c.lineTo(tail,0);c.lineTo(0,1.4);c.fill();
      c.fillStyle='white';c.beginPath();c.arc(0,0,2,0,7);c.fill();
    }
  }
  c.restore();
}

const particles=Array.from({length:150},(_,i)=>({
 x:Math.random(),y:Math.random(),phase:Math.random()*6.28,
 size:.45+Math.random()*1.42,rate:.4+Math.random()*.86,firefly:i<76
}));
let w,h;
function resize(){
  const ratio=Math.min(devicePixelRatio||1,2);
  w=scene.clientWidth;h=scene.clientHeight;
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  measureScene();requestUpdate();paint(performance.now());
}
const startTime=performance.now();
function paint(ms){
  ctx.clearRect(0,0,w,h);
  const t=reduce.matches?0:(ms-startTime)/1000;
  porch(t);
  sky(t);
  if(day)return;
  ctx.save();
  for(const p of particles){
    const a=p.phase+t*p.rate;
    const x=p.firefly?w*((landscape.compact?.05:.45)+(landscape.compact?.94:.55)*p.x)+16*Math.sin(a):w*p.x;
    const y=p.firefly?h*((landscape.compact?.76:.68)+(landscape.compact?.2:.29)*p.y)+16*Math.cos(a*.8):h*p.y*.35;
    ctx.globalAlpha=(.5+.48*Math.sin(a*1.65))*(p.firefly?1:.71);
    if(p.firefly){
      ctx.fillStyle='#ffbc47';ctx.globalAlpha*=.16;
      ctx.beginPath();ctx.arc(x,y,p.size*3.3,0,7);ctx.fill();
      ctx.globalAlpha/=.16;
    }
    ctx.fillStyle=p.firefly?'#ffe88b':'#fff6db';
    ctx.shadowBlur=p.firefly?9:3;ctx.shadowColor=ctx.fillStyle;
    ctx.beginPath();ctx.arc(x,y,p.size*(p.firefly?1:.64),0,7);ctx.fill();
    ctx.shadowBlur=0;
  }
  ctx.restore();
}
function animate(ms){
  frame=0;
  if(!visible||reduce.matches)return;
  if(ms-previous>=40){paint(ms);previous=ms}
  frame=requestAnimationFrame(animate);
}
addEventListener('resize',resize);
if('ResizeObserver' in window){
  const layoutObserver=new ResizeObserver(()=>{
    if(scene.clientWidth!==w||scene.clientHeight!==h)resize();
    else {measureScene();requestUpdate()}
  });
  layoutObserver.observe(scene);
  layoutObserver.observe(backdrop);
}
document.fonts.ready.then(resize);
resize();applyTheme();updateScroll();
