// Owner tools
let cabinetFilter='全部',cabinetQuery='',cabinetSort='添加顺序'
function cabinet(){
 const create=['随笔','书','读书札记','游戏碟','游戏感想','模组','跑团'].map((k,i)=>add(k,['写随笔','添加书籍','写札记','添加游戏','写游戏感想','添加模组','记录跑团'][i])).join('')
 return title('写作后台','FILE MANAGER')+`<div class="actions adminTop"><details id="newMenu"><summary class="btn">＋ 新建 ▾</summary><div>${create}${link('日历','心情与日程')}</div></details>
 ${link('设置','网站设置')}${spaceLinks()}<button id="exit">退出登录</button></div>
 <div class="cabinet"><div class="cabSide">${['全部','随笔','书籍','读书札记','游戏碟','游戏感想','模组','跑团','日历','草稿箱','回收站'].map(k=>'<button data-folder="'+k+'">'+k+'</button>').join('')}</div>
 <div><div class="cabTools"><input type="search" placeholder="查找文件…" aria-label="后台搜索" value="${esc(cabinetQuery)}"><select aria-label="排序">${['添加顺序','日期','标题','公开状态'].map(k=>'<option '+(cabinetSort===k?'selected':'')+'>'+k+'</option>').join('')}</select></div><div class="fileRows"></div></div></div>`
}
function bindCabinet(){
 const find=$('.cabTools input'),sort=$('.cabTools select')
 function refresh(){
  $('.cabSide').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.folder===cabinetFilter))
  const bin=cabinetFilter==='回收站',draft=cabinetFilter==='草稿箱'
  const q=cabinetQuery.toLowerCase()
  const items=(bin?rubbish:rows).filter(x=>(bin||cabinetFilter==='全部'||(draft?!x.pub:cabinetFilter===(isBook(x)?'书籍':x.kind)))&&searchText(x).toLowerCase().includes(q))
  if(cabinetSort!=='添加顺序')items.sort((a,b)=>cabinetSort==='标题'?a.title.localeCompare(b.title,'zh'):cabinetSort==='日期'?b.day.localeCompare(a.day):a.pub-b.pub)
  const cache=draft?draftIndex.filter(d=>(d.title||d.slot).toLowerCase().includes(q)).map(d=>`<div class="file"><a href="#编辑/${esc(d.slot)}">${esc(d.title||d.slot)} <small>自动暂存 · ${stampTime(d.stamp)}</small></a><button data-forget="${esc(d.slot)}">丢弃</button></div>`).join(''):''
  const html=items.map(x=>`<div class="file"><div>${badge(x.kind)} ${bin?esc(x.title):'<a href="#'+(x.kind==='日历'?'日历/'+x.day:'编辑/'+x.id)+'">'+esc(x.title)+' ✎</a>'}
  <small>${bin?'删除于 '+stampTime(x.removed):esc(x.day)+(x.pub?'　公开':'　仅自己')}</small></div>${bin?'<button data-restore-file="'+x.id+'">恢复</button>':'<button data-del="'+x.id+'">删除</button>'}</div>`).join('')
  $('.fileRows').innerHTML=(bin?'<small>移入 30 天后自动清理。恢复时沿用原可见范围。</small>':'')+(cache+html||'<p>这里还没有文件。</p>')
 }
 find.oninput=()=>{cabinetQuery=find.value;refresh()}
 sort.onchange=()=>{cabinetSort=sort.value;refresh()}
 $('.cabinet').onclick=async e=>{
  const d=e.target.dataset
  if(d.folder){cabinetFilter=d.folder;refresh()}
  try{
   if(d.restoreFile)await restoreRecord(+d.restoreFile)
   if(d.forget&&confirm('丢弃这份自动暂存？现有文章不会改变。')){
    await send('draft',{slot:d.forget,discard:true});await render()
   }
  }catch(err){notice(err.message)}
 }
 refresh()
}
async function revisions(id){
 try{
  const data=await send('versions',{id})
  const d=pop('历史版本',data.entries.map(v=>`<div class="file"><div>${esc(v.title)}<small>${stampTime(v.stamp)} · ${v.pub?'公开':'仅自己'}</small></div><button data-rev="${v.num}">恢复</button></div>`).join('')||'保存新的修改后，旧版本将显示在这里。')
  d.querySelector('.inside').onclick=async e=>{
   if(!e.target.dataset.rev||!confirm('恢复这个版本，包括当时的公开范围？当前版本也会保存在历史里。'))return
   try{await send('versions',{id,version:+e.target.dataset.rev});d.close();await render();notice('版本已恢复')}catch(err){alert(err.message)}
  }
 }catch(err){notice(err.message)}
}
main.addEventListener('click',e=>{
 if(e.target.dataset.do==='revisions')revisions(+location.hash.slice(1))
})
function metaEditor(x){
 const m=x.meta
 const entry=([k,label])=>{
  const choices=k==='role'?['KP','PL','其他']:k==='state'?(x.kind==='游戏碟'?gameStates:moduleStates):null
  const box=choices?'<select name="'+k+'"><option value="">未设置</option>'+choices.map(c=>'<option '+(m[k]===c?'selected':'')+'>'+c+'</option>').join('')+'</select>':
  ['rounds','quotes','card'].includes(k)?'<textarea name="'+k+'" rows="3">'+esc(m[k])+'</textarea>'+(k==='card'?button('card','＋ 角色卡图片'):''):
  `<input name="${k}" ${k==='rating'?'type="number" min="0" max="10" step=".1" placeholder="0–10"':k==='start'||k==='end'?'type="date"':''} value="${esc(m[k])}">`
  return '<label>'+label+box+'</label>'
 }
 return '<div class="metaFields">'+Object.entries({...fieldsFor(x),tags:'标签（逗号分隔）'}).map(entry).join('')+'</div>'
}
function editor(id,parent){
 const existing=byId(id)
 const x=existing||{kind:id==='书'?'在读':id,meta:{},body:'',title:'',day:iso()}
 const k=x.kind,book=isBook(x),box=container(x),run=k==='跑团',m=x.meta,idx=children.indexOf(k)
 if(k==='日历'){location.hash='日历/'+x.day;return}
 if(!box&&!articles(x))return title('找不到该条目','404')+link('管理','返回后台')
 const opts=all.filter(r=>container(r)&&groupOf(r)===idx)
 if(idx>=0&&!opts.length)return title(k,'NEW')+'请先'+add(groups[idx],'添加'+['书籍','游戏','模组'][idx])
 const refs=all.filter(r=>container(r)&&r.id!==x.id)
 const slot=String(id)+(parent?'/'+parent:'')
 const linking=idx>=0?'<select required name="parent" aria-label="所属条目"><option value="">选择所属'+collections[idx]+'条目</option>'+opts.map(r=>'<option value="'+r.id+'" '+(r.id==(x.parent||parent)?'selected':'')+'>'+esc(r.title)+'</option>').join('')+'</select>':''
 main.innerHTML=title((x.id?'编辑':'新增')+(book?'书籍':k),'WRITE.EXE')+`<form id="write16" class="paperForm">
 <div class="writeStatus"><span id="draftState" role="status">输入后自动暂存</span>${x.id?link(x.id,'查看当前版本'):''}</div>
 ${linking}<input name="title" maxlength="250" placeholder="${run?'场次名称（留空自动命名）':box?'名称':'标题'}" value="${esc(x.title)}" ${run?'':'required'}>
 ${book?'<select name="kind" aria-label="阅读状态">'+states.map(c=>'<option '+(c===k?'selected':'')+'>'+c+'</option>').join('')+'</select>':'<label>日期 <input type="date" name="day" required value="'+esc(x.day||iso())+'"></label>'}
 ${box?'<label>封面图片<input type="file" id="cover" accept="image/jpeg,image/png,image/webp"></label><img class="coverMini" '+(x.cover?'src="'+x.cover+'"':'hidden')+' alt="封面预览">':''}
 ${run?`<div class="metaFields"><label>开团时间<input type="time" name="time" required value="${esc(m.time)}"></label><label>时长（分钟）<input type="number" name="minutes" min="1" max="99999" required value="${esc(m.minutes)}"></label></div><input name="people" required placeholder="参与人员" value="${esc(m.people)}">`:''}
 ${metaEditor(x)}
 ${k==='游戏碟'?`<div>游戏截图　${button('fmt7','＋ 添加截图')}</div><div class="gameShots"></div><input type="hidden" name="body" value="${esc(x.body).replaceAll('\n','&#10;')}">`:`
 <input name="summary" maxlength="240" placeholder="自定义摘要（可选）" value="${esc(m.summary)}">
 <div class="editTools">${['粗体','斜体','删除线','引用','链接','分割线','剧透','＋ 图片'].map((v,i)=>button('fmt'+i,v)).join('')}</div>
 <textarea name="body" aria-label="正文" placeholder="${box?'简介（选填）':run?'跑团感想':'从这里开始写……'}">${esc(x.body)}</textarea>
 <small id="wordCount"></small>`}
 ${!box&&refs.length?'<details class="related"><summary>关联书籍、游戏或模组</summary><div class="checks">'+refs.map(r=>check('ref_'+r.id,esc(r.title),m.refs?.includes(r.id))).join('')+'</div></details>':''}
 ${run?`<label>跑团 Log<textarea name="log">${esc(m.log)}</textarea></label><label>日志附件（限 4 MB）<input type="file" id="attachment" accept=".txt,.log,.md,.json,.pdf,.docx,.html,.zip"></label><small id="fileLabel"></small>${x.filename?check('removeFile','移除原附件 '+esc(x.filename),false):''}
 <div class="checks">${check('visible','公开场次、标题、时间和时长',x.pub)}${check('showPeople','人员',m.showPeople??x.pub)}${check('showText','感想、摘要与关联',m.showText??x.pub)}${check('showLog','Log 和附件',m.showLog??x.pub)}</div><small>只有勾选公开场次后，其余勾选项才会公开。</small>`:''}
 <div class="actions">${button('preview','预览')}<button value="public">${run?'保存记录':'公开发布'}</button>${box||run?'':'<button value="draft" formnovalidate>保存为草稿</button>'}${link(x.parent||parent||'管理','返回')}</div><output></output></form>`
 bindEditor(x,slot)
}
let pendingSave=Promise.resolve()
function bindEditor(x,slot){
 const f=$('#write16'),body=f.elements.body,status=$('#draftState'),info=f.querySelector('output')
 let dirty=false,timer,cover,upload,ended=false,working=0,serial=0
 const game=x.kind==='游戏碟'
 function count(){
  if(!game)return $('#wordCount').textContent=Array.from(body.value.replace(/\s/g,'')).length+' 字'
  const shots=body.value.split('\n').map(s=>s.trim()).filter(s=>/^!\[[^\]]*\]\(\/media\/[a-f0-9]{32}\.jpg(?:#\w+)?\)$/.test(s))
  body.value=shots.join('\n')
  const grid=f.querySelector('.gameShots')
  grid.innerHTML=shots.map((line,i)=>'<button type="button" data-shot="'+i+'"><img src="'+esc(line.split('](').pop().slice(0,-1))+'" alt="">移除截图 ×</button>').join('')
  grid.onclick=e=>{
   const b=e.target.closest('[data-shot]')
   if(!b)return
   shots.splice(+b.dataset.shot,1);body.value=shots.join('\n');changed()
  }
 }
 function data(){return {values:Object.fromEntries(new FormData(f)),title:f.elements.title.value,cover,upload}}
 function queue(){
  clearTimeout(timer)
  if(ended||!dirty)return pendingSave
  const j=data(),seq=serial
  pendingSave=pendingSave.then(()=>send('draft',{slot,data:j})).then(()=>{
   if(serial===seq){dirty=false;status.textContent='已自动暂存 · '+new Date().toLocaleTimeString('zh-CN')}
  }).catch(()=>{status.textContent='暂存失败，请手动保存'})
  return pendingSave
 }
 function changed(){
  dirty=true;serial++;count();status.textContent='暂存中…';clearTimeout(timer)
  timer=setTimeout(queue,850)
 }
 writing={flush:queue,get unsaved(){return dirty||working}}
 f.oninput=changed
 const cached=draftIndex.find(d=>d.slot===slot)
 if(cached){
  status.innerHTML='有上次暂存　'+button('recover','恢复暂存')+button('discard','丢弃')
 }
 function displayFiles(){
  if(cover){$('.coverMini').src=cover;$('.coverMini').hidden=false}
  if(upload)$('#fileLabel').textContent=upload.name
 }
 async function loadFile(input,isCover){
  const file=input.files[0];if(!file)return
  working++
  try{
   if(!isCover&&file.size>4000000)throw Error('附件不能超过 4 MB')
   if(isCover)cover=await compress(file,1500)
   else upload=await uploadFile(file)
   displayFiles();changed()
  }catch(err){info.textContent=err.message;input.value=''}finally{working--}
 }
 if($('#cover'))$('#cover').onchange=e=>loadFile(e.target,true)
 if($('#attachment'))$('#attachment').onchange=e=>loadFile(e.target,false)
 const insert=(field,value)=>{field.setRangeText(value,field.selectionStart,field.selectionEnd,'end');field.focus();changed()}
 f.onclick=async e=>{
  const action=e.target.dataset.do
  if(!action)return
  try{
   if(action==='recover'){
    const {data:j}=await send('draft',{slot})
    if(!j)return notice('暂存内容不存在')
    for(const el of f.elements)if(el.name){
     if(el.type==='checkbox')el.checked=!!j.values[el.name]
     else if(el.name in j.values)el.value=j.values[el.name]
    }
    cover=j.cover;upload=j.upload;displayFiles();count();status.textContent='已恢复暂存，尚未发布'
   }else if(action==='discard'&&confirm('丢弃上一次自动暂存？')){
    await send('draft',{slot,discard:true});status.textContent='已丢弃暂存'
   }else if(action==='preview'){
    const v=data().values
    const preview={...x,meta:v}
    pop('发布前预览',`<article class="sheet16"><h2>${esc(v.title||'无标题')}</h2>${cover||x.cover?'<img class="cover" src="'+esc(cover||x.cover)+'" alt="封面">':''}${factList(preview)}${x.kind==='跑团'&&!v.visible?'<p>仅自己可见</p>':''}${v.showPeople?'<p>'+esc(v.people)+'</p>':''}<div class="prose">${renderText(v.visible&&!v.showText?'':v.body)}</div>${v.showLog?'<pre class="log">'+esc(v.log)+'</pre>':''}</article>`)
   }else if(action==='fmt7'||action==='card'){
    const field=action==='card'?f.elements.card:body
    const d=pop('插入图片',`<form id="photos16"><input type="file" accept="image/jpeg,image/png,image/webp" multiple required><select aria-label="图片样式">${['普通插图','拍立得','胶片','胶带','多图拼贴','复古窗口'].map((v,i)=>'<option value="'+['plain','polaroid','film','tape','collage','window'][i]+'">'+v+'</option>').join('')}</select><input name="caption" placeholder="图片说明（可选）"><button>插入选中图片</button><output></output></form>`)
    const photoForm=$('#photos16')
    photoForm.onsubmit=async ev=>{
     ev.preventDefault()
     const submit=photoForm.querySelector('button')
     submit.disabled=true;working++
     try{
      const lines=[]
      for(const file of photoForm.querySelector('[type=file]').files){
       const r=await send('photo',{data:await compress(file,1800)})
       lines.push('!['+photoForm.elements.caption.value.replace(/[\[\]]/g,'')+']('+r.url+'#'+photoForm.querySelector('select').value+')')
      }
      d.close()
      if(game){body.value+='\n'+lines.join('\n');changed()}
      else insert(field,'\n'+lines.join('\n')+'\n')
     }catch(err){photoForm.querySelector('output').textContent=err.message}finally{working--;submit.disabled=false}
    }
   }else if(action.startsWith('fmt')){
    const text=body.value.slice(body.selectionStart,body.selectionEnd)||'文字'
    let url=''
    if(action==='fmt4'){
     url=prompt('输入完整链接','https://')
     if(!url)return
     if(!/^https?:\/\/[^\s)]+$/.test(url))return notice('请输入完整网页链接')
    }
    insert(body,['**'+text+'**','*'+text+'*','~~'+text+'~~','\n> '+text.replaceAll('\n','\n> ')+'\n','['+text+']('+url+')','\n---\n','\n:::剧透\n'+text+'\n:::\n'][+action.slice(3)])
   }
  }catch(err){notice(err.message)}
 }
 f.onsubmit=async e=>{
  e.preventDefault()
  if(working)return notice('图片或附件仍在处理中')
  const v=data().values,k=v.kind||x.kind,run=k==='跑团'
  if(!v.title.trim()&&!run)return notice('请填写标题')
  if(!v.body.trim()&&!run&&!container(x)&&e.submitter?.value!=='draft')return notice('请填写正文')
  if(v.start&&v.end&&v.start>v.end)return notice('结束日期不能早于开始日期')
  const m={summary:v.summary,tags:v.tags,refs:Object.keys(v).filter(k=>k.startsWith('ref_')).map(k=>+k.slice(4))}
  for(const key in fieldsFor(x))m[key]=v[key]
  if(run)Object.assign(m,{people:v.people,minutes:v.minutes,time:v.time,log:v.log,showPeople:!!v.showPeople,showText:!!v.showText,showLog:!!v.showLog})
  const j={slot,id:x.id,kind:k,day:v.day||x.day||iso(),parent:+v.parent||null,title:v.title.trim()||v.day+' '+v.time+' 跑团',body:v.body,meta:m,pub:run?!!v.visible:e.submitter?.value!=='draft',cover,upload,removeFile:!!v.removeFile}
  f.inert=true
  try{
   clearTimeout(timer);await pendingSave
   const result=await send('save',j)
   ended=true;dirty=false;writing=null
   if(container(x))addedId=result.id
   notice(j.pub?'已公开保存 ♡':'已保存，仅自己可见')
   location.hash=result.id
  }catch(err){info.textContent=err.message;f.inert=false;queue()}
 }
 count()
}
window.addEventListener('beforeunload',e=>{if(writing?.unsaved){e.preventDefault();e.returnValue=''}})
document.addEventListener('visibilitychange',()=>{if(document.hidden)writing?.flush()})

