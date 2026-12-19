const openIcons=[
'<path fill="#ffbbd6" d="M0 7L8 1l8 6H0Z"/><path fill="#ffe9b5" d="M2 7h12v8H2z"/><path fill="#56766c" d="M6 9h5v6H6z"/><path fill="#fff" d="M6 9l-3 1v5h3z"/>',
'<path fill="#dfc9ff" d="M1 13V2h6l2 2h5v9Z"/><path fill="#ffea94" d="M1 14l3-8h12l-3 8Z"/>',
'<path fill="#ffdae9" d="M1 3h4l3 2 3-2h4v10h-4l-3 2-3-2H1z"/><path d="M8 5v10M3 6h3m4 0h3M3 9h3m4 0h3"/>',
'<path fill="#ffe5ae" d="M1 3h14v12H1z"/><path fill="#f7b5d1" d="M1 3h14v4H1z"/><path d="M4 1v4M12 1v4M5 10l2 2 4-4"/><path fill="#fff" d="M11 15l4-4h-4Z"/>'
]
icon[4]='<path fill="#cef4f2" d="M1 3h14v11H1Z"/><path fill="#fffbdc" d="M2 5h6v7H2Z"/><path fill="#f3aacb" d="M4 6h2v2H4Zm-1 4h4v1H3Z"/><path d="M9 6h5m-5 3h4"/>'
openIcons.push('<path fill="#ffe5f1" d="M1 6 8 1l7 5v9H1Z"/><path fill="#fffdec" d="M3 3h10v9H3Z"/><path fill="#efa2bf" d="M5 6l1-1 2 1 2-1 1 1-3 3Z"/><path fill="#b6dadc" d="m1 7 7 4 7-4v8H1Z"/>')
let lastSection=null
function drawNav(section){
 const current=section==='更新'||section==='全部'?'':section
 const nav=$('nav')
 const tabsByPage={
 '随笔':[['随笔','全部随笔'],...(admin?[['编辑/随笔','写随笔']]:[])],
 '日历':[['日历/'+iso(),'今天'],['日历/'+iso(new Date(new Date().getFullYear(),new Date().getMonth()+1,1)),'下个月']]
 }
 nav.innerHTML=['','仓库','随笔','日历','About Me'].map((n,i)=>{
 const active=n===current,drawer=active&&tabsByPage[n]
 return `<a href="#${n}" class="toplink ${active?'on':''}" ${active?'aria-current="page"':''}><svg viewBox="0 0 16 16" shape-rendering="crispEdges" stroke="#375a51" fill="none">${active?openIcons[i]:icon[i]}</svg>${n||'首页'}</a>`+
 (drawer?`<div class="drawer">${drawer.map(([href,label])=>`<a href="#${href}">${label}</a>`).join('')}</div>`:'')
 }).join('')
}
document.addEventListener('pagepaint',e=>{
 const {page,section}=e.detail
 decoratePage(page,section)
 const art=main.querySelector('.shelfTabs .ink')
 main.dataset.place=art?art.getAttribute('src').split('/').pop().split('.')[0]:section||'home'
 const animate=lastSection!==null&&lastSection!==section&&section!=='管理'
 lastSection=section
 main.classList.remove('slidein');$('.directory').classList.remove('fold')
 if(animate){
 main.classList.remove('opening')
 void main.offsetWidth
 $('.directory').classList.add('fold');main.classList.add('slidein')
 }
})
document.querySelector('nav').addEventListener('click',e=>{
 const a=e.target.closest('.toplink.on'),drawer=a?.nextElementSibling
 if(!drawer?.matches('.drawer')||a.hash!==location.hash)return
 e.preventDefault()
 drawer.hidden=!drawer.hidden
 a.setAttribute('aria-expanded',String(!drawer.hidden))
 if(!drawer.hidden&&!document.documentElement.classList.contains('still'))drawer.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:220})
})
