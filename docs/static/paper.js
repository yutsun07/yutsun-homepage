const calm=()=>document.documentElement.classList.contains('still')
let pathTimer
function changePath(value){
 const label=$('#path span')
 clearTimeout(pathTimer)
 if(!label.innerHTML||calm()||label.innerHTML===value){
  label.innerHTML=value;label.style.opacity=1;return
 }
 label.style.opacity=0
 $('#path').animate([{backgroundColor:'#fff'},{backgroundColor:'#e0f6e9',offset:.36},{backgroundColor:'#fff'}],440)
 pathTimer=setTimeout(()=>{label.innerHTML=value;label.style.opacity=1},142)
}

const dock=$('#dock')
for(const win of [$('#menuWin'),$('#soundWin')]){
 const shrink=win.querySelector('.min'),restore=dock.querySelector('[data-restore="'+win.id+'"]')
 const name=win=== $('#menuWin')?'MENU':'SOUND'
 function minimize(value){
  win.classList.toggle('minimized',value)
  shrink.setAttribute('aria-expanded',!value)
  shrink.setAttribute('aria-label',(value?'展开 ':'收起 ')+name)
  shrink.textContent=value?'＋':'−'
 }
 shrink.onclick=()=>{
  const before=win.offsetHeight
  minimize(!win.classList.contains('minimized'))
  if(!calm())win.animate([{height:before+'px',overflow:'hidden'},{height:win.offsetHeight+'px',overflow:'hidden'}],{duration:210,easing:'ease-out'})
 }
 win.querySelector('.hidewin').onclick=()=>{
  win.hidden=true;restore.hidden=dock.hidden=false
  restore.focus({preventScroll:true})
 }
 restore.onclick=()=>{
  restore.hidden=true;dock.hidden=!dock.querySelector('button:not([hidden])')
  win.hidden=false;minimize(false);shrink.focus({preventScroll:true})
  if(!calm())win.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],260)
 }
}

function games(items){
 return '<div class="cases">'+(items.length?items:[null]).map(x=>{
  const info=x?all.filter(y=>y.parent===x.id&&y.kind==='游戏感想').sort((a,b)=>b.day.localeCompare(a.day)||b.id-a.id):[]
  const latest=info[0],excerpt=cleanText(synopsis(latest))
  const cover=x?`<img src="${esc(x.cover)}" draggable="false" alt="">`:'<span class="sample"><i>✧</i>PRESS<br>PLAY<br><small>DEMO / 01</small></span>'
  const label=x?esc(x.title):'空碟盒 · 试一试'
  const rating=x?.meta.rating
  const review=latest?`<a class="reviewTitle" href="#${latest.id}">${esc(latest.title)} ↗</a><p>${esc(Array.from(excerpt).slice(0,98).join(''))}${Array.from(excerpt).length>98?'…':''}</p>`:!x?'添加游戏后，在这里拉出你的评价。':rating?'':'还没有公开的游戏感想。'
  return `<section class="case">
  <div class="caseStage"><button class="boxfront" aria-label="点击展开评价 · ${label}" aria-expanded="false" aria-controls="review-${x?.id||0}">${cover}</button>
  <button class="eject" aria-label="向右拖出光盘并展开评价 · ${label}" aria-expanded="false" aria-controls="review-${x?.id||0}"><span class="vinyl"></span></button>
  <div class="pullCue" aria-hidden="true">向右拉出光盘　⟶</div>
  <div class="liner" id="review-${x?.id||0}" inert><div><article>
   <div class="reviewHead">我的评价 ${rating?'<strong>★ '+esc(rating)+' / 10</strong>':''}<small>${esc(latest?.day)}</small></div>
   ${review}
  </article></div></div></div>
  <div class="caseFoot"><div class="caseName"><b>${x?'<a href="#'+x.id+'">'+label+'</a>':label}</b> ${x?.meta.state&&x.meta.state!=='搁置'?badge(x.meta.state):''}</div><small class="hint">← 向左收回</small>
   ${x?'<div class="discLinks">'+link(x.id,'游戏感想 · '+info.length+' 篇 ↗')+(admin?add('游戏感想','写感想',x.id):'')+'</div>':''}
  </div></section>`
 }).join('')+'</div>'
}

