// Hàm kiểm ngữ nghĩa + kích thước, chạy TRONG trang (page.evaluate). Nguồn duy nhất, dùng cho CI và trang audit.html.
export const auditSource = String.raw`function audit(win){
  const d=win.document,W=win.innerWidth,r={sem:[],size:[]};const sr=e=>{const c=win.getComputedStyle(e);return c.clip==='rect(0px, 0px, 0px, 0px)'||(parseFloat(c.width)<=1&&parseFloat(c.height)<=1)};
  const sem=(ok,msg)=>{if(!ok)r.sem.push(msg)};
  sem(!!d.documentElement.lang,'thiếu html[lang]');
  sem(d.querySelectorAll('h1').length===1,'số h1 = '+d.querySelectorAll('h1').length+' (cần đúng 1)');
  const hs=[...d.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h=>+h.tagName[1]);let skip=0;hs.forEach((l,i)=>{if(i&&l>hs[i-1]+1)skip++});sem(skip===0,skip+' lần nhảy cấp tiêu đề (h'+hs.join(' h')+')');
  sem(d.querySelectorAll('header').length>=1,'thiếu <header>');sem(d.querySelectorAll('main').length===1,'số <main> != 1');if(!win.location.pathname.startsWith('/admin'))sem(d.querySelectorAll('footer').length>=1,'thiếu <footer>');
  const navs=[...d.querySelectorAll('nav')];sem(navs.length>=1&&navs.every(n=>n.getAttribute('aria-label')||n.getAttribute('aria-labelledby')),'<nav> thiếu tên (aria-label)');
  const secs=[...d.querySelectorAll('section')].filter(s=>!(s.getAttribute('aria-label')||s.getAttribute('aria-labelledby')));sem(secs.length===0,secs.length+' <section> không có tên');
  sem(!!d.querySelector('a[href="#main"]'),'thiếu skip link');
  const imgs=[...d.querySelectorAll('img')];sem(imgs.every(i=>i.hasAttribute('alt')&&i.getAttribute('width')&&i.getAttribute('height')),'<img> thiếu alt/width/height');
  const svgs=[...d.querySelectorAll('svg')].filter(s=>!s.closest('button,a')&&!s.hasAttribute('aria-hidden'));sem(svgs.every(s=>s.getAttribute('role')==='img'&&s.getAttribute('aria-label')),svgs.length+' svg độc lập thiếu role=img + aria-label');
  const tbl=[...d.querySelectorAll('table')];sem(tbl.every(t=>(t.querySelector('caption')||t.getAttribute('aria-label'))&&t.querySelector('th[scope]')),'<table> thiếu caption (hoặc aria-label) hoặc th[scope]');
  const ctrls=[...d.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(c=>c.getAttribute('aria-hidden')!=='true');sem(ctrls.every(c=>c.labels&&c.labels.length||c.getAttribute('aria-label')),'có ô nhập không có nhãn');
  sem([...d.querySelectorAll('a')].every(a=>a.hasAttribute('href')&&a.textContent.trim().length+(a.getAttribute('aria-label')||'').length>0),'có <a> thiếu href hoặc chữ');
  sem([...d.querySelectorAll('ul,ol')].every(l=>[...l.children].every(c=>c.tagName==='LI')),'<ul>/<ol> có con không phải <li>');
  const ids=[...d.querySelectorAll('[id]')].map(e=>e.id);sem(new Set(ids).size===ids.length,'id trùng nhau');
  // kích thước, overflow
  const de=d.documentElement;if(de.scrollWidth>W+1)r.size.push('CUỘN NGANG: scrollWidth '+de.scrollWidth+' > '+W);
  const out=[];d.querySelectorAll('body *').forEach(e=>{if(sr(e))return;const b=e.getBoundingClientRect();if(b.width===0||b.height===0)return;if(b.right>W+1||b.left<-1){let p=e.parentElement,clipped=false;while(p&&p!==d.body){const c=win.getComputedStyle(p);if(/(hidden|auto|scroll|clip)/.test(c.overflowX)){clipped=true;break}p=p.parentElement}if(!clipped)out.push(e.tagName.toLowerCase()+'.'+(e.className+'').split(' ')[0].slice(0,20)+' right='+Math.round(b.right))}});
  if(out.length)r.size.push(out.length+' phần tử tràn ngoài khung: '+out.slice(0,3).join(', '));
  const clip=[];d.querySelectorAll('body *').forEach(e=>{const c=win.getComputedStyle(e);if(/hidden|clip/.test(c.overflowX+c.overflowY)&&e.tagName!=='BODY'&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)&&win.getComputedStyle(e).textOverflow!=='ellipsis'&&!sr(e)&&!e.matches('.stage,[data-slot=card],.stage *')){clip.push(e.tagName.toLowerCase()+'.'+(e.className+'').split(' ')[0].slice(0,18))}});
  if(clip.length)r.size.push(clip.length+' phần tử bị cắt nội dung: '+clip.slice(0,3).join(', '));
  const inline=e=>e.tagName==='A'&&win.getComputedStyle(e).display==='inline'&&[...e.parentElement.childNodes].some(n=>n!==e&&n.nodeType===3&&n.textContent.trim());const small=[...d.querySelectorAll('a[href],button,input,select')].filter(e=>!sr(e)&&e.offsetParent!==null&&!inline(e)).filter(e=>{const b=e.getBoundingClientRect();return Math.min(b.width,b.height)<24&&!(e.type==='radio')});sem(small.length===0,small.length+' vùng bấm nhỏ hơn 24px (WCAG 2.5.8)');
  const tiny=[...d.querySelectorAll('a[href],button')].filter(e=>!sr(e)&&e.offsetParent!==null).filter(e=>Math.min(e.getBoundingClientRect().width,e.getBoundingClientRect().height)<44);r.note='vùng bấm < 44px (khuyến nghị chạm): '+tiny.length+'/'+d.querySelectorAll('a[href],button').length;
  return r}`
