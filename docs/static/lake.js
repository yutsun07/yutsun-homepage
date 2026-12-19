const introDefault='这里是魚之樂。我把读过的书、偶尔写下的随笔和跑团的故事收在这里。'
const signatureDefault='云落在水面，鱼游进天空。'
const stampDate=sec=>iso(new Date(sec*1000)).replaceAll('-','.')
function spaceLinks(){
 return link('个人空间','我的展柜 · About Me')+link('留言管理','留言管理'+(profile.pending?' · '+profile.pending+' 条待审核':''))
}
function editSpace(){
 const notes=profile.notes||{}
 const entry=(key,label,n,hint='',multi=false)=>{
  const attrs=`name="${key}" maxlength="${n}" placeholder="${esc(hint)}"`
  return `<label>${label}${multi?'<textarea '+attrs+'>'+esc(notes[key])+'</textarea>':'<input '+attrs+' value="'+esc(notes[key])+'">'}</label>`
 }
 const candidates=all.filter(x=>x.pub&&(container(x)||x.kind==='随笔')).sort((a,b)=>(b.day||'').localeCompare(a.day||''))
 const selected=new Set(String(notes.showcase||'').split(',').map(Number).filter(Boolean))
 const showcase=`<fieldset class="showcasePick"><legend>我的展柜</legend><p>选择首页展柜要展示的项目，建议选择 3～6 项。</p><div class="showcaseGrid">${candidates.map(x=>`<label><input type="checkbox" name="showcase" value="${x.id}" ${selected.has(x.id)?'checked':''}><span>${esc(x.title)}</span><small>${esc(x.kind)}</small></label>`).join('')}</div></fieldset>`
 const info=`<fieldset><legend>About Me</legend>${entry('signature','签名',64,signatureDefault)}${entry('bio','个人介绍',460,introDefault,true)}${entry('tags','个人标签',90,'白日梦，魚之樂（用逗号分隔）')}
 <p>以下联系方式会公开显示，留空即隐藏。</p>${entry('qq','QQ',300,'QQ 号码或 https:// 链接')}${entry('steam','Steam',300,'https:// 个人主页链接')}${entry('github','GitHub',300,'https:// 个人主页链接')} 
 <label>Gmail<input type="email" name="gmail" maxlength="254" value="${esc(notes.gmail)}" placeholder="填写要公开的邮箱地址"></label></fieldset>`
 main.innerHTML=title('编辑个人空间','MY SPACE')+`<form class="spaceEdit"><p>签名、介绍和标签留空时会显示默认内容。</p>${info}${extraProfile(notes)}${showcase}
 <div class="actions"><button>保存并公开</button>${link('管理','取消')}</div><output></output></form>`
 const form=$('.spaceEdit')
 form.onsubmit=async e=>{
  e.preventDefault()
  try{await send('stationery',saveProfile(form));notice('个人资料已保存');location.hash='About Me'}
  catch(err){form.querySelector('output').textContent=err.message}
 }
}
function socialLinks(s){
 return [['qq','QQ'],['steam','Steam'],['github','GitHub'],['gmail','Gmail']].map(([key,title])=>{
  const address=s[key]
  if(!address||(s.hidden||'').split(',').includes(key))return ''
  if(key==='gmail')return `<a href="mailto:${esc(address)}" title="${esc(address)}" aria-label="用邮件联系我，${esc(address)}">Gmail ↗</a>`
  if(key==='qq'&&/^\d+$/.test(address))return `<button id="copyQQ" title="复制 QQ 号 ${esc(address)}">QQ ⧉</button>`
  return /^https:\/\//i.test(address)?`<a href="${esc(address)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`:''
 }).join('')
}
function aboutCollage(){
 return `<svg class="skyPress" role="img" aria-label="About Me" viewBox="0 0 900 248" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <pattern id="popDot" patternUnits="userSpaceOnUse" width="8" height="8"><circle cx="4" cy="4" r="2.2" fill="#c16c8c"/></pattern>
  <pattern id="riso" patternUnits="userSpaceOnUse" width="4" height="4"><circle cx="2" cy="2" r=".95" fill="#3d5e71"/></pattern>
  <pattern id="tile" patternUnits="userSpaceOnUse" width="28" height="28"><path fill="#fffcec" d="M0 0h28v28H0z"/><path fill="#72a899" d="M0 0h14v14H0zM14 14h14v14H14z"/></pattern>
  <linearGradient id="night" x2="0" y2="1"><stop stop-color="#334870"/><stop offset=".63" stop-color="#819bc6"/><stop offset="1" stop-color="#fededd"/></linearGradient>
  <clipPath id="skyRip"><path d="M-5 0H378l-12 22 4 5-13 7 2 4-15 11 3 7-19 26 1 7-9 2-2 16-14 18-3 14-12 2-2 11-19 14-2 9-37 3-6-3-19 7-29-1-18 4-6-2-26 8-17-1-11 4-13-2-5 5-30 3-7-3-14 5-37 3Z"/></clipPath>
  <clipPath id="seaRip"><ellipse cx="670" cy="192" rx="260" ry="47"/></clipPath>
  <path id="shineCut" d="M0-25Q2-2 21 0 2 2 0 25-2 2-21 0-2-2 0-25"/>
  <g id="stepCut"><path fill="#fefdef" stroke="#36576b" stroke-width="1" d="M0 0h89l-23 10h-90Z"/><path fill="#6385a3" d="M-24 10h90v7h-90Z"/><path fill="#344c67" d="M66 10 89 0v7L66 17Z"/></g>
 </defs>
 <path d="M-2 248 535-2h73L90 255" fill="#c2e5cf"/>
 <path d="M875-5h30v257H746Z" fill="#c4d9f0"/>
 <path d="M900 23 816 248h90" fill="url(#riso)" opacity=".72"/>
 <circle cx="738" cy="87" r="92" fill="#f5df8d"/>
 <circle cx="747" cy="81" r="92" fill="url(#popDot)" opacity=".52"/>
 <path d="M47 85h407v29H47z" fill="url(#tile)" transform="rotate(-8 47 85)"/>
 <g clip-path="url(#skyRip)">
  <image href="./static/paper-clouds.jpg" width="440" height="218" x="-10" y="-8" preserveAspectRatio="xMaxYMid slice"/>
  <path fill="url(#riso)" opacity=".36" d="M0 0h420v210H0z"/>
  <g fill="white"><use href="#shineCut" transform="translate(48 62) scale(.85)" class="glimmer"/><use href="#shineCut" transform="translate(72 40) scale(.36)"/></g>
 </g>
 <path d="M18 246h182l-6-18H18Z" fill="url(#popDot)" opacity=".72"/>
 <g transform="rotate(-8 670 192)">
  <ellipse cx="670" cy="192" rx="265" ry="51" fill="#fffff2" stroke="#45767e" stroke-width="1.3"/>
  <g clip-path="url(#seaRip)"><image href="./static/paper-tide.jpg" x="400" y="141" width="530" height="102" preserveAspectRatio="none"/>
   <path d="M415 140h525v110H415Z" fill="url(#riso)" opacity=".22"/>
  </g>
  <ellipse cx="670" cy="192" rx="279" ry="59" stroke="#395e79" stroke-width="1" stroke-dasharray="120 8 24 5" fill="none"/>
  <g fill="#fff"><use href="#shineCut" transform="translate(778 201) scale(.76)" class="glimmer"/><use href="#shineCut" transform="translate(802 191) scale(.36)"/></g>
 </g>
 <path fill="#efabc0" d="m523 31 4 17 14-12-4 17 19-4-13 15 18 6-20 4 12 16-18-8 1 20-12-17-8 17-3-20-17 12 8-19-18 1 16-11-17-10 19 1-6-19 16 14Z"/>
 <g fill="#334b61" font-family="Consolas,monospace" font-size="13" font-weight="bold" letter-spacing="3">
  <text x="396" y="22">YuTsun</text>
  <path stroke="#334b61" fill="none" d="M821 28h48m-15-13 15 13-15 13M18 15v21M8 25h21"/>
 </g>
 <g transform="translate(637 33) skewY(-6)">
  <path d="M-7-5h101v139H-7Z" fill="#375164"/>
  <path d="M-5-4h96v135H-5Z" fill="#fffbed"/>
  <path d="M1 2h84v127H1Z" fill="url(#night)" stroke="#617d9b" stroke-width="2"/>
  <circle cx="53" cy="48" r="17" fill="#fffde1"/>
  <g fill="white"><use href="#shineCut" transform="translate(24 27) scale(.38)"/><use href="#shineCut" transform="translate(69 80) scale(.24)"/><use href="#shineCut" transform="translate(34 96) scale(.3)"/></g>
  <path d="M0 0-46-21v161l46-11Z" fill="#f8c9d5" stroke="#42566b" stroke-width="2"/>
  <path d="M-5 5-39-10v62l34 5ZM-5 67l-34-3v65l34-5Z" stroke="#fff9ed" stroke-width="3" fill="none"/>
  <circle cx="-37" cy="58" r="4" fill="#f5db78" stroke="#615578"/>
 </g>
 <g transform="translate(636 164) skewY(-6)">
  <use href="#stepCut" x="0" y="0"/>
  <use href="#stepCut" x="-24" y="17"/>
  <use href="#stepCut" x="-48" y="34"/>
  <use href="#stepCut" x="-72" y="51"/>
  <use href="#stepCut" x="-96" y="68"/>
  <use href="#stepCut" x="-120" y="85"/>
 </g>
 <g transform="translate(24 19) scale(.91) rotate(-6 202 115)">
  <path fill="#41626e" opacity=".55" d="M60 62 380 58 375 160 61 165Z"/>
  <path fill="#fffcee" d="M54 56 379 53 371 156 56 159Z"/>
  <text x="61" y="144" fill="#284f58" font-family="Georgia, 'Times New Roman', serif" font-size="120" font-weight="bold" font-style="italic" letter-spacing="-7" textLength="293" lengthAdjust="spacingAndGlyphs">About</text>
 </g>
 <g transform="rotate(7 406 143)">
  <path stroke="#42577a" stroke-width="1.5" fill="#879dc8" d="M341 101 471 93 480 176 338 183Z"/>
  <path fill="url(#riso)" opacity=".65" d="M341 101 471 93 480 176 338 183Z"/>
  <text x="346" y="166" font-size="82" font-family="Arial Black,Arial,sans-serif" font-weight="900" letter-spacing="-4" fill="#fffef4" textLength="119" lengthAdjust="spacingAndGlyphs">Me</text>
 </g>
 <path fill="none" stroke="#a84d71" stroke-linecap="round" stroke-width="3.5" d="M131 198Q224 168 329 180q21 3-9 7l-79 13q91-11 153-6"/>
 <g fill="#2d5063"><use href="#shineCut" transform="translate(389 74) scale(1.1)"/><use href="#shineCut" transform="translate(410 60) scale(.47)"/></g>
 <path fill="url(#tile)" d="M739 219h182v33H739Z" transform="rotate(5 739 219)"/>
</svg>`
}
function aboutMe(){
 const s=profile.notes||{}
 const tags=(s.tags||'白日梦，魚之樂').split(/[,，、]/).map(t=>t.trim()).filter(Boolean)
 main.innerHTML=`<section class="room">
 ${aboutCollage()}
 <div class="identity">
 <div><h2>${esc(profile.nickname)}</h2><p>${esc(s.signature||signatureDefault)}</p></div>
 ${admin?link('个人空间','编辑资料'):''}</div>
 <div class="aboutBody"><p>${esc(s.bio||introDefault)}</p>
 ${personalLines(s)}<div class="aboutTags">${tags.map(t=>'<span>'+esc(t)+'</span>').join('')}</div>
 <div class="socials">${socialLinks(s)}</div></div></section>
 <section class="guest panel"><div class="bar"><b>✎ 访客留言板<small>GUESTBOOK</small></b>${admin?'<a href="#留言管理">管理留言 ('+profile.pending+')</a>':'✧'}</div>
 <form id="postcard" class="guestWrite">
 <div class="guestHead"><input name="nickname" maxlength="24" placeholder="昵称（可匿名）" aria-label="访客昵称"><fieldset aria-label="选择头像">${faces.map((a,i)=>`<label><input type="radio" name="picture" value="${i}" ${i?'':'checked'}>${face(i)}</label>`).join('')}</fieldset></div>
 <div class="guestExtras"><input name="homepage" type="url" maxlength="300" placeholder="个人主页 https://（选填）" aria-label="个人主页"><select name="sticker" aria-label="留言贴纸"><option value="">附一枚贴纸</option>${['🍓','🌷','🫧','🎀','🐚','💌'].map(v=>'<option>'+v+'</option>').join('')}</select></div>
 <input name="website"  tabindex="-1" autocomplete="off" hidden>
 <textarea name="message" required maxlength="500" aria-label="留言内容" placeholder="在水面留下一句话吧……"></textarea>
 <div class="sendRow"><small>留言经审核后公开，请勿填写隐私信息。</small><button>寄出留言 ↗</button></div><output role="status"></output>
 </form><div class="letters" aria-live="polite"></div></section>${friendLinks(s)}`

 if($('#copyQQ'))$('#copyQQ').onclick=async e=>{
  await copyValue(s.qq,'已复制 QQ 号 ♡')
 }
 const f=$('#postcard')
 f.onsubmit=async e=>{
  e.preventDefault()
  const j=Object.fromEntries(new FormData(f)),out=f.querySelector('output'),btn=f.querySelector('button')
  if(!j.message.trim()){out.textContent='写点什么再寄出吧。';return}
  btn.disabled=true
  try{
   await send('guestbook',{...j,picture:+j.picture})
   out.textContent='收到啦！站主审核通过后，留言会出现在这里。'
   f.elements.message.value='';mailSent()
  }catch(err){out.textContent=err.message}finally{btn.disabled=false}
 }
 loadLetters()
}
const faces=[
 ['小鱼','<path fill="#83cfc6" d="M2 7l5 3q7-8 14 2-7 9-14 2l-5 3Z"/><circle cx="16" cy="11" r="1"/>'],
 ['白兔','<path fill="#fff6fa" d="M6 10Q2-4 10 3l2 6 2-6q8-7 4 7a8 6 0 1 1-12 0Z"/><path d="M9 13v2m6-2v2m-4 1h2"/>'],
 ['星星','<path fill="#ffdb87" d="m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/><path d="M10 11v2m4-2v2"/>'],
 ['花朵','<path fill="#f7b2cf" d="M8 8q-1-10 6-5l2 5q9-2 5 6l-5 1q4 10-4 6l-2-4q-9 7-7-3l3-2q-8-6 2-4Z"/><circle cx="12" cy="12" r="3" fill="#fff4ad"/>'],
 ['云朵','<path d="M6 18a4 4 0 010-8Q8 0 16 7l2 4q8 3 1 7Z" fill="#fff"/><path d="M10 12v2m5-2v2"/>']
]
faces.push(['小猫','<path fill="#ffd9bc" d="M3 5l6 4h6l6-4v12l-4 3H7l-4-3Z"/><path d="M8 12v3m8-3v3m-6 1h4"/>'],['小草','<path fill="#91dca6" d="M12 19V9Q2 12 2 4q10-2 10 5Q17 2 22 4q-1 8-10 5"/><path fill="#e7ae98" d="M6 14h12l-2 7H8Z"/>'],['信封','<path fill="#faf8de" d="M2 5h20v15H2z"/><path d="M2 5l10 9L22 5"/><path fill="#ee96b7" d="M9 12h6v4H9z"/>'])
const face=i=>`<span class="guestIcon face${i}"><svg viewBox="0 0 24 24" stroke="#567282" stroke-width="1.35" stroke-linejoin="round" aria-label="${faces[i][0]}" role="img">${faces[i][1]}</svg></span>`
function guestAdmin(){
 main.innerHTML=title('留言管理','GUESTBOOK')+`<div class="actions guestTabs"><button data-queue="1">待审核</button><button data-queue="0">已公开</button>${link('About Me','查看留言板')}${link('管理','返回后台')}</div><div class="letters panel"></div>`
 $('.guestTabs').onclick=e=>{if(e.target.dataset.queue)loadLetters(e.target.dataset.queue==='1')}
 loadLetters(!!profile.pending)
}
async function loadLetters(pending=false,page=1){
 const box=$('.letters'),manage=!!$('.guestTabs')
 const key=box.dataset.job=String(Number(box.dataset.job||0)+1)
 document.querySelectorAll('[data-queue]').forEach(el=>el.classList.toggle('active',+el.dataset.queue===Number(pending)))
 box.textContent='正在收信……'
 try{
  const r=await fetch('/guestbook?pending='+Number(pending)+'&page='+page)
  if(!r.ok)throw Error()
  const data=await r.json()
  if(!box.isConnected||box.dataset.job!==key)return
  box.innerHTML=data.entries.map(g=>`<article class="letter" data-mid="${g.id}">${face(g.picture)}<div>
   ${guestCard(g,manage)}
   ${g.reply?`<div class="hostReply"><b>↳ ${esc(profile.nickname)} · 站主回复</b><p>${esc(g.reply)}</p></div>`:''}
   ${manage?`<div class="actions"><button data-act="${pending?'show':'hide'}">${pending?'审核通过并公开':'转为待审核'}</button><button data-act="edit">回复</button><button data-act="delete">删除</button></div>
   <div class="replyEdit" hidden><textarea maxlength="1000" aria-label="站主回复">${esc(g.reply)}</textarea><button data-act="reply">保存回复</button></div>`:''}</div></article>`).join('')||
   '<p class="noMail">'+(manage?(pending?'没有待审核的留言。':'还没有公开的留言。'):'还没有公开留言。')+'</p>'
  if(data.count>8)box.insertAdjacentHTML('beforeend',`<div class="actions mailPager"><button data-go="${data.page-1}" ${data.page===1?'disabled':''}>上一页</button>${data.page} / ${Math.ceil(data.count/8)}<button data-go="${data.page+1}" ${data.page*8>=data.count?'disabled':''}>下一页</button></div>`)
  box.onclick=async e=>{
   const btn=e.target.closest('button')
   if(!btn)return
   if(btn.dataset.go){await loadLetters(pending,+btn.dataset.go);box.scrollIntoView({block:'start'});return}
   const row=btn.closest('.letter'),action=btn.dataset.act,editor=row.querySelector('.replyEdit')
   if(action==='edit'){editor.hidden=!editor.hidden;if(!editor.hidden)editor.querySelector('textarea').focus();return}
   if(btn.dataset.react){
    btn.disabled=true
    try{await send('react',{id:+row.dataset.mid,icon:btn.dataset.react});await loadLetters(false,data.page)}catch(err){notice(err.message);btn.disabled=false}
    return
   }
   if(action==='delete'&&!confirm('删除这条留言及回复？'))return
   btn.disabled=true
   try{
    await send('moderate',{id:+row.dataset.mid,action,reply:editor.querySelector('textarea').value})
    if(action==='delete')notice('留言已删除','撤销',async()=>{await send('moderate',{id:+row.dataset.mid,action:'undo'});if($('.guestTabs'))await loadLetters(pending,data.page)})
    await loadLetters(pending,data.page)
   }catch(err){alert(err.message);btn.disabled=false}
  }
 }catch{box.textContent='留言暂时无法载入，请稍后刷新重试。'}
}
