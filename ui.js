/* ui.js: interface behaviour (theme, navigation, scroll helpers, toasts).
   Data loading, filtering, charts and the bid form live in app.js. */
const root=document.documentElement;

/* 1. Light / dark theme switch (totopBtn right). Choice is remembered in localStorage. */
const tbtn=document.getElementById('theme');
function setTheme(t,save){
  root.dataset.theme=t;
  tbtn.setAttribute('aria-pressed',t==='dark');
  tbtn.querySelector('.ic').textContent=t==='dark'?'☀':'☾';
  document.getElementById('theme-label').textContent=t==='dark'?'Light':'Dark';
  if(save){try{localStorage.setItem('bidbox-theme',t)}catch(e){}}
}
setTheme(root.dataset.theme||'light',false);
tbtn.onclick=()=>{root.classList.add('theme-anim');setTheme(root.dataset.theme==='dark'?'light':'dark',true);setTimeout(()=>root.classList.remove('theme-anim'),400)};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',e=>{let s=null;try{s=localStorage.getItem('bidbox-theme')}catch(x){}if(!s)setTheme(e.matches?'dark':'light',false)});

/* 2. Header shadow, active nav link (scroll-spy) and back-to-totopBtn button. */
const nav=document.querySelector('.nav'),totopBtn=document.getElementById('totop');
const links=[...document.querySelectorAll('.nav nav a[href^="#"]:not(.btn)')];
const secs=links.map(a=>document.querySelector(a.getAttribute('href')));
function onScroll(){
  nav.classList.toggle('scrolled',scrollY>8);
  totopBtn.classList.toggle('show',scrollY>700);
  let cur=-1;secs.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<=120)cur=i});
  links.forEach((a,i)=>a.classList.toggle('active',i===cur));
}
addEventListener('scroll',onScroll,{passive:true});onScroll();
totopBtn.onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});

/* 3. Toast message used after a bid is saved. */
let tt;window.toast=msg=>{const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3200)};