// Quantize a small copy of the visible cover. Keep monochrome artwork silver.
function tintDisc(img){
 if(!img.naturalWidth)return
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=40
 const ctx=canvas.getContext('2d'),w=img.naturalWidth,h=img.naturalHeight,s=Math.min(w,h)
 ctx.drawImage(img,(w-s)/2,(h-s)/2,s,s,0,0,40,40)
 const pixels=ctx.getImageData(0,0,40,40).data,bins=new Map()
 let colorCount=0
 for(let i=0;i<pixels.length;i+=4){
  if(pixels[i+3]<128)continue
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b),chroma=hi-lo
  if(chroma<17||hi<38||lo>233)continue
  colorCount++
  const hue=hi===r?(g-b)/chroma:hi===g?2+(b-r)/chroma:4+(r-g)/chroma
  const key=(Math.round(hue*4)+24)%24
  const bin=bins.get(key)||[0,0,0,0,0]
  bin[0]+=1+chroma/105;bin[1]++;bin[2]+=r;bin[3]+=g;bin[4]+=b
  bins.set(key,bin)
 }
 const best=[...bins.values()].sort((a,b)=>b[0]-a[0])[0]
 const rgb=best&&colorCount>65?best.slice(2).map(v=>Math.round(v/best[1])):[118,121,125]
 img.closest('.case').style.setProperty('--dye','rgb('+rgb.join(',')+')')
}
function setupDisc(btn){
 const row=btn.closest('.case'),liner=row.querySelector('.liner'),box=row.querySelector('.boxfront'),img=box.querySelector('img')
 if(img){if(img.complete)tintDisc(img);else img.addEventListener('load',()=>tintDisc(img),{once:true})}
 let active=null,skipClick=false
 const show=t=>row.style.setProperty('--pull',t)
 function settle(open){
  active=null
  row.classList.remove('pulling')
  row.classList.toggle('expanded',open)
  btn.setAttribute('aria-expanded',String(open));box.setAttribute('aria-expanded',String(open))
  row.querySelector('.hint').textContent=open?'←　向左收回光盘':'向右拉出光盘　→'
  liner.inert=!open
  show(open?1:0)
 }
 btn.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||active)return
  skipClick=false
  active={id:e.pointerId,x:e.clientX,start:+row.classList.contains('expanded'),distance:Math.max(44,btn.parentElement.clientWidth-btn.offsetWidth*1.55)}
  btn.setPointerCapture(e.pointerId)
 }
 btn.onpointermove=e=>{
  if(e.pointerId!==active?.id)return
  const dx=e.clientX-active.x
  if(!skipClick&&Math.abs(dx)<4)return
  skipClick=true
  row.classList.add('pulling')
  show(Math.min(1,Math.max(0,active.start+dx/active.distance)))
 }
 btn.onpointerup=e=>{
  if(e.pointerId!==active?.id)return
  const {start,x,distance}=active
  if(skipClick)settle(start?e.clientX-x>-.36*distance:e.clientX-x>.36*distance)
  else active=null
 }
 btn.onpointercancel=btn.onlostpointercapture=e=>{if(e.pointerId===active?.id)settle(!!active.start)}
 box.onclick=()=>settle(!row.classList.contains('expanded'))
 btn.onclick=e=>{
  if(skipClick&&e.detail){skipClick=false;return}
  settle(!row.classList.contains('expanded'))
 }
 btn.onkeydown=e=>{
  if(['ArrowRight','ArrowLeft','Escape'].includes(e.key)){e.preventDefault();settle(e.key==='ArrowRight')}
 }
}
document.addEventListener('pagepaint',()=>main.querySelectorAll('.case .eject').forEach(setupDisc))

