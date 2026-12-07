/* CHIGO TECH UI core: helpers, shell (header, menus, drawers), router. */
(function(){
var $=function(s,r){return (r||document).querySelector(s);},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var M=Store.money, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
var UI=window.UI={$:$,$$:$$,esc:esc,M:M,reduced:reduced,fine:fine,views:{}};

/* ----- categories: apply admin-made subcategories and renames ----- */
UI.applyCategories=function(){
  var d=Store.D();
  (d.customSubs||[]).forEach(function(c){
    SUBS[c.slug]=[c.name,c.dept];
    COLLECTIONS[c.slug]={name:c.name,sub:true,parent:c.dept,subs:[c.slug]};
    [c.dept,'tech-accessories','computer-accessories','electronics'].forEach(function(k){
      if(k===c.dept&&COLLECTIONS[k]&&COLLECTIONS[k].subs.indexOf(c.slug)<0)COLLECTIONS[k].subs.push(c.slug);
    });
  });
  Object.keys(d.renames||{}).forEach(function(k){if(SUBS[k]){SUBS[k][0]=d.renames[k];COLLECTIONS[k].name=d.renames[k];}});
};
UI.applyCategories();
UI.depts=['stationery-office','school-essentials','tech-accessories','promotional-gifts'];

/* ----- product visuals ----- */
UI.vis=function(p,opts,label){
  opts=opts||{};
  if(p.images&&p.images[0])return '<img class="photo" src="'+esc(p.images[0])+'" alt="'+esc(p.name)+'" loading="lazy" decoding="async">';
  var col=Art.colorFor(opts.Colour||opts.Color||'',p.color);
  return Art.art(p.art,col,{label:label||p.name});
};
UI.heart='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8.3 3 5 6.4 5c2 0 3.6 1.1 4.6 2.7C12 6.1 13.600 5 15.600 5 19 5 21 8.300 19.500 11.800 17.500 16.400 12 21 12 21z" fill="currentColor"/></svg>';
UI.icon=function(n){var P={cart:'<path d="M3 4h2l2.200 11h10.600l2-8H6.400" /><circle cx="9" cy="20" r="1.500"/><circle cx="17" cy="20" r="1.500"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4.500-6 8-6s7 1.500 8 6"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',chev:'<path d="M6 9l6 6 6-6"/>',left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',truck:'<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.500" r="1.800"/><circle cx="17" cy="17.500" r="1.800"/>',shield:'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/>',ret:'<path d="M4 9h11a5 5 0 010 10H8M4 9l4-4M4 9l4 4"/>',grid:'<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/>',check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>'};
  return '<svg class="ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[n]||'')+'</svg>';};

UI.swatches=function(p){
  var v=p.variants.filter(function(x){return x.label==='Colour';})[0];
  if(v)return '<span class="dots" aria-label="'+v.options.length+' colours">'+v.options.slice(0,5).map(function(o){return '<i style="background:'+Art.colorFor(o,'#8994A8')+'" title="'+esc(o)+'"></i>';}).join('')+'</span>';
  if(p.variants.length)return '<span class="muted sm">'+p.variants[0].options.length+' options</span>';
  return '';
};
UI.card=function(p,i){
  var pc=Store.pct(p),out=p.stock<1,low=!out&&p.stock<=5,url='#/product/'+p.slug;
  var badge=out?'<span class="badge b-out">Sold out</span>':pc?'<span class="badge b-sale">-'+pc+'%</span>':low?'<span class="badge b-low">Only '+p.stock+' left</span>':'';
  var act=p.variants.length?'<a class="btn btn-sm btn-glow" href="'+url+'">Choose options</a>':out?'<button class="btn btn-sm" disabled>Out of stock</button>':'<button class="btn btn-sm btn-glow" data-add="'+p.id+'">Add to Cart</button>';
  return '<article class="card tilt'+(out?' is-out':'')+'">'+
    '<a class="card-media" href="'+url+'" aria-label="'+esc(p.name)+'"><span class="plinth"></span><span class="float" style="animation-delay:'+(-(i||0)*0.7%5)+'s">'+UI.vis(p)+'</span><span class="shadow"></span>'+badge+'</a>'+
    '<button class="wish'+(Store.wishHas(p.id)?' on':'')+'" data-wish="'+p.id+'" aria-pressed="'+Store.wishHas(p.id)+'" aria-label="Add '+esc(p.name)+' to wishlist">'+UI.heart+'</button>'+
    (Store.isAdmin()?'<button class="adm-edit" data-edit="'+p.id+'">Edit</button>':'')+'<div class="card-body glass"><div class="muted sm">'+esc((SUBS[p.sub]||[''])[0])+'</div><a class="card-title" href="'+url+'">'+esc(p.name)+'</a>'+
    '<div class="price-row"><span class="price">'+M(Store.price(p))+'</span>'+(pc?'<s class="was">'+M(p.price)+'</s>':'')+UI.swatches(p)+'</div>'+act+'</div></article>';
};
UI.grid=function(list){return '<div class="grid-products">'+list.map(UI.card).join('')+'</div>';};

/* ----- toast ----- */
var tt;UI.toast=function(m,kind){var t=$('#toast');t.textContent=m;t.className='toast show'+(kind==='err'?' err':'');clearTimeout(tt);tt=setTimeout(function(){t.className='toast';},2800);};

/* ----- meta / SEO ----- */
UI.meta=function(title,desc,ld){
  document.title=title?title+' | CHIGO TECH':'CHIGO TECH | Technology. Redefined.';
  var m=$('meta[name=description]');if(m)m.content=desc||'CHIGO TECH is a South African online store for technology accessories, stationery, school essentials and promotional gifts, with nationwide delivery.';
  var old=$('#ld');if(old)old.remove();
  if(ld){var s=document.createElement('script');s.type='application/ld+json';s.id='ld';s.textContent=JSON.stringify(ld);document.head.appendChild(s);}
};

/* ----- header ----- */
var NAV=[['Home','#/'],['All Products','#/shop'],['Stationery & Office','#/c/stationery-office'],['School Essentials','#/c/school-essentials'],['Tech & Accessories','#/c/tech-accessories'],['Promotional Gifts & Branding','#/c/promotional-gifts'],['Books & Pads','#/c/books-pads'],['Copy Paper & More','#/c/copy-paper'],['Writing & Correction','#/c/writing-correction'],['Adhesives & Tapes','#/c/adhesives-tapes-c'],['Contact Us','#/contact']];
function megaHtml(){
  return UI.depts.map(function(k){var c=COLLECTIONS[k];
    return '<div class="mega-col"><a class="mega-h" href="#/c/'+k+'">'+esc(c.short||c.name)+'</a><ul>'+c.subs.map(function(s){return '<li><a href="#/c/'+s+'">'+esc(COLLECTIONS[s].name)+'</a></li>';}).join('')+'</ul></div>';}).join('');
}
UI.renderShell=function(){
  var u=Store.me(),n=Store.cartCount(),w=Store.D().wishlist.length;
  $('#cart-count').textContent=n;$('#cart-count').hidden=!n;
  $('#wish-count').textContent=w;$('#wish-count').hidden=!w;
  $('#acct-label').textContent=u?u.name.split(' ')[0]:'Account';
  $('#mega-inner').innerHTML=megaHtml();
  $('#subnav').innerHTML=NAV.map(function(x){return '<a href="'+x[1]+'" data-nav="'+x[1]+'">'+esc(x[0])+'</a>';}).join('');
  $('#drawer-nav').innerHTML=NAV.slice(0,2).map(function(x){return '<a href="'+x[1]+'">'+esc(x[0])+'</a>';}).join('')+
    UI.depts.map(function(k){var c=COLLECTIONS[k];return '<details><summary>'+esc(c.short||c.name)+UI.icon('chev')+'</summary><a href="#/c/'+k+'">All '+esc(c.short||c.name)+'</a>'+c.subs.map(function(s){return '<a href="#/c/'+s+'">'+esc(COLLECTIONS[s].name)+'</a>';}).join('')+'</details>';}).join('')+
    NAV.slice(6).map(function(x){return '<a href="'+x[1]+'">'+esc(x[0])+'</a>';}).join('')+'<a href="#/wishlist">Wishlist</a><a href="#/account">'+(u?'My account':'Log in or register')+'</a>';
  var S=Store.settings(),wa=S.whatsapp?'https://wa.me/'+S.whatsapp:'https://wa.me/';
  $$('[data-wa]').forEach(function(a){a.href=wa+'?text='+encodeURIComponent('Hi CHIGO TECH, I need help with an order.');});
  $('#yr').textContent=new Date().getFullYear();
  $('#free-ship').textContent=M(S.freeShippingOver);
  var dc=Store.D().discounts.filter(function(x){return x.active&&x.type==='percent';})[0];
  $('#announce-txt').innerHTML='Nationwide delivery across South Africa. Free standard delivery over '+M(S.freeShippingOver)+'.'+(dc?' Use code <b>'+esc(dc.code)+'</b> for '+dc.value+'% off.':'');
  UI.renderCart();if(UI.adminBar)UI.adminBar();
};
UI.markNav=function(){var h=location.hash||'#/';$$('#subnav a').forEach(function(a){a.classList.toggle('on',a.dataset.nav===h.split('?')[0]);});};

/* ----- drawers and overlays ----- */
var lastFocus;
UI.open=function(id){lastFocus=document.activeElement;var el=$('#'+id);el.hidden=false;requestAnimationFrame(function(){el.classList.add('open');});document.body.classList.add('lock');var f=$('input,button,a',el);if(f)setTimeout(function(){f.focus();},60);$('#scrim').hidden=false;};
UI.close=function(){$$('.overlay.open,.drawer.open').forEach(function(el){el.classList.remove('open');setTimeout(function(){el.hidden=true;},220);});document.body.classList.remove('lock');$('#scrim').hidden=true;$('#mega').classList.remove('open');$('#mega-btn').setAttribute('aria-expanded','false');if(lastFocus&&lastFocus.focus)lastFocus.focus();};

UI.renderCart=function(){
  var t=Store.totals(),S=Store.settings(),box=$('#cart-body');
  if(!t.lines.length){box.innerHTML='<div class="empty"><p>Your cart is empty.</p><a class="btn btn-glow" href="#/shop" data-close>Explore products</a></div>';$('#cart-foot').hidden=true;return;}
  var left=Math.max(0,S.freeShippingOver-t.sub),prog=Math.min(100,t.sub/S.freeShippingOver*100);
  box.innerHTML='<div class="ship-meter"><p>'+(left>0?'Add <b>'+M(left)+'</b> for free standard delivery':'You have free standard delivery')+'</p><div class="bar"><i style="width:'+prog+'%"></i></div></div>'+
    t.lines.map(function(l){return '<div class="cl"><a class="cl-img" href="#/product/'+l.p.slug+'" data-close>'+UI.vis(l.p,l.opts)+'</a><div class="cl-main"><a href="#/product/'+l.p.slug+'" data-close class="cl-name">'+esc(l.p.name)+'</a>'+
      (Object.keys(l.opts).length?'<div class="muted sm">'+Object.keys(l.opts).map(function(k){return esc(k)+': '+esc(l.opts[k]);}).join(', ')+'</div>':'')+
      '<div class="cl-row"><div class="qty" role="group" aria-label="Quantity"><button data-q="'+esc(l.key)+'" data-d="-1" aria-label="Decrease">&minus;</button><span>'+l.qty+'</span><button data-q="'+esc(l.key)+'" data-d="1" aria-label="Increase">+</button></div><b>'+M(l.total)+'</b></div></div><button class="x" data-rm="'+esc(l.key)+'" aria-label="Remove '+esc(l.p.name)+'">'+UI.icon('close')+'</button></div>';}).join('');
  $('#cart-foot').hidden=false;
  $('#cart-sub').textContent=M(t.sub);
};

/* ----- tilt, parallax, reveal ----- */
UI.bindMotion=function(){
  if(!UI.fine||reduced)return;
  var raf=0;
  document.addEventListener('pointermove',function(e){
    var t=e.target.closest&&e.target.closest('.tilt');
    if(!t)return;
    if(raf)return;raf=requestAnimationFrame(function(){raf=0;var r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      t.style.setProperty('--ry',(x*10).toFixed(2)+'deg');t.style.setProperty('--rx',(-y*10).toFixed(2)+'deg');t.style.setProperty('--mx',(x+.5)*100+'%');t.style.setProperty('--my',(y+.5)*100+'%');});
  },{passive:true});
  document.addEventListener('pointerout',function(e){var t=e.target.closest&&e.target.closest('.tilt');if(t&&!t.contains(e.relatedTarget)){t.style.setProperty('--rx','0deg');t.style.setProperty('--ry','0deg');}});
};
var io;UI.reveal=function(){
  var els=$$('[data-reveal]:not(.in)');
  if(!('IntersectionObserver' in window)||reduced){els.forEach(function(e){e.classList.add('in');});return;}
  io=io||new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}});},{rootMargin:'0px 0px -8% 0px',threshold:.08});
  els.forEach(function(e){io.observe(e);});
};
UI.heroParallax=function(){
  var h=$('.hero');if(!h||!UI.fine||reduced)return;
  var raf=0;h.addEventListener('pointermove',function(e){if(raf)return;raf=requestAnimationFrame(function(){raf=0;var r=h.getBoundingClientRect();h.style.setProperty('--px',((e.clientX-r.left)/r.width-.5).toFixed(3));h.style.setProperty('--py',((e.clientY-r.top)/r.height-.5).toFixed(3));});},{passive:true});
};

