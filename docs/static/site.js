const $=s=>document.querySelector(s),main=$('main'),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const states=['在读','已读','想读'],isBook=x=>states.includes(x.kind),note='读书札记'
const icon=[
'<path fill="#ffb9cd" d="M1 9L8 2l7 7H1Z"/><path fill="#ffe59c" d="M3 9h10v6H3z"/><path fill="white" d="M7 11h3v4H7z"/>',
'<path fill="#e7c6ee" d="M1 4h14v11H1z"/><path fill="#e1ffbe" d="M1 2h14v4H1z"/><path d="M6 9h4"/>',
'<path fill="#ffe2ed" d="M2 1h10v14H2z"/><path fill="#ffce63" d="M6 10l7-8 2 2-7 8-3 1Z"/><path d="M4 4h4M4 7h2"/>',
'<path fill="#fff9e1" d="M1 3h14v12H1z"/><path fill="#f8c4d9" d="M1 3h14v4H1z"/><path d="M4 1v4M12 1v4M4 10h2m2 0h3m-7 2h2m2 0h3"/>',
'<path fill="#fff" d="M4 7V4a4 4 0 018 0v3H9V4H7v3Z"/><path fill="#d6b6ff" d="M2 6h12v9H2z"/><path d="M8 9v3"/>']
function clock(){$('time').textContent=new Date().toLocaleTimeString('en-GB')}
clock();setInterval(clock,1000)
const music=$('#music'),player=$('.player')
music.volume=.4
function showPlay(){
 const on=!music.paused
 player.classList.toggle('playing',on)
 player.setAttribute('aria-pressed',String(on))
 player.setAttribute('aria-label',on?'暂停音乐':'播放音乐')
 $('#status').textContent=on?'Ⅱ 暂停':music.currentTime?'▶ 继续':'▶ 播放'
}
music.onplaying=music.onpause=showPlay
player.onclick=async()=>{
 if(!music.paused)return music.pause()
 try{await music.play()}catch{$('#status').textContent='点击重试'}
}
let profile,rows,admin,setup,all,books
const badge=k=>`<em class="${[note,'在读','游戏感想'].includes(k)?'blue':['想读','随笔','跑团'].includes(k)?'pink':''}">${esc(k)}</em>`
const link=(to,label)=>`<a class="btn" href="#${to}">${label}</a>`
const add=(kind,label,parent='')=>admin?link('编辑/'+kind+'/'+parent,'＋ '+label):''
const title=(cn,en)=>`<h2>✧ ${esc(cn)} <small>${en}</small></h2>`
const panel=(name,en,url,inner)=>`<section class="panel"><div class="bar"><b>✿ ${name}<small>${en}</small></b>${url?'<a href="#'+url+'">更多 »</a>':'✧'}</div><div class="pad">${inner}</div></section>`
const empty='还没有内容。'
function posts(arr){return arr.map(x=>`<a class="post" href="#${x.id}">${badge(x.pub?x.kind:x.kind=='跑团'?'仅自己':'草稿')}　<small>${esc(x.day)}${x.kind=='跑团'?'　'+esc(x.meta.time)+' · '+esc(x.meta.minutes)+' 分钟':''}</small><b>${esc(x.title)} ↗</b></a>`).join('')||empty}
function shelf(arr){return arr.length?'<div class="books">'+arr.map(x=>`<a href="#${x.id}"><img src="${esc(x.cover)}" alt="${esc(x.title)}"><b>${esc(x.title)}</b>${badge(x.kind)}</a>`).join('')+'</div>':empty}
function tabs(page,id,names){return '<div class="actions '+(page==='仓库'?'warehouse-main':'warehouse-sub')+'">'+names.map(n=>`<a class="btn ${n==(id||names[0])?'active':''}" href="#${page}/${n}">${n}</a>`).join('')+'</div>'}
function scrapbook(latest){
 const essay=latest.find(y=>y.kind==='随笔'&&y.body.trim())
 const reading=books.find(y=>y.kind==='在读')||books[0]
 const now=new Date()
 const notes=all.filter(y=>y.kind===note&&y.parent===reading?.id)
 return `<section class="scraps" aria-label="剪贴簿">
 <a class="memo" href="#${essay?.id||'随笔'}"><small>♥　DIARY.TXT</small><span>${esc(synopsis(essay).slice(0,86)||'给日常留一张便签。')}</span><b>随笔摘页 ↗</b></a>
 <a class="cardfile" href="#${reading?.id||'书架'}"><small>✦ LIBRARY CARD</small><b>${reading?'《'+esc(reading.title)+'》':'我的书架'}</b><span>${reading?reading.kind+'　/　'+notes.length+' 篇札记':'阅读记录'} ↗</span></a>
 <a class="datecard" href="#日历"><small>♡　CALENDAR</small><b>${now.getMonth()+1} 月 ${now.getDate()} 日</b><span>心情与日程 ↗</span></a><span class="cam" data-move="camera"></span>
 </section>`
}
function home(){
 let latest=all.filter(articles).sort((a,b)=>(b.day||'').localeCompare(a.day||''))
 return `<div class="cutout"><div class="hero"><div class="sky" aria-hidden="true"><div class="clouds"></div><div class="flowers"></div><i>✦</i><i>✧</i><i>✦</i><i>✦</i></div><small>✧　WELCOME TO MY HOMEPAGE　✧</small><strong class="dream"><img src="./static/dream-type.png" alt="Daydream"><i>✦</i><i>✧</i></strong><b>+ YU ZHI LE +</b></div><span class="tape" data-move="tape"></span><span class="butterfly" role="button" aria-label="让蝴蝶飞向另一朵花" tabindex="0" data-move="butterfly"></span><span class="metalStar" data-move="star"></span><span class="labelcut" data-move="club" aria-hidden="true">♡ daydream club</span></div>
 <div class="ticker"><svg width="39" height="19" viewBox="0 0 40 20" aria-hidden="true"><path d="M2 3L11 8Q23 -4 34 10Q23 23 11 12L2 17Z" fill="#87d8dd" stroke="#286964" stroke-width="1.5"/><circle cx="26" cy="9" r="1.6"/><circle cx="37" cy="4" r="2" fill="none" stroke="#438b99"/></svg>　${esc(profile.notes.welcome||'欢迎光临！你是否听过两千年前有人说过：“我们应当想象一条鱼是幸福的”')}</div>
 <div class="cols">${panel('最近更新','WHAT’S NEW','更新',posts(latest.slice(0,4)))}${panel('我的展柜','SHOWCASE','',shelf((()=>{const ids=String(profile.notes.showcase||'').split(',').map(Number).filter(Boolean);const chosen=ids.map(id=>all.find(y=>y.id===id)).filter(Boolean);return (chosen.length?chosen:[books.find(y=>y.kind=='在读')||books[0],all.find(y=>y.kind=='游戏碟'),all.find(y=>y.kind=='模组')].filter(Boolean)).slice(0,6)})()))}</div>${scrapbook(latest)}`
}
async function compress(file,max=2200){
 const img=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,max/Math.max(img.width,img.height))
 c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
 let g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);img.close()
 return c.toDataURL('image/jpeg',.87)
}
async function send(path,j){
 const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(j)})
 if(!r.ok)throw Error(path=='login'?'请检查密码或初始化码。':[400,409,429].includes(r.status)?await r.text():'操作失败，请检查登录状态和文件大小。')
 if(r.headers.get('Content-Type')?.includes('json'))return r.json()
}
function profileEditor(){
 main.innerHTML=title('修改头像和 ID','MY PROFILE')+`<form class="settings">
 <img class="preview" src="${profile.custom?'/avatar':'./static/portrait-print.jpg'}" alt="头像预览">
 <label>公开显示的 ID<input required name="nickname" maxlength="32" value="${esc(profile.nickname)}"></label>
 <label>更换头像（可选）<input type="file" accept="image/jpeg,image/png,image/webp"></label>
 <div class="actions"><button type="button" id="reset">恢复默认头像</button><button>保存资料</button>${link('管理','取消')}</div><output></output></form>`
 const f=$('form'),pick=f.querySelector('[type=file]'),preview=$('.preview')
 let avatar
 pick.onchange=async()=>{
  if(!pick.files.length)return
  const save=f.querySelector('button:not([type])')
  save.disabled=true
  try{avatar=await compress(pick.files[0],640);preview.src=avatar;$('output').textContent=''}
  catch{$('output').textContent='图片读取失败，请重选。'}
  finally{save.disabled=false}
 }
 $('#reset').onclick=()=>{avatar=null;pick.value='';preview.src='./static/portrait-print.jpg'}
 f.onsubmit=async e=>{
  e.preventDefault()
  try{await send('profile',{nickname:f.elements.nickname.value,avatar});notice('资料已保存');location.hash=''}
  catch(err){$('output').textContent=err.message}
 }
}
async function render(event){
 const ticket=++renderTicket
 if(event?.type==='hashchange')previousHash=event.oldURL
 if(writing){
  const state=writing
  await state.flush()
  if(ticket!==renderTicket)return
  if(state.unsaved&&!confirm('修改尚未暂存，仍然离开？')){if(event?.oldURL)history.replaceState(null,'',event.oldURL);return}
  writing=null
 }
 let [page,id,parent]=decodeURIComponent(location.hash.slice(1)).split('/')
 let data
 try{data=await(await fetch('/items')).json()}catch{notice('页面加载失败，请刷新重试');return}
 if(ticket!==renderTicket)return
 for(const d of document.querySelectorAll('dialog[open]'))d.close()
 document.body.classList.remove('focusRead')
 ;({profile,rows,admin,setup,drafts:draftIndex}=data)
 rubbish=rows.filter(x=>x.removed);rows=rows.filter(x=>!x.removed)
 all=rows.filter(y=>y.pub);books=all.filter(isBook)
 const x=rows.find(y=>y.id==page),section=x?(x.kind=='随笔'?'随笔':x.kind=='日历'?'日历':'仓库'):['编辑','资料','个人空间','留言管理','设置'].includes(page)?'管理':page=='书架'?'仓库':page
 const ghost=capturePage(section)
 crumbs(page,id,x,section)
 $('.profile').innerHTML=`<img src="${profile.custom?'/avatar':'./static/portrait-print.jpg'}" alt="头像"><b>${esc(profile.nickname)}</b><small>●　ONLINE</small>`
 drawNav(section)
 $('#random').onclick=()=>{let pool=all.filter(y=>y.id!=page&&articles(y));if(pool.length)location.hash=pool[Math.floor(Math.random()*pool.length)].id;else location.hash='书架'}
 const selectingDay=page==='日历'&&!!id&&Array.from(main.querySelectorAll('.days a')).some(a=>a.ariaLabel===id)
 if(!selectingDay)scrollTo(0,0)
 if(!page)main.innerHTML=home()
 else if(page==='About Me')aboutMe()
 else if(admin&&page==='个人空间')editSpace()
 else if(admin&&page==='留言管理')guestAdmin()
 else if(x)main.innerHTML=readPage(x)
 else if(page=='仓库')main.innerHTML=stock(id||'书架',parent)
 else if(page=='书架'||page==note)main.innerHTML=stock('书架',id)
 else if(page=='日历')main.innerHTML=calendar(id)
 else if(page=='随笔')main.innerHTML=title('生活随笔','DIARY.TXT')+'<img class="wing" data-move="clip" src="./static/mint-bow.svg" alt="">'+journal()
 else if(page=='更新'||page=='全部')main.innerHTML=title('最近更新','ARCHIVE')+posts(all.filter(articles).sort((a,b)=>(b.day||'').localeCompare(a.day||'')))
 else if(!admin){
 main.innerHTML=title(setup?'设置站主密码':'站主登录','LOGIN.EXE')+`<form>${setup?'<p>请复制网站文件夹内 private/setup.txt 中的初始化码，仅首次需要。</p><input name=code required placeholder="初始化码">':''}<input name=password type=password minlength=12 placeholder="密码（至少 12 位）" required><button>登录</button></form>`
 $('form').onsubmit=async e=>{e.preventDefault();try{await send('login',Object.fromEntries(new FormData(e.target)));await render()}catch(err){alert(err.message)}}
 }else if(page=='资料')profileEditor()
 else if(page=='编辑'){let html=editor(id,parent);if(html)main.innerHTML=html}
 else if(page==='设置')main.innerHTML=settingsPage()
 else main.innerHTML=cabinet()
 document.dispatchEvent(new CustomEvent('pagepaint',{detail:{page,x,section}}))
 finishPage(ghost,page,id,x)
 if(selectingDay){
  const panel=$('.planner + .panel')
  main.classList.remove('opening')
  const top=panel.getBoundingClientRect().top
  if(top>innerHeight-165||top<0){
   scrollBy({top:top-Math.min(110,innerHeight/4),behavior:calm()?'instant':'smooth'})
  }
 }
}
main.onclick=async e=>{
 try{
 if(e.target.id=='exit'){await send('logout',{});location.hash=''}
 if(e.target.dataset.del)await trash(+e.target.dataset.del)
 }catch(err){alert(err.message)}
}
onhashchange=render;window.addEventListener('DOMContentLoaded',render)