let clipped=[]
try{const ids=JSON.parse(localStorage.getItem('yuzhile.clips'));if(Array.isArray(ids))clipped=ids}catch{}
// Preserve list context only for the trip from an excerpt to its article and back.
let readingFromList=null
function journal(){
 const saved=readingFromList
 const query=saved?.query||''
 return `<div class="diaryTools">
 <div class="diarySearch" role="search" aria-label="搜索随笔">
 <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="m12 12 5.5 5.5"/></svg>
 <input id="essayQuery" type="search" placeholder="搜索随笔标题或正文" aria-label="搜索随笔标题或正文" value="${esc(query)}" autocomplete="off">
 <button type="button" class="clearQuery" aria-label="清空搜索" ${query?'':'hidden'}>×</button>
 </div><span class="matchCount" role="status"></span>${add('随笔','写随笔')}</div>
 <div class="journal"></div>`
}
function cleanText(value){return value.replace(/\s+/gu,' ').trim()}
function highlight(text,needle){
 if(!needle)return esc(text)
 const i=text.toLowerCase().indexOf(needle)
 if(i<0)return esc(text)
 return esc(text.slice(0,i))+'<mark>'+esc(text.slice(i,i+needle.length))+'</mark>'+esc(text.slice(i+needle.length))
}
function excerpt(text,needle){
 const hit=needle?text.toLowerCase().indexOf(needle):-1
 const start=hit>24?Math.max(0,Math.min(hit-20,text.length-64)):0
 const short=Array.from(text.slice(start,start+130)).slice(0,64).join('')
 return (start?'…':'')+highlight(short,needle)+(start+short.length<text.length?'…':'')
}
function listEssays(openId){
 const query=$('#essayQuery').value,needle=cleanText(query).toLowerCase()
 const items=all.filter(x=>x.kind==='随笔'&&(!needle||x.title.toLowerCase().includes(needle)||cleanText(x.body+' '+synopsis(x)).toLowerCase().includes(needle)))
 $('.clearQuery').hidden=!query
 $('.matchCount').textContent=(needle?'找到 ':'共 ')+items.length+' 篇'
 const results=$('.journal')
 if(!items.length){
  results.innerHTML='<p class="emptyDiary">'+(needle?'没有找到相关随笔，换个关键词试试。':'还没有公开的随笔。')+'</p>'
  return
 }
 const order=id=>clipped.includes(id)?clipped.indexOf(id):Infinity
 results.innerHTML=items.map((x,i)=>({...x,index:i})).sort((a,b)=>order(a.id)-order(b.id)).map(x=>{
 const kept=clipped.includes(x.id),open=x.id===openId
 return `<article data-id="${x.id}" data-index="${x.index}" class="leaf ${kept?'clipped':''} ${open?'expanded':''}">
 <button class="unfold" aria-controls="essay${x.id}" aria-expanded="${open}"><small>${esc(x.day)}</small><b>${highlight(x.title,needle)}</b></button>
 <button class="clip" aria-label="置顶随笔 · ${esc(x.title)}" title="夹取或取消置顶" aria-pressed="${kept}"><svg viewBox="0 0 32 40" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M23 24V10a8 8 0 0 0-16 0v18a6 6 0 0 0 12 0V11a3 3 0 0 0-6 0v14"/></svg></button>
 <div class="foldout" id="essay${x.id}" ${open?'':'inert'}><div><section><p>${excerpt(cleanText(needle?x.body:synopsis(x)),needle)}</p>
 <a class="readEssay" href="#${x.id}">阅读全文 <span aria-hidden="true">↗</span></a></section></div></div></article>`
 }).join('')
}
document.addEventListener('pagepaint',({detail:{page,x}})=>{
 if(page!=='随笔'){
  if(x?.kind!=='随笔')readingFromList=null
  return
 }
 const input=$('#essayQuery')
 input.oninput=e=>{if(!e.isComposing)listEssays()}
 input.oncompositionend=()=>listEssays()
 $('.clearQuery').onclick=()=>{input.value='';listEssays();input.focus()}
 listEssays(readingFromList?.id)
 if(readingFromList){
  const a=$('.leaf.expanded .readEssay')
  if(a){a.focus({preventScroll:true});scrollTo(0,readingFromList.scroll)}
  readingFromList=null
 }
})
function togglePaper(btn,expanded){
 btn.setAttribute('aria-expanded',expanded)
 btn.parentElement.classList.toggle('expanded',expanded)
 btn.parentElement.querySelector('.liner,.foldout').inert=!expanded
}
function pinEntry(clip){
 const row=clip.closest('article'),list=row.parentElement,id=+row.dataset.id
 const before=new Map([...list.children].map(n=>[n,n.getBoundingClientRect().top]))
 const pin=row.classList.toggle('clipped')
 clip.setAttribute('aria-pressed',pin)
 clipped=clipped.filter(k=>k!==id)
 if(pin)clipped.unshift(id)
 try{localStorage.setItem('yuzhile.clips',JSON.stringify(clipped))}catch{}
 const next=pin?list.firstChild:[...list.children].find(n=>!n.classList.contains('clipped')&&+n.dataset.index>+row.dataset.index)
 list.insertBefore(row,next||null);clip.focus({preventScroll:true})
 row.style.zIndex=2
 for(const [item,y] of before){
  if(item!==row)item.style.zIndex=''
  const dy=y-item.getBoundingClientRect().top
  if(!calm()&&dy)item.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:390,easing:'cubic-bezier(.18,.68,.19,1)'})
 }
 if(row.getBoundingClientRect().top<0)row.scrollIntoView({block:'nearest',behavior:calm()?'instant':'smooth'})
}
main.addEventListener('click',e=>{
 const read=e.target.closest('.readEssay')
 if(read&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
  readingFromList={id:+read.closest('.leaf').dataset.id,query:$('#essayQuery').value,scroll:scrollY}
  return
 }
 const clip=e.target.closest('.clip'),btn=e.target.closest('.unfold')
 if(clip){pinEntry(clip);if(!calm())clip.animate([{rotate:'-15deg'},{rotate:'13deg'},{rotate:'0deg'}],280)}
 if(!btn)return
 const expanded=btn.getAttribute('aria-expanded')!=='true'
 if(expanded&&btn.matches('.unfold')){
  const previous=$('.leaf.expanded .unfold')
  if(previous)togglePaper(previous,false)
 }
 togglePaper(btn,expanded)
})