/* ----- router ----- */
UI.parse=function(){var h=(location.hash||'#/').slice(1)||'/',i=h.indexOf('?'),path=i<0?h:h.slice(0,i),q={};
  if(i>-1)h.slice(i+1).split('&').forEach(function(kv){var p=kv.split('=');if(p[0])q[decodeURIComponent(p[0])]=decodeURIComponent((p[1]||'').replace(/\+/g,' '));});
  return {path:path,q:q};};
UI.qs=function(o){return Object.keys(o).filter(function(k){return o[k]!==''&&o[k]!=null&&o[k]!==false;}).map(function(k){return encodeURIComponent(k)+'='+encodeURIComponent(o[k]);}).join('&');};
var routes=[];UI.route=function(re,fn){routes.push([re,fn]);};
UI.render=function(){
  var r=UI.parse(),app=$('#app'),m;
  UI.close();
  for(var i=0;i<routes.length;i++){m=r.path.match(routes[i][0]);if(m){var out=routes[i][1](m,r.q);if(typeof out==='string')app.innerHTML=out;break;}}
  if(!m){app.innerHTML='<section class="wrap narrow center page"><h1>Page not found</h1><p class="muted">That page does not exist. Try the shop or search for what you need.</p><a class="btn btn-glow" href="#/shop">Go to shop</a></section>';UI.meta('Page not found');}
  app.classList.remove('enter');void app.offsetWidth;app.classList.add('enter');
  window.scrollTo(0,0);UI.markNav();UI.reveal();UI.heroParallax();
  if(UI.after){var f=UI.after;UI.after=null;f();}
};
UI.rerender=function(){var y=window.scrollY;var r=UI.parse();UI.render();window.scrollTo(0,y);};

