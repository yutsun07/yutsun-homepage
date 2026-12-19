(()=>{
const root=document.documentElement,quiet=matchMedia('(prefers-reduced-motion: reduce)')
const motion=$('#motion'),hello=$('#hello')
let enabled=true,first=true,reading=false
function setMotion(value){
 enabled=value
 root.classList.toggle('still',!value)
 motion.textContent=value?'动效 开':'动效 关'
 motion.setAttribute('aria-pressed',String(value))
 motion.title=value?'关闭动效':'开启动效'
 if(!value)document.querySelectorAll('.spark,.swimmer').forEach(e=>e.remove())
 draw()
}
function restore(){
 let pref
 try{pref=localStorage.getItem('yuzhile.motion')}catch{}
 setMotion(pref===null||pref===undefined?!quiet.matches:pref==='on')
}
motion.onclick=()=>{setMotion(!enabled);try{localStorage.setItem('yuzhile.motion',enabled?'on':'off')}catch{}}
quiet.onchange=restore
let last=0
function glimmer(x,y,burst){
 const n=document.createElement('span')
 n.className='spark';n.ariaHidden='true'
 n.textContent=Math.random()>.55?'✦':'✧'
 const angle=Math.random()*Math.PI*2
 Object.assign(n.style,{left:x+'px',top:y+'px',color:['#edaccb','#78bfa8','#90b2e1','#e4c86e'][Math.floor(Math.random()*4)],fontSize:(9+Math.random()*7)+'px'})
 document.body.append(n)
 const dx=burst?Math.cos(angle)*32:Math.sin(angle)*9,dy=burst?Math.sin(angle)*32:18
 n.animate([{opacity:.9,transform:'translate(-50%,-50%)'},{opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.25) rotate(70deg)'}],{duration:burst?500:430,easing:'ease-out'}).onfinish=()=>n.remove()
}
document.addEventListener('pointermove',e=>{
 if(!enabled||e.pointerType!='mouse')return
 const vinyl=e.target.closest('.case')
 if(vinyl)vinyl.style.setProperty('--gleam',(e.clientX-vinyl.getBoundingClientRect().left)*.8+'deg')
 const item=e.target.closest('.books a')
 if(item){
  const r=item.getBoundingClientRect()
  item.style.setProperty('--rx',(r.top+r.height/2-e.clientY)/r.height*12+'deg')
  item.style.setProperty('--ry',(e.clientX-r.left-r.width/2)/r.width*14+'deg')
 }
 if(e.timeStamp-last>85&&!reading&&!e.target.closest('form,dialog,input,textarea')){
 last=e.timeStamp;glimmer(e.clientX,e.clientY,false)
 }
})
document.addEventListener('pointerdown',e=>{
 if(!enabled||e.button!==0||e.target.closest('form,input,textarea,dialog,.text'))return
 for(let i=0;i<5;i++)glimmer(e.clientX,e.clientY,true)
})
function swim(){
 if(!enabled||document.hidden||reading||$('dialog[open],form,.swimmer'))return
 const fish=document.createElement('div')
 fish.className='swimmer';fish.ariaHidden='true'
 fish.innerHTML='<svg viewBox="0 0 44 23"><path fill="#a7dcd5" stroke="#447968" d="M2 3L12 9Q24 -5 36 11Q24 26 12 13L2 20Z"/><circle cx="28" cy="10" r="1.6"/><circle cx="40" cy="4" r="2" fill="none" stroke="#478984"/></svg>'
 document.body.append(fish)
 fish.animate(Array.from({length:33},(_,i)=>({transform:'translate('+((innerWidth+130)*i/32)+'px,'+(Math.sin(i*.8)*10)+'px) rotate('+(Math.cos(i*.8)*5)+'deg)'})),10000).onfinish=()=>fish.remove()
}
setTimeout(swim,17000);setInterval(swim,82000)
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
for(const d of [hello])d.onclick=e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()}
function greet(){
 const messages=['今天读到喜欢的句子了吗？','借你一朵云，发一会儿呆吧。','小鱼刚刚游过去，你看见了吗？','今天也辛苦啦，歇一会儿吧。']
 $('#hello p').textContent=messages[Math.floor(Math.random()*messages.length)]
 bubble($('#hello p').textContent)
}
function updateProgress(){
 const el=reading&&$('main .text')
 let value=0
 if(el){const r=el.getBoundingClientRect();value=Math.min(1,Math.max(0,(innerHeight-r.top)/r.height))}
 $('#progress').style.transform='scaleX('+value+')'
}
addEventListener('scroll',updateProgress,{passive:true});addEventListener('resize',updateProgress)
document.addEventListener('pagepaint',e=>{
 const {x,section}=e.detail
 reading=!!x&&articles(x)
 if(reading||$('form'))$('.swimmer')?.remove()
 hello.close()
 main.classList.remove('opening','paper');void main.offsetWidth
 if(section==='随笔')main.classList.add('paper')
 if(section!=='管理'&&!document.body.classList.contains('switching'))main.classList.add('opening')
 const avatar=$('.profile img')
 avatar.tabIndex=0;avatar.role='button';avatar.title='点我打个招呼';avatar.setAttribute('aria-label','和我打个招呼')
 avatar.onclick=greet;avatar.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();greet()}}
 document.querySelectorAll('.photos img').forEach(im=>{im.onload=im.onerror=()=>im.classList.add('ready');if(im.complete)im.onload()})
 updateProgress()
})
const track=$('#track'),mixer=$('#mixer'),seek=$('#seek'),vol=$('#vol'),ctx=$('#bars').getContext('2d')
track.onclick=()=>{mixer.hidden=!mixer.hidden;track.setAttribute('aria-expanded',String(!mixer.hidden));track.title=mixer.hidden?'展开播放器':'收起播放器';$('#track i').textContent=mixer.hidden?'▾':'▴'}
vol.oninput=()=>music.volume=vol.value/100
seek.oninput=()=>{if(!music.readyState)music.preload='auto';music.currentTime=Number(seek.value);sync()}
function sync(){
 seek.value=music.currentTime;$('#elapsed').textContent='0:'+String(Math.floor(music.currentTime)).padStart(2,'0')+' / 0:48'
}
let bars,frame
function draw(){
 cancelAnimationFrame(frame)
 ctx.clearRect(0,0,95,23)
 const heights=enabled&&!music.paused&&bars?.[Math.floor(music.currentTime*20)]
 for(let i=0;i<16;i++){
 ctx.fillStyle=i%4==2?'#cc8ca8':'#54977d'
 for(let j=0;j<(heights?heights[i]+1:1+i%3);j++)ctx.fillRect(i*6,21-2*j,4,1.45)
 }
 if(enabled&&!music.paused)frame=requestAnimationFrame(draw)
}
music.addEventListener('playing',()=>{if(!bars)fetch('./static/bars.json').then(r=>r.json()).then(v=>bars=v);draw()})
music.addEventListener('pause',draw)
music.addEventListener('timeupdate',sync)
restore()
})()
