const collections=['书架','游戏碟','模组市集'],groups=['书','游戏碟','模组'],children=['读书札记','游戏感想','跑团']
const groupOf=x=>isBook(x)?0:Math.max(groups.indexOf(x.kind),children.indexOf(x.kind))
const container=x=>isBook(x)||groups.includes(x.kind)
const articles=x=>x.kind=='随笔'||children.includes(x.kind)
const pad=n=>String(n).padStart(2,'0')
function iso(d=new Date()){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
const uploadFile=file=>new Promise((resolve,reject)=>{
 const r=new FileReader();r.onload=()=>resolve({name:file.name,data:r.result.split(',')[1]});r.onerror=reject;r.readAsDataURL(file)
})
function calendar(date){
 const today=iso()
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||isNaN(Date.parse(date))||iso(new Date(date+'T12:00:00'))!==date)date=today
 const [y,m]=date.split('-').map(Number),start=new Date(y,m-1,1),last=new Date(y,m,0).getDate(),offset=(start.getDay()+6)%7
 const entries=rows.filter(x=>x.kind=='日历'),record=entries.find(x=>x.day==date)||{}
 const diaryDays=new Map()
 for(const entry of all){
  const d=isBook(entry)?entry.meta.end:articles(entry)?entry.day:null
  if(!d?.startsWith(date.slice(0,8)))continue
  if(!diaryDays.has(d))diaryDays.set(d,[])
  diaryDays.get(d).push(entry)
 }
 const daily=diaryDays.get(date)||[]
 const essays=daily.map(entry=>entry.kind==='随笔'?`<article class="dailyEssay"><h3><span aria-hidden="true" class="diaryFlag"></span><a href="#${entry.id}">${esc(entry.title)} ↗</a></h3><div class="prose">${renderText(entry.body)}</div></article>`:posts([entry])).join('')
 let cells=Array.from('一二三四五六日',v=>'<b>'+v+'</b>').join('')+'<span></span>'.repeat(offset)
 for(let i=1;i<=last;i++){
 const d=date.slice(0,8)+pad(i),item=entries.find(x=>x.day==d)
 const count=diaryDays.get(d)?.length||0
 const flag=count?'<span class="diaryFlag" aria-hidden="true"></span>':''
 cells+=`<a href="#日历/${d}" aria-label="${d}" ${count?'title="'+count+' 条关联记录" aria-description="有 '+count+' 条关联记录"':''} class="${date===d?'chosen ':''}${d===today?'today':''}">${i}<span>${item?.meta.mood||''}</span>${item?.body?'<i></i>':''}${flag}</a>`
 }
 const editor=admin?`<form id="agenda" data-day="${date}"><div class="moods">${Array.from('😀😊🥰😎🥳😌😐🥱😴😔🥺😭😤😡😨🤔🤩😬🤒😵',v=>'<label><input type="radio" name="mood" value="'+v+'" '+(record.meta?.mood==v?'checked':'')+'><span>'+v+'</span></label>').join('')}<label><input type="radio" name="mood" value=""><span>清除心情</span></label></div>
 <textarea name="body" placeholder="日程安排，每行一项，例如 19:30 跑团">${esc(record.body)}</textarea>
 <div class="checks">${check('showMood','公开心情',record.meta?.showMood??record.pub)}${check('showPlan','公开日程',record.meta?.showPlan??record.pub)}</div>${record.id?button('versions','历史版本'):''}<div class="actions"><button>保存当天记录</button>${record.id?'<button type="button" data-del="'+record.id+'">删除记录</button>':''}</div><output></output></form>`:''
 const mood=record.meta?.mood
 const agenda=admin?'':(mood?'<div class="face">'+esc(mood)+'</div>':'')+(record.body?'<p class="text">'+esc(record.body)+'</p>':'')
 const blank=!essays&&!mood&&!record.body?'<div class="noDay">暂无公开记录</div>':''
 return title('日历','MOOD & PLANS')+`<div class="month">${link('日历/'+iso(new Date(y,m-2,1)),'‹')}<b>${y} 年 ${m} 月</b>${link('日历/'+iso(new Date(y,m,1)),'›')}${link('日历/'+today,'今天')}</div><div class="days">${cells}</div><p class="legend"><span class="diaryFlag" aria-hidden="true"></span> 有文章或读完的书　<span class="dotKey">●</span> 有日程　下划线表示今天</p>`+panel(date,'','',agenda+essays+blank+editor)
}
document.addEventListener('pagepaint',()=>{
 const f=$('#agenda')
 if(!f)return
 const day=f.dataset.day
 const current=rows.find(y=>y.kind=='日历'&&y.day===day)
 if(current)f.querySelector('[data-do=versions]').onclick=()=>revisions(current.id)
 f.onsubmit=async e=>{
 e.preventDefault()
 const info=Object.fromEntries(new FormData(f))
 try{
 await send('save',{id:rows.find(y=>y.kind=='日历'&&y.day===day)?.id,day,kind:'日历',title:day+' 心情与日程',body:info.body,meta:{mood:info.mood||'',showMood:!!info.showMood,showPlan:!!info.showPlan}})
 await render()
 notice('当天记录已保存')
 $('#agenda').scrollIntoView({block:'nearest'})
 }catch(err){f.querySelector('output').textContent=err.message}
 }
})
