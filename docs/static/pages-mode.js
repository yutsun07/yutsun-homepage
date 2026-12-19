// Read-only GitHub Pages adapter.
document.documentElement.classList.add('github-pages');
const nativeFetch=window.fetch.bind(window);
window.fetch=async function(input,options={}){const url=typeof input==='string'?input:input.url;if(url.split('?')[0].endsWith('/items'))return nativeFetch('./site-data.json');if(url.split('?')[0]==='/guestbook')return nativeFetch('./site-guestbook.json');return new Response('Static showcase only',{status:404})};
document.addEventListener('click',e=>{const lock=e.target.closest('#heart');if(lock){e.preventDefault();location.hash='About Me'}});
document.addEventListener('pagepaint',()=>{const form=document.querySelector('#postcard');if(form&&!form.dataset.staticNote){form.dataset.staticNote='1';form.innerHTML='<p class="staticNotice">这是 GitHub Pages 免费展示版，留言板仅展示，留言功能需在本机版使用。</p>'}});