/* ----- global clicks ----- */
document.addEventListener('click',function(e){
  var t=e.target,a;
  if((a=t.closest('[data-add]'))){var res=Store.cartAdd(a.dataset.add,{},1);UI.toast(res.msg,res.ok?'':'err');if(res.ok){var b=$('#cart-btn');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');}return;}
  if((a=t.closest('[data-wish]'))){var on=Store.wishToggle(a.dataset.wish);a.classList.toggle('on',on);a.setAttribute('aria-pressed',on);UI.toast(on?'Saved to wishlist.':'Removed from wishlist.');if(UI.parse().path==='/wishlist')UI.render();return;}
  if((a=t.closest('[data-q]'))){var l=Store.cartLines().filter(function(x){return x.key===a.dataset.q;})[0];if(l){var r=Store.cartSet(a.dataset.q,l.qty+(+a.dataset.d));if(r&&r.msg)UI.toast(r.msg,'err');}return;}
  if((a=t.closest('[data-rm]'))){Store.cartSet(a.dataset.rm,0);return;}
  if(t.closest('#cart-btn')){UI.open('cart');return;}
  if(t.closest('#search-btn')){UI.open('search');return;}
  if(t.closest('#menu-btn')){UI.open('drawer');return;}
  if(t.closest('#mega-btn')){var mg=$('#mega'),o=!mg.classList.contains('open');mg.classList.toggle('open',o);$('#mega-btn').setAttribute('aria-expanded',o);return;}
  if(t.closest('[data-close]')||t.id==='scrim'){UI.close();return;}
  if(t.closest('#mega a')){$('#mega').classList.remove('open');return;}
  if(!t.closest('#mega')&&!t.closest('#mega-btn'))$('#mega').classList.remove('open');
  if((a=t.closest('[data-scroll]'))){var sc=$(a.dataset.scroll);if(sc)sc.scrollBy({left:(+a.dataset.dir)*sc.clientWidth*.8,behavior:'smooth'});return;}
  if((a=t.closest('[data-jump]'))){e.preventDefault();var j=$(a.dataset.jump);if(j)j.scrollIntoView({behavior:reduced?'auto':'smooth'});}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape')UI.close();});
/* search overlay */
document.addEventListener('input',function(e){
  if(e.target.id!=='search-input')return;
  var q=e.target.value,box=$('#search-res');
  if(q.trim().length<2){box.innerHTML='<p class="muted pad">Type at least 2 letters. Try "headphones", "pens" or "bottle".</p>';return;}
  var r=Store.search(q);
  box.innerHTML=r.length?r.slice(0,6).map(function(p){return '<a class="sr" href="#/product/'+p.slug+'" data-close><span class="sr-img">'+UI.vis(p)+'</span><span><b>'+esc(p.name)+'</b><span class="muted sm">'+esc(SUBS[p.sub][0])+'</span></span><span class="price">'+M(Store.price(p))+'</span></a>';}).join('')+'<a class="btn btn-glow wide" href="#/shop?q='+encodeURIComponent(q)+'" data-close>See all '+r.length+' result'+(r.length>1?'s':'')+'</a>':'<p class="muted pad">No products match "'+esc(q)+'". Check the spelling or browse the categories.</p>';
});
document.addEventListener('submit',function(e){
  if(e.target.id==='search-form'){e.preventDefault();var q=$('#search-input').value.trim();UI.close();location.hash='#/shop?q='+encodeURIComponent(q);}
});
window.addEventListener('hashchange',function(){UI.render();});
Store.on(function(){UI.renderShell();});
UI.start=function(){UI.renderShell();UI.bindMotion();UI.render();};
})();