const sketches=[
 '<path fill="#c3e4fa" d="M6 30q-2-10 6-14L11 4l10 9 9-1 8-8-1 14q6 14-7 16H16Z"/><path d="M16 21v2m14-2v2m-11 4 4 2 4-2M3 23l8 2m25 1 7-2"/><path stroke="#ed93b5" stroke-width="3" d="M12 28h3m16 0h3"/>',
 '<path fill="#b4ddb5" d="M10 23Q15 2 34 4q-6 15-6 19M21 14Q10 14 12 4q9-1 9 10Z"/><path fill="#ffa8be" d="M22 25a9 9 0 1 1-18 0 9 9 0 0 1 18 0m17 3a8 8 0 1 1-16 0 8 8 0 0 1 16 0"/><path stroke="white" d="M9 23l3-2m16 5 2-2"/>',
 '<path fill="#fce29c" d="m20 3 5 11 12 2-9 8 2 11-10-6-11 6 2-12-9-8 13-1Z"/><path d="M16 18v3m8-3v3m-6 3q2 3 4 0"/><path stroke="#dd86af" d="M34 4v7m-3-3h7m0 17v8m-3-4h7"/>',
 '<path fill="#fbf1ff" d="M6 11h33v23H6Z"/><path fill="#edd8fe" d="m6 11 16 15 17-15Z"/><path fill="#ee9cb8" d="M22 21q-7-7-8-1-1 4 8 10 10-6 9-10-2-6-9 1Z"/>'
]
function planner(){
 const month=$('.month'),days=$('.days'),book=document.createElement('section')
 book.className='planner'
 month.before(book)
 book.append(month,days,$('.legend'))
 book.insertAdjacentHTML('afterbegin','<div class="spine" aria-hidden="true">'+('<div>'+'<i></i>'.repeat(3)+'</div>').repeat(2)+'</div>')
 const dates=days.querySelectorAll('a')
 const extras=(7-(days.children.length%7))%7
 days.insertAdjacentHTML('beforeend','<span></span>'.repeat(extras))
 const offset=Number(dates[0].ariaLabel.slice(5,7))%3
 dates.forEach((a,i)=>{
  const n=i+1
  a.firstChild.replaceWith(Object.assign(document.createElement('b'),{textContent:n}))
  const plaid=[4+offset,13-offset,23+offset].indexOf(n)
  const drawing=[8,16+offset,21,27+offset%2].indexOf(n)
  if(plaid>=0)a.classList.add('check','check'+plaid)
  if(drawing>=0&&!a.querySelector('span').textContent&&!a.querySelector('i,.diaryFlag'))
   a.insertAdjacentHTML('beforeend',`<svg aria-hidden="true" viewBox="0 0 45 39" stroke="#5b7291" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none">${sketches[drawing]}</svg>`)
 })
 month.insertAdjacentHTML('beforeend','<img data-move="ribbon" alt="" src="./static/ribbon.svg">')
}
function decoratePage(page,section){
 const warehouse=section==='仓库'&&['仓库','书架',note].includes(page)
 main.classList.toggle('warehouse',warehouse)
 if(warehouse){
  const art=$('.actions .active')?.textContent
  const drawing=art==='模组市集'?'dice-print':art==='游戏碟'?'mixtape':'book-print'
  const controls=main.querySelector('.actions'),wrap=document.createElement('div')
  wrap.className='shelfTabs';controls.before(wrap)
  main.querySelectorAll(':scope > .actions').forEach(n=>wrap.append(n))
  wrap.insertAdjacentHTML('beforeend','<img src="./static/'+drawing+'.svg" class="ink" alt=""><span class="typecat" aria-hidden="true">=^..^=　✳</span>')
  const box=main.querySelector('.books,.cases,.blank')
  if(box)box.classList.add('archive')
 }
 if($('.month'))planner()
 document.querySelectorAll('.holder,.cols .panel').forEach((el,i)=>{
  if(!el.querySelector('.washi'))el.insertAdjacentHTML('beforeend','<span class="washi tape" data-move="strip'+i+'"></span>')
 })
 restoreScraps()
}
// Positions are relative to each item's original anchor and live only in this tab.
const placements=new Map()
let hold=null,flight=null,landing=-1
function shiftSticker(el,x,y){
 el.style.translate=x+'px '+y+'px'
 placements.set(el.dataset.move,[x,y])
}
function restoreScraps(){
 if(hold)releaseSticker(true)
 flight?.cancel();flight=null
 document.querySelectorAll('[data-move]').forEach(el=>{
  const pt=placements.get(el.dataset.move)
  if(pt){
   shiftSticker(el,...pt)
   constrainSticker(el)
  }
  el.draggable=false
 })
}
function constrainSticker(el){
 const coords=placements.get(el.dataset.move)
 if(!coords||hold||!el.getClientRects().length)return
 const rect=el.getBoundingClientRect(),width=document.documentElement.clientWidth
 const dx=rect.left<0?-rect.left:Math.min(0,width-rect.right)
 const dy=Math.max(0,-(rect.top+scrollY))
 if(dx||dy)shiftSticker(el,coords[0]+dx,coords[1]+dy)
}
window.addEventListener('resize',()=>document.querySelectorAll('[data-move]').forEach(constrainSticker))
function releaseSticker(cancel=false){
 if(!hold)return
 const {el,base}=hold
 if(cancel)shiftSticker(el,...base)
 if(hold.drag&&!cancel){
  document.querySelector('.lastPlaced')?.classList.remove('lastPlaced')
  el.classList.add('lastPlaced')
 }
 el.classList.remove('moving','picked')
 document.body.classList.remove('carrying')
 hold=null
}
function moveSticker(e){
 const {el,x,y,base,rect}=hold
 const dx=e.pageX-x,dy=e.pageY-y
 if(!hold.drag&&Math.hypot(dx,dy)<4)return
 hold.drag=true
 el.classList.add('moving')
 shiftSticker(el,base[0]+Math.max(-rect.left,Math.min(dx,document.documentElement.clientWidth-rect.right)),base[1]+Math.max(-rect.top,Math.min(dy,hold.bottom-rect.bottom)))
}
let stopClick=false
document.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return
 stopClick=false
 if(hold?.lifted){
  hold.pointer=e.pointerId;hold.el.setPointerCapture(e.pointerId)
  moveSticker(e);e.preventDefault();return
 }
 const el=e.target.closest('[data-move]')
 if(!el||hold)return
 if(el.matches('.butterfly')&&flight?.playState==='running'){
  const xy=getComputedStyle(el).translate.split(' ').map(parseFloat)
  flight.cancel()
  shiftSticker(el,xy[0]||0,xy[1]||0)
 }
 const rect=el.getBoundingClientRect()
 hold={el,holdTargetImage:e.target.matches('.profile img'),base:placements.get(el.dataset.move)||[0,0],pointer:e.pointerId,x:e.pageX,y:e.pageY,rect:{left:rect.left,right:rect.right,top:rect.top+scrollY,bottom:rect.bottom+scrollY},bottom:document.documentElement.scrollHeight}
 el.setPointerCapture(e.pointerId)
},true)
document.addEventListener('dragstart',e=>{if(e.target.closest('[data-move]'))e.preventDefault()})
document.addEventListener('pointermove',e=>{
 if(hold&&(hold.pointer===e.pointerId||hold.lifted&&e.isPrimary))moveSticker(e)
})
document.addEventListener('pointerup',e=>{
 if(!hold||hold.pointer!==e.pointerId)return
 const {el,lifted,drag,holdTargetImage}=hold
 if(drag||lifted){
  moveSticker(e);stopClick=true;releaseSticker()
 }else if(el.matches('.profile,#heart,.butterfly')){
  releaseSticker()
  if(el.matches('.profile')&&holdTargetImage){
   stopClick=true;el.querySelector('img').click()
  }
 }else{
  hold.lifted=true;hold.pointer=null
  stopClick=true
  el.classList.add('picked');document.body.classList.add('carrying')
 }
},true)
document.addEventListener('pointercancel',()=>releaseSticker(true))
document.addEventListener('keydown',e=>{if(e.key==='Escape')releaseSticker(true)})
window.addEventListener('blur',()=>releaseSticker(true))
document.addEventListener('click',e=>{
 if(stopClick&&e.detail){stopClick=false;e.preventDefault();e.stopImmediatePropagation()}
},true)
function flutter(el){
 const banner=el.parentElement,r=banner.getBoundingClientRect(),box=el.getBoundingClientRect()
 const [x,y]=placements.get('butterfly')||[0,0]
 const spots=[[.65,.46],[.82,.27],[.89,.52],[.68,.68],[.58,.28]]
 const [u,v]=spots[landing=(landing+1)%spots.length]
 const dx=r.left+r.width*u-box.left-box.width/2,dy=r.top+r.height*v-box.top-box.height/2
 shiftSticker(el,x+dx,y+dy)
 if(calm())return
 const frames=Array.from({length:25},(_,i)=>{
  const t=i/24
  return {translate:(x+dx*t)+'px '+(y+dy*t-r.height*.26*Math.sin(t*Math.PI))+'px',scale:(.68+.32*Math.cos(i*Math.PI/2))+' 1',rotate:(dx>0?1:-1)*Math.sin(t*Math.PI)*18+'deg'}
 })
 flight=el.animate(frames,{duration:930,easing:'ease-in-out'})
}
main.addEventListener('click',e=>{if(e.target.matches('.butterfly'))flutter(e.target)})
main.addEventListener('keydown',e=>{if(e.target.matches('.butterfly')&&['Enter',' '].includes(e.key)){e.preventDefault();flutter(e.target)}})


