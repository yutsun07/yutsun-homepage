// Plain text and a small allow-list of Markdown. Never insert raw HTML from posts.
function inlineText(text){
 const token=/(\*\*([^*\n]+)\*\*|~~([^~\n]+)~~|\*([^*\n]+)\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\))/g
 let result='',i=0
 for(const m of text.matchAll(token)){
  result+=esc(text.slice(i,m.index));i=m.index+m[0].length
  if(m[5])result+='<a target="_blank" rel="noopener noreferrer" href="'+esc(m[6])+'">'+esc(m[5])+' ↗</a>'
  else{
   const tag=m[2]?'strong':m[3]?'del':'i'
   result+='<'+tag+'>'+esc(m[2]||m[3]||m[4])+'</'+tag+'>'
  }
 }
 return result+esc(text.slice(i))
}
function renderText(raw){
 let out='',gallery=false,spoiler=false
 function endGallery(){if(gallery)out+='</div>';gallery=false}
 for(const line of (raw||'').split(/\r?\n/)){
  const photo=line.trim().match(/^!\[([^\]]*)\]\((\/media\/[a-f0-9]{32}\.jpg)(?:#(plain|polaroid|film|tape|collage|window))?\)$/)
  if(photo){
   const [,caption,url,style='plain']=photo
   if(style!=='collage')endGallery()
   else if(!gallery){out+='<div class="montage">';gallery=true}
   out+=`<figure class="print16 ${style}"><button type="button" class="magnify" aria-label="放大图片"><img loading="lazy" src="${url}" alt="${esc(caption)}"></button>${caption?'<figcaption>'+esc(caption)+'</figcaption>':''}</figure>`
   continue
  }
  endGallery()
  if(line.trim()===':::剧透'&&!spoiler){out+='<details class="spoiler"><summary>含剧透 · 点击展开</summary>';spoiler=true}
  else if(line.trim()===':::'&&spoiler){out+='</details>';spoiler=false}
  else if(line.trim()==='---')out+='<hr>'
  else if(line.startsWith('> '))out+='<blockquote>'+inlineText(line.slice(2))+'</blockquote>'
  else out+=line?'<div>'+inlineText(line)+'</div>':'<br>'
 }
 endGallery()
 return out+(spoiler?'</details>':'')
}
function synopsis(x){
 return x?.meta?.summary||x?.body?.replace(/:::剧透[\s\S]*?(?::::|$)/g,'〔剧透已折叠〕').replace(/!\[([^\]]*)\]\([^)]+\)/g,'$1').replace(/\[([^\]]+)\]\(https?:[^)]+\)/g,'$1').replace(/[*~>]/g,'').trim()||''
}
document.addEventListener('click',e=>{
 const target=e.target.closest('.magnify')
 if(!target)return
 const scope=target.closest('dialog,main')
 const images=[...scope.querySelectorAll('.magnify img')].filter(im=>im.getClientRects().length)
 let n=images.indexOf(target.querySelector('img'))
 const viewer=$('#lightbox')
 function show(step){
  n=(n+step+images.length)%images.length
  viewer.querySelector('img').src=images[n].src
  viewer.querySelector('p').textContent=(n+1)+' / '+images.length+'　'+images[n].alt
 }
 viewer.onclick=e=>{if(e.target.dataset.step)show(+e.target.dataset.step);else if(!e.target.matches('img,p'))viewer.close()}
 viewer.onkeydown=e=>{if(e.key==='ArrowLeft')show(-1);if(e.key==='ArrowRight')show(1)}
 show(0);viewer.showModal()
})
const bookFields={author:'作者',start:'开始阅读',end:'读完日期',rating:'评分',quotes:'摘抄'}
const gameFields={state:'游玩状态',rating:'评分',rounds:'多周目记录'}
const moduleFields={rules:'规则体系',role:'身份',character:'角色名称',state:'跑团状态',start:'开团日期',end:'结团日期',card:'角色档案 / 角色卡'}
const fieldsFor=x=>[bookFields,gameFields,moduleFields][groupOf(x)]||{}
const gameStates=['想玩','游玩中','已通关']
const moduleStates=['未开团','进行中','已结团','暂停']
function factList(x){
 const m=x.meta
 return '<dl class="facts">'+Object.entries({...fieldsFor(x),tags:'标签'}).filter(([k])=>m[k]).map(([k,v])=>'<div><dt>'+v+'</dt><dd>'+(k==='card'?renderText(m[k]):k==='rating'?'★ '+esc(m[k])+' / 10':esc(m[k]))+'</dd></div>').join('')+'</dl>'
}
function readPage(x){
 if(x.kind==='日历')return calendar(x.day)
 const p=byId(x.parent),idx=groupOf(x),dest=idx<0?'随笔':'仓库/'+collections[idx],m=x.meta
 const edit=admin?link('编辑/'+x.id,'编辑')+button('revisions','历史版本'):''
 const prev=link(p?.id||dest,'← '+esc(p?.title||collections[idx]||'返回随笔列表'))
 const actions='<div class="actions readerActions">'+prev+edit
 const heading=title(x.title,(x.pub?'':'仅自己 · ')+esc(x.day))
 const related=rows.filter(r=>r.id!==x.id&&(m.refs?.includes(r.id)||r.meta.refs?.includes(x.id)))
 const refs=related.length?panel('相关收藏与文章','SEE ALSO','',posts(related)):''
 if(container(x)){
  const list=rows.filter(y=>y.parent==x.id).sort((a,b)=>(b.day+(b.meta.time||'')).localeCompare(a.day+(a.meta.time||'')))
  const minutes=list.reduce((a,b)=>a+Number(b.meta.minutes||0),0)
  const total=idx===2?list.length+' 场 · '+Math.floor(minutes/60)+' 小时 '+minutes%60+' 分钟':list.length+' 篇'
  return actions+'</div>'+heading+`<div class="detail detail16 group${idx}"><img class="cover" src="${esc(x.cover)}" alt="封面"><div>${badge(x.kind)}${factList(x)}<div class="prose">${renderText(x.body)}</div>${add(children[idx],['写札记','写游戏感想','记录跑团'][idx],x.id)}</div></div>`+panel(children[idx],total,'',posts(list))+refs
 }
 const sorted=rows.filter(r=>r.kind===x.kind&&r.parent===x.parent).sort((a,b)=>b.day.localeCompare(a.day))
 const n=sorted.findIndex(r=>r.id===x.id)
 const jump=(r,name)=>r?link(r.id,name+' · '+esc(r.title)):''
 const run=x.kind==='跑团'
 return actions+button('smaller','A−')+button('bigger','A＋')+button('focus','专注阅读')+'</div>'+heading+`<article class="sheet16">
 ${badge(x.kind)}　<small>${esc(m.tags)}</small>
 ${run?'<div class="session">'+esc(m.time)+' · '+esc(m.minutes)+' 分钟'+(m.people?'<div>参与人员　'+esc(m.people)+'</div>':'')+'</div>':''}
 <div class="text prose">${renderText(x.body)}</div>
 ${run&&(m.log||x.filename)?'<h3>跑团 Log</h3>'+(x.filename?'<a class="btn" download href="/log/'+x.id+'">下载 '+esc(x.filename)+'</a>':'')+'<pre class="log">'+esc(m.log)+'</pre>':''}
 <div class="fin">｡　&gt;&lt;(((°&gt;　 ·　 E N D　 ·　 ○</div></article>
 <div class="actions neighbours">${jump(sorted[n-1],'← 上一篇')}${jump(sorted[n+1],'下一篇 →')}</div>${refs}`
}
function bindRead(x){
 const sheet=$('.sheet16'),key='font16'
 let size=Number(localStorage.getItem(key))||17
 const apply=()=>sheet.style.setProperty('--size',size+'px')
 apply()
 $('.readerActions').onclick=e=>{
  const action=e.target.dataset.do
  if(action==='focus'){
   const mode=document.body.classList.toggle('focusRead')
   e.target.textContent=mode?'恢复侧栏':'专注阅读'
  }else if(['bigger','smaller'].includes(action)){
   size=Math.max(14,Math.min(26,size+(action==='bigger'?1:-1)))
   localStorage.setItem(key,size);apply()
  }
  updateMeter()
 }
}
function updateMeter(){window.dispatchEvent(new Event('scroll'))}
const shelfOrder=['添加时间','作者','状态','评分','标题']
let order16=0
function stock(tab,filter){
 const idx=Math.max(0,collections.indexOf(tab)),items=all.filter(x=>container(x)&&groupOf(x)===idx)
 const loose=all.filter(y=>y.kind===note&&!y.parent)
 if(idx===1&&filter&&!gameStates.includes(filter))filter='全部'
 const state=x=>isBook(x)?x.kind:x.meta.state
 const key=x=>[0,x.meta.author,state(x),Number(x.meta.rating),x.title][order16]||''
 const sorted=items.filter(y=>!filter||filter==='全部'||filter===state(y)).sort((a,b)=>order16===3?+key(b)-+key(a):String(key(a)).localeCompare(String(key(b)),'zh'))
 const legend=['借阅目录','唱片目录','冒险档案'][idx]
 const label=['书籍','游戏','模组'][idx]
 const sort=`<label class="order16">排序 <select id="order">${shelfOrder.map((n,i)=>(i===1&&idx||i===3&&idx===2)?'':'<option value="'+i+'" '+(i===order16?'selected':'')+'>'+n+'</option>').join('')}</select></label>`
 const emptyArt=`<div class="blank noStock type${idx}"><span>${['LIBRARY CARD','EMPTY DISC','CASE FILE'][idx]}　/　000</span><img src="./static/${['book-print','mixtape','dice-print'][idx]}.svg" alt=""><b>${items.length?'这个分类暂时为空': ['书架上还没有书','尚未放入游戏碟','等待第一次掷骰……'][idx]}</b><small>${items.length?link('仓库/'+tab,'查看全部'):admin?add(groups[idx],'添加'+label):legend}</small></div>`
 return title('仓库',['COLLECTION','GAME DISCS','TRPG MODULES'][idx])+tabs('仓库',tab,collections)+tabs('仓库/'+collections[idx],filter,['全部',...[states,gameStates,moduleStates][idx]])+
 '<div class="actions">'+sort+add(groups[idx],'添加'+label)+'</div>'+
 (idx===1&&!items.length?games([]):sorted.length?idx===1?games(sorted):shelf(sorted):emptyArt)+
 (!idx&&loose.length?panel('待归类札记','','',posts(loose)):'')
}
function bindOrder(){
 $('#order').onchange=e=>{order16=+e.target.value;render()}
 const list=main.querySelector(':scope > .books')
 if(!list)return
 for(const a of list.querySelectorAll('a')){
  const x=byId(a.hash.slice(1))
  a.dataset.state=x.kind
  const details=[x.meta.state,x.meta.rating?'★ '+x.meta.rating:''].filter(Boolean)
  if(details.length)a.insertAdjacentHTML('beforeend','<small>'+esc(details.join(' · '))+'</small>')
 }
 if(list.children.length<4)list.insertAdjacentHTML('beforeend',`<div class="libraryEnd" aria-hidden="true"><small>${main.dataset.place==='book-print'?'BOOK POCKET':'CASE NOTES'}</small><div>✧　.　✧</div><i></i><i></i><i></i><span>YuTsun</span></div>`)
}

