// Shared window controls and site-wide navigation
let rubbish=[],draftIndex=[],renderTicket=0,writing=null,addedId=null
let toastTimer,helloTimer,previousHash='',previousMonth='',seenPage=false
const byId=id=>rows.find(r=>r.id==id)
const stampTime=s=>new Date(s*1000).toLocaleString('zh-CN',{hour12:false})
const button=(name,label)=>'<button type="button" data-do="'+name+'">'+label+'</button>'
const check=(name,label,value)=>'<label class="checkline"><input type="checkbox" name="'+name+'" '+(value?'checked':'')+'> '+label+'</label>'
function notice(message,action,fn){
 const el=$('#toast')
 clearTimeout(toastTimer)
 el.hidden=false
 el.textContent=message
 if(action){
  const undo=document.createElement('button')
  undo.textContent=action
  undo.onclick=async()=>{el.hidden=true;try{await fn()}catch(err){notice(err.message)}}
  el.append(undo)
 }
 toastTimer=setTimeout(()=>el.hidden=true,fn?9500:2800)
}
function bubble(message){
 $('.greet')?.remove()
 const el=document.createElement('div'),a=$('.profile').getBoundingClientRect()
 el.className='greet';el.role='status';el.textContent='( /) /)　'+message
 document.body.append(el)
 el.style.left=Math.max(5,Math.min(innerWidth-el.offsetWidth-8,a.right-10))+'px'
 el.style.top=Math.max(8,Math.min(innerHeight-el.offsetHeight-10,a.top+scrollY+25))+'px'
 clearTimeout(helloTimer);helloTimer=setTimeout(()=>el.remove(),3500)
}
async function copyValue(text,message='链接已复制 ♡'){
 try{await navigator.clipboard.writeText(text);notice(message)}catch{prompt('复制以下内容',text)}
}
function pop(name,html){
 const d=$('#window16')
 d.className=''
 d.innerHTML='<div class="bar"><b>'+esc(name)+'</b><button aria-label="关闭窗口" type="button">×</button></div><div class="inside">'+html+'</div>'
 d.querySelector('button').onclick=()=>d.close()
 if(!d.open)d.showModal()
 d.scrollTop=0
 return d
}
function crumbs(page,id,x,section){
 const path=[['',profile.notes.site||'魚之樂']]
 const parent=x?.parent&&byId(x.parent)
 if(!page)path.push(['','首页'])
 else if(section==='管理'){
  path.push(['管理','管理'])
  if(page!=='管理')path.push([page+(id?'/'+id:''),page])
 }else if(section==='仓库'){
  const tab=x?collections[groupOf(x)]:collections.includes(id)?id:'书架'
  path.push(['仓库','仓库'],['仓库/'+tab,tab])
  if(parent)path.push([parent.id,parent.title])
 }else path.push([section,section])
 if(x)path.push([x.id,x.title])
 else if(page==='日历'&&id)path.push(['日历/'+id,id])
 changePath(path.map(([url,name])=>'<a href="#'+esc(encodeURI(String(url)))+'">'+esc(name)+'</a>').join(' / '))
}
const arrow=$('.address>a')
arrow.title='返回上一页';arrow.ariaLabel=arrow.title
arrow.onclick=e=>{if(previousHash){e.preventDefault();history.back()}}
$('#copyLink').onclick=()=>copyValue(location.origin+location.pathname+location.hash)
function searchText(r){
 const m=r.meta
 return [r.title,r.kind,r.day,r.body,m.author,m.tags,m.quotes,m.summary,m.people,m.log,m.rules,m.character,m.card,m.rounds,m.state].filter(Boolean).join(' ')
}
function findSite(){
 const d=pop('全站搜索　／　FIND',`<input id="findAll" type="search" placeholder="搜标题、正文、作者、标签或跑团记录" autocomplete="off"><div class="found" aria-live="polite"></div>`)
 const input=$('#findAll')
 input.oninput=()=>{
  const q=input.value.trim().toLowerCase()
  const groups=new Map()
  for(const r of rows){
   const text=cleanText(searchText(r))
   if(!text.toLowerCase().includes(q))continue
   const group=isBook(r)?'书籍':r.kind
   if(!groups.has(group))groups.set(group,[])
   groups.get(group).push(`<a href="#${r.kind==='日历'?'日历/'+r.day:r.id}"><b>${r.pub?'':'〔私密〕'}${highlight(r.title,q)}</b><small>${excerpt(text,q)}</small></a>`)
  }
  $('.found').innerHTML=[...groups].map(([k,list])=>'<h3>'+esc(k)+' · '+list.length+'</h3>'+list.join('')).join('')||'<p>没有匹配的内容。</p>'
 }
 input.oninput();input.focus()
 d.querySelector('.found').onclick=e=>{if(e.target.closest('a'))d.close()}
}
$('#findBtn').onclick=findSite
window.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('textarea,input,select,dialog')&&!$('dialog[open]')){e.preventDefault();findSite()}
})
function capturePage(section){
 if(!seenPage||calm()||section===lastSection||section==='管理'||lastSection==='管理'||main.querySelector('form#agenda'))return null
 const ghost=main.cloneNode(true)
 ghost.inert=true;ghost.ariaHidden='true'
 ghost.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'))
 const rect=main.getBoundingClientRect()
 Object.assign(ghost.style,{position:'fixed',pointerEvents:'none',width:rect.width+'px',top:rect.top+'px',left:rect.left+'px',zIndex:3,animation:'none',overflow:'hidden',height:rect.height+'px'})
 return ghost
}
function finishPage(ghost,page,id,x){
 if(ghost){
  document.body.append(ghost)
  ghost.animate([{opacity:.9,translate:'0'},{opacity:0,translate:'-13px'}],{duration:225,easing:'ease-out',fill:'forwards'}).finished.then(()=>ghost.remove())
 }
 seenPage=true
 if(page==='日历'){
  const m=(id||iso()).slice(0,7)
  if(previousMonth&&m!==previousMonth&&!calm())$('.days').animate([{transform:'perspective(950px) rotateY('+ (m>previousMonth?'-23':'23')+'deg)',opacity:.52},{transform:'none',opacity:1}],{duration:385,easing:'ease-out'})
  previousMonth=m
 }else previousMonth=''
 if(page==='管理'&&admin)bindCabinet()
 if(page==='设置'&&admin)bindSettings()
 if(x&&articles(x))bindRead(x)
 if(addedId){
  const a=main.querySelector('.books a[href="#'+addedId+'"],.detail .cover')
  if(a&&!calm())a.animate([{opacity:.1,transform:'translateY(-22px) rotate(-5deg)'},{opacity:1,transform:'none'}],420)
  addedId=null
 }
 if($('#order'))bindOrder()
 $('.greet')?.remove()
 document.title=(x?.title||page||'首页')+' · '+(profile.notes.site||'魚之樂')
 $('header b').textContent='✿　'+(profile.notes.site||'魚之樂')+'　 /　YU ZHI LE.EXE'
}
async function trash(id){
 if(!confirm('移入回收站？30 天内可以恢复。'))return
 await send('save',{id,remove:true})
 await render()
 notice('已移入回收站','撤销',()=>restoreRecord(id))
}
async function restoreRecord(id){
 await send('restore',{id})
 await render();notice('已恢复')
}
function bindSettings(){
 $('#pwEdit').onsubmit=async e=>{
  e.preventDefault()
  const j=Object.fromEntries(new FormData(e.target))
  if(j.new!==j.again)return notice('两次密码不一致')
  try{await send('password',j);e.target.reset();notice('密码已更新，其他登录已失效')}catch(err){notice(err.message)}
 }
}
function settingsPage(){
 return title('网站设置','PREFERENCES')+`<div class="actions">${link('管理','返回后台')}${link('资料','修改头像和 ID')}${link('个人空间','站名、欢迎语与个人资料')}</div>
 <section class="panel"><div class="bar">备份与导出</div><div class="pad">网站每天首次打开或写入时自动备份，保留最近 14 份自动备份。<p>导出包含私密内容、草稿、图片和附件，请妥善保管。恢复整个网站请使用数据库备份。</p><a class="btn" href="/export" download>下载全部内容 · Markdown / ZIP</a></div></section>
 <form id="pwEdit" class="paperForm"><b>修改站主密码</b><input required type="password" name="current" placeholder="原密码" autocomplete="current-password"><input type="password" name="new" required minlength="12" maxlength="256" autocomplete="new-password" placeholder="新密码，至少 12 位"><input type="password" name="again" autocomplete="new-password" placeholder="再次输入新密码" required><button>更新密码</button></form>`
}
function friendLinks(s){
 const links=(s.friends||'').split('\n').map(t=>t.split('|').map(p=>p.trim())).filter(([,u])=>/^https:\/\//i.test(u))
 return `<section class="links16 panel"><div class="bar"><b>✦ 友情链接 <small>NEIGHBOURS</small></b></div><div class="badgeLine"><a href="#" title="魚之樂"><img src="./static/yutsun88.svg" width="88" height="31" alt="魚之樂"></a>${links.map(([n,u])=>'<a class="friend" target="_blank" rel="noopener noreferrer" href="'+esc(u)+'">'+esc(n)+'</a>').join('')}</div></section>`
}
function personalLines(s){
 return '<dl class="bioFields">'+(s.details||'').split('\n').filter(t=>t.trim()).map(t=>{
 const [k,...v]=t.split(/[|｜]/);return '<div><dt>'+esc(k)+'</dt><dd>'+esc(v.join(' '))+'</dd></div>'
 }).join('')+'</dl>'
}
function extraProfile(s){
 return `<fieldset><legend>网站与名片</legend>
 <label>网站名<input name="site" maxlength="32" value="${esc(s.site)}" placeholder="魚之樂"></label>
 <label>首页欢迎语<input name="welcome" maxlength="200" value="${esc(s.welcome)}" placeholder="留空沿用原来的欢迎语"></label>
 <label>个人资料 · 每行一项，删除该行即可移除<textarea name="details" maxlength="1500" placeholder="生日 | 5 月 9 日&#10;MBTI | INFP&#10;所在地 | 海边">${esc(s.details)}</textarea></label>
 <label>友情链接 · 每行一项<textarea name="friends" placeholder="名字 | https://example.com" maxlength="6000">${esc(s.friends)}</textarea></label>
 <div>隐藏联系方式（保留已填内容）</div><div class="checks">${['qq','steam','github','gmail'].map((k,i)=>check('hide_'+k,['QQ','Steam','GitHub','Gmail'][i],(s.hidden||'').split(',').includes(k))).join('')}</div></fieldset>`
}
function saveProfile(f){
 const j=Object.fromEntries(new FormData(f));j.showcase=[...f.querySelectorAll('[name=showcase]:checked')].map(x=>x.value).join(',')
 j.hidden=['qq','steam','github','gmail'].filter(k=>j['hide_'+k]).join(',')
 return j
}
function guestCard(g,manage){
 const name=esc(g.nickname)
 const who=g.homepage?'<a target="_blank" rel="noopener noreferrer nofollow" href="'+esc(g.homepage)+'">'+name+' ↗</a>':name
 return `<b>${g.pin?'📌 ':''}${who}</b> <small>${stampDate(g.created)}</small><p>${esc(g.message)} ${esc(g.sticker)}</p>`+(manage?'<button data-act="pin">'+(g.pin?'取消置顶':'置顶')+'</button>':'<div class="reactions">'+['♡','✿','✧'].map(i=>'<button data-react="'+i+'" aria-pressed="'+(g.mine===i)+'">'+i+' '+(g.counts[i]||'')+'</button>').join('')+'</div>')
}
function mailSent(){
 const el=document.createElement('span')
 el.className='flyingMail';el.textContent='✉';$('.sendRow').append(el)
 setTimeout(()=>el.remove(),1000)
 notice('留言已寄出，等待站主审核')
}

