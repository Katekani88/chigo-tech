/* CHIGO TECH storefront views. */
(function(){
var $=UI.$,$$=UI.$$,esc=UI.esc,M=UI.M,R=UI.route;
var PROV=['Eastern Cape','Free State','Gauteng','KwaZulu-Natal','Limpopo','Mpumalanga','Northern Cape','North West','Western Cape'];
function byArt(t){return Store.products().filter(function(p){return p.art===t&&p.stock>0;})[0];}
function bySub(s,n){return Store.products().filter(function(p){return p.sub===s;}).slice(0,n||99);}
function nameOf(k){var c=COLLECTIONS[k];return c?(c.short||c.name):k;}
function countIn(k){return Store.inCollection(k).length;}
function scene(types){return '<span class="scene">'+types.map(function(t,i){var col={headphones:'#247BFF',webcam:'#00D5FF',powerbank:'#247BFF',stapler:'#247BFF',pen:'#00D5FF',calculator:'#247BFF',exercisebook:'#247BFF',backpack:'#00D5FF',pencilcase:'#247BFF',bottle:'#247BFF',mug:'#F4F7FF',notebook:'#00D5FF',keyboard:'#00D5FF',mouse:'#247BFF',stand:'#8994A8',mic:'#00D5FF',charger:'#F4F7FF'}[t]||'#247BFF';return '<span class="sc sc'+i+'">'+Art.art(t,col,{label:''})+'</span>';}).join('')+'</span>';}
function sec(id,cls,inner){return '<section'+(id?' id="'+id+'"':'')+' class="sec '+(cls||'')+'" data-reveal>'+inner+'</section>';}
function head(t,sub,link){return '<div class="sec-head"><div><h2>'+t+'</h2>'+(sub?'<p class="muted">'+sub+'</p>':'')+'</div>'+(link||'')+'</div>';}

/* ===== HOME ===== */
R(/^\/$/,function(){
  UI.meta('');
  var items=[['headphones','P1001','h-a'],['webcam','P1005','h-b'],['mic','P1003','h-c'],['powerbank','P1017','h-d'],['bottle','P1042','h-e']];
  var stage=items.map(function(it,i){var p=Store.product(it[1])||byArt(it[0]);return '<a class="fl '+it[2]+'" href="#/product/'+(p?p.slug:'')+'" aria-label="'+esc(p?p.name:it[0])+'"><span class="fl-in" style="animation-delay:'+(-i*1.3)+'s">'+Art.art(it[0],{headphones:'#247BFF',webcam:'#00D5FF',mic:'#00D5FF',powerbank:'#247BFF',bottle:'#247BFF'}[it[0]],{label:''})+'</span><span class="fl-shadow"></span></a>';}).join('');
  var specials=Store.products().filter(function(p){return Store.pct(p)>0;}).sort(function(a,b){return Store.pct(b)-Store.pct(a);}).slice(0,12);
  var promo=Store.inCollection('promotional-gifts').slice(0,4);
  var tiles=['tech-accessories','stationery-office','school-essentials','promotional-gifts','computer-accessories','electronics'];
  var feat=[['wireless-microphones','mic','Be heard clearly','Wireless lapel and handheld kits for presentations, classrooms and content.','Shop microphones','#00D5FF'],['headphones','headphones','Focus on demand','Noise-cancelling and wired headsets for deep work and long calls.','Shop headphones','#247BFF'],['webcams','webcam','Look sharp on every call','1080p and 4K webcams, with stands and desk gear to match.','Shop webcams','#00D5FF']];
  return '<section class="hero"><div class="hero-bg" aria-hidden="true"><i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i><div class="floor"></div></div><div class="wrap hero-grid"><div class="hero-copy"><h1 class="hero-h"><span>TECHNOLOGY.</span><span>REDEFINED.</span></h1><p class="lead">Discover smarter technology, everyday essentials and innovative accessories at CHIGO TECH.</p><div class="cta"><a class="btn btn-glow btn-lg" href="#/shop">Explore Products</a><a class="btn btn-ghost btn-lg" href="#browse" data-jump="#browse">Browse Categories</a></div></div><div class="stage">'+stage+'</div></div></section>'+
  '<section class="trust wrap"><div>'+UI.icon('truck')+'<p><b>Nationwide delivery</b><span>Courier to every province</span></p></div><div>'+UI.icon('shield')+'<p><b>Secure checkout</b><span>Pay by card or instant EFT with PayFast</span></p></div><div>'+UI.icon('ret')+'<p><b>Easy returns</b><span>Simple, clearly explained policy</span></p></div><div>'+UI.icon('chat')+'<p><b>WhatsApp support</b><span>Real people, quick answers</span></p></div></section>'+
  sec('browse','wrap',head('Browse categories','Open a department to jump straight to what you need.')+'<div class="acc">'+UI.depts.map(function(k,i){var c=COLLECTIONS[k];return '<details'+(i===0?' open':'')+'><summary><span>'+esc(c.short||c.name)+'</span><em>'+countIn(k)+' products</em>'+UI.icon('chev')+'</summary><div class="chips"><a class="chip chip-all" href="#/c/'+k+'">View all</a>'+c.subs.map(function(s){return '<a class="chip" href="#/c/'+s+'">'+esc(COLLECTIONS[s].name)+'<small>'+countIn(s)+'</small></a>';}).join('')+'</div></details>';}).join('')+'</div>')+
  sec('','wrap',head('Shop by department')+'<div class="tiles">'+tiles.map(function(k){var c=COLLECTIONS[k];return '<a class="tile tilt" href="#/c/'+k+'">'+scene(c.art)+'<span class="tile-txt"><b>'+esc(c.short||c.name)+'</b><span>'+esc(c.tag)+'</span></span></a>';}).join('')+'</div>')+
  sec('specials','wrap',head('Specials','Limited-time prices on popular products.','<div class="arrows"><button class="ib" data-scroll="#spec-track" data-dir="-1" aria-label="Scroll left">'+UI.icon('left')+'</button><button class="ib" data-scroll="#spec-track" data-dir="1" aria-label="Scroll right">'+UI.icon('right')+'</button></div>')+'<div class="track" id="spec-track" tabindex="0" aria-label="Specials carousel">'+specials.map(function(p,i){return '<div class="slide">'+UI.card(p,i)+'</div>';}).join('')+'</div>')+
  sec('','wrap',head('Promotional gifts','Branded merchandise for your team, clients and events.','<a class="btn btn-ghost" href="#/c/promotional-gifts">View all gifts</a>')+'<div class="promo"><div class="promo-card">'+scene(['bottle','mug','notebook'])+'<div class="promo-txt"><h3>Your logo, on things people keep.</h3><p>Diaries, bottles, mugs, tote bags and gift sets. Tell us what you need and we will help with branding options.</p><a class="btn btn-glow" href="#/contact">Ask about branding</a></div></div><div class="promo-grid">'+promo.map(UI.card).join('')+'</div></div>')+
  sec('','wrap',head('Featured technology')+'<div class="feat">'+feat.map(function(f){var p=byArt(f[1]);return '<a class="fbanner tilt" href="#/c/'+f[0]+'" style="--ac:'+f[5]+'"><span class="fb-art"><span class="float">'+Art.art(f[1],f[5],{label:''})+'</span></span><span class="fb-txt"><b>'+f[2]+'</b><span>'+f[3]+'</span><span class="btn btn-sm btn-glow">'+f[4]+'</span></span></a>';}).join('')+'</div>');
});

/* ===== LISTING (shop, collections, search) ===== */
function listing(o){
  var q=o.q,list=o.slug?Store.inCollection(o.slug):Store.search(o.query);
  var min=+q.min||0,max=+q.max||0,sort=q.sort||'featured',stock=q.stock==='1',n=+q.n||24;
  var bounds=list.reduce(function(m,p){var x=Store.price(p);return [Math.min(m[0],x),Math.max(m[1],x)];},[1e9,0]);
  var f=list.filter(function(p){var x=Store.price(p);return (!min||x>=min)&&(!max||x<=max)&&(!stock||p.stock>0);});
  var by={price_asc:function(a,b){return Store.price(a)-Store.price(b);},price_desc:function(a,b){return Store.price(b)-Store.price(a);},name:function(a,b){return a.name.localeCompare(b.name);},discount:function(a,b){return Store.pct(b)-Store.pct(a);},featured:function(a,b){return (b.stock>0)-(a.stock>0)||(b.added-a.added)*0;}}[sort];
  f=f.slice().sort(by);
  var shown=f.slice(0,n),base=o.base;
  var tree=UI.depts.map(function(k){var c=COLLECTIONS[k],act=o.slug===k||(COLLECTIONS[o.slug]&&COLLECTIONS[o.slug].parent===k);
    return '<details'+(act?' open':'')+'><summary>'+esc(c.short||c.name)+UI.icon('chev')+'</summary><a href="#/c/'+k+'" class="'+(o.slug===k?'on':'')+'">All</a>'+c.subs.map(function(s){return '<a href="#/c/'+s+'" class="'+(o.slug===s?'on':'')+'">'+esc(COLLECTIONS[s].name)+'</a>';}).join('')+'</details>';}).join('');
  var crumbs=o.slug&&COLLECTIONS[o.slug]&&COLLECTIONS[o.slug].parent?'<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><a href="#/c/'+COLLECTIONS[o.slug].parent+'">'+esc(nameOf(COLLECTIONS[o.slug].parent))+'</a><span>'+esc(o.title)+'</span></nav>':'<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>'+esc(o.title)+'</span></nav>';
  var more=f.length>shown.length?'<div class="center"><a class="btn btn-ghost" href="#'+base+'?'+UI.qs(Object.assign({},q,{n:n+24}))+'">Show more ('+(f.length-shown.length)+' left)</a></div>':'';
  return '<div class="wrap page">'+crumbs+'<div class="list-head"><div><h1>'+esc(o.title)+'</h1>'+(o.tag?'<p class="muted">'+esc(o.tag)+'</p>':'')+'</div><label class="sort">Sort by <select data-flt="sort" aria-label="Sort products">'+[['featured','Featured'],['price_asc','Price: low to high'],['price_desc','Price: high to low'],['discount','Biggest discount'],['name','Name A to Z']].map(function(s){return '<option value="'+s[0]+'"'+(sort===s[0]?' selected':'')+'>'+s[1]+'</option>';}).join('')+'</select></label></div>'+
   '<div class="list-grid"><aside class="filters"><details class="fbox" open><summary>Filter'+UI.icon('chev')+'</summary><form id="flt" data-base="'+base+'" class="flt-form"><div class="price-in"><label>Min price<input data-flt="min" type="number" inputmode="numeric" min="0" placeholder="'+Math.floor(bounds[0]===1e9?0:bounds[0])+'" value="'+(min||'')+'"></label><label>Max price<input data-flt="max" type="number" inputmode="numeric" min="0" placeholder="'+Math.ceil(bounds[1])+'" value="'+(max||'')+'"></label></div><label class="check"><input type="checkbox" data-flt="stock" '+(stock?'checked':'')+'> In stock only</label>'+(o.query?'<input type="hidden" data-flt="q" value="'+esc(o.query)+'">':'')+'</form><div class="tree"><h3>Departments</h3>'+tree+'</div></details></aside>'+
   '<div><p class="muted sm count" aria-live="polite">'+f.length+' product'+(f.length===1?'':'s')+(o.query?' for "'+esc(o.query)+'"':'')+'</p>'+(shown.length?UI.grid(shown)+more:'<div class="empty"><p>No products match those filters.</p><a class="btn btn-ghost" href="#'+base+(o.query?'?q='+encodeURIComponent(o.query):'')+'">Clear filters</a></div>')+'</div></div></div>';
}
R(/^\/shop$/,function(m,q){UI.meta(q.q?'Search: '+q.q:'All products','Browse all stationery, technology accessories, school essentials and promotional gifts at CHIGO TECH.');return listing({title:q.q?'Results for "'+q.q+'"':'All products',tag:q.q?'':'The full CHIGO TECH range.',query:q.q||'',q:q,base:'/shop'});});
R(/^\/c\/([\w-]+)$/,function(m,q){var c=COLLECTIONS[m[1]];if(!c)return '';UI.meta(c.name,c.tag+'. Shop '+c.name+' online at CHIGO TECH with nationwide delivery in South Africa.');return listing({title:c.name,tag:c.tag,slug:m[1],q:q,base:'/c/'+m[1]});});
document.addEventListener('change',function(e){
  var el=e.target.closest&&e.target.closest('[data-flt]');if(!el)return;
  var h=UI.parse(),q=Object.assign({},h.q);delete q.n;
  var k=el.dataset.flt;q[k]=el.type==='checkbox'?(el.checked?'1':''):el.value;
  location.hash='#'+h.path+'?'+UI.qs(q);
});

/* ===== PRODUCT ===== */
R(/^\/product\/([\w-]+)$/,function(m){
  var p=Store.product(m[1]);if(!p||!p.available&&!Store.isAdmin()){UI.meta('Product not found');return '<section class="wrap narrow center page"><h1>Product not found</h1><p class="muted">This product is no longer available.</p><a class="btn btn-glow" href="#/shop">Back to shop</a></section>';}
  var pc=Store.pct(p),out=p.stock<1,sub=SUBS[p.sub],S=Store.settings();
  UI.meta(p.name,p.desc.slice(0,155),{'@context':'https://schema.org','@type':'Product',name:p.name,sku:p.sku,description:p.desc,category:sub[0],brand:{'@type':'Brand',name:'CHIGO TECH'},offers:{'@type':'Offer',priceCurrency:'ZAR',price:Store.price(p).toFixed(2),availability:out?'https://schema.org/OutOfStock':'https://schema.org/InStock',url:location.href}});
  var related=Store.products().filter(function(x){return x.id!==p.id&&x.sub===p.sub;}).concat(Store.products().filter(function(x){return x.id!==p.id&&x.sub!==p.sub&&SUBS[x.sub][1]===sub[1];})).slice(0,4);
  var variants=p.variants.map(function(v){return '<fieldset class="var"><legend>'+esc(v.label)+': <b data-vl="'+esc(v.label)+'">'+esc(v.options[0])+'</b></legend><div class="opts">'+v.options.map(function(o,i){return '<label class="opt'+(v.label==='Colour'?' sw':'')+'"><input type="radio" name="v-'+esc(v.label)+'" value="'+esc(o)+'" '+(i===0?'checked':'')+'>'+(v.label==='Colour'?'<i style="background:'+Art.colorFor(o,'#8994A8')+'"></i><span class="sr-only">'+esc(o)+'</span>':'<span>'+esc(o)+'</span>')+'</label>';}).join('')+'</div></fieldset>';}).join('');
  var views=['front','angle','detail'];
  return '<div class="wrap page"><nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><a href="#/c/'+sub[1]+'">'+esc(nameOf(sub[1]))+'</a><a href="#/c/'+p.sub+'">'+esc(sub[0])+'</a><span>'+esc(p.name)+'</span></nav>'+
  '<div class="pdp"><div class="gallery"><div class="gal-main tilt" id="gal-main" data-view="front"><span class="plinth"></span><span class="float" id="gal-art">'+UI.vis(p,{},p.name)+'</span><span class="shadow"></span>'+(out?'<span class="badge b-out">Sold out</span>':pc?'<span class="badge b-sale">-'+pc+'%</span>':'')+'</div>'+
  '<div class="thumbs" role="group" aria-label="Product views">'+views.map(function(v,i){return '<button class="thumb'+(i?'':' on')+'" data-view="'+v+'" aria-label="'+v+' view" aria-pressed="'+(i===0)+'"><span class="tv '+v+'">'+UI.vis(p)+'</span></button>';}).join('')+'</div></div>'+
  '<div class="info glass"><div class="muted sm">SKU '+esc(p.sku)+'</div><h1>'+esc(p.name)+'</h1><div class="pdp-price"><span class="price lg">'+M(Store.price(p))+'</span>'+(pc?'<s class="was">'+M(p.price)+'</s><span class="save">Save '+M(p.price-p.sale)+'</span>':'')+'</div><p class="muted sm">Price includes VAT.</p><p class="desc">'+esc(p.desc)+'</p>'+
  '<form id="buy" data-id="'+p.id+'">'+variants+'<div class="buy-row"><div class="qty lg" role="group" aria-label="Quantity"><button type="button" data-qd="-1" aria-label="Decrease quantity">&minus;</button><input id="qty" type="number" min="1" max="'+Math.max(1,p.stock)+'" value="1" aria-label="Quantity"><button type="button" data-qd="1" aria-label="Increase quantity">+</button></div><button class="btn btn-glow btn-lg grow" type="submit" '+(out?'disabled':'')+'>'+(out?'Out of stock':'Add to Cart')+'</button><button type="button" class="ib wish-lg'+(Store.wishHas(p.id)?' on':'')+'" data-wish="'+p.id+'" aria-pressed="'+Store.wishHas(p.id)+'" aria-label="Add to wishlist">'+UI.heart+'</button></div></form>'+
  '<p class="avail '+(out?'no':p.stock<=5?'low':'yes')+'">'+(out?'Currently out of stock':p.stock<=5?'Only '+p.stock+' left in stock':'In stock and ready to ship')+'</p>'+
  '<ul class="deliv"><li>'+UI.icon('truck')+'<span><b>Nationwide delivery</b> from '+M(S.shipStandard)+', free over '+M(S.freeShippingOver)+'</span></li><li>'+UI.icon('shield')+'<span><b>Secure payment</b> with PayFast</span></li><li>'+UI.icon('ret')+'<span><b>Returns</b> <a href="#/page/returns">see our returns policy</a></span></li></ul></div></div>'+
  '<section class="specs"><h2>Specifications</h2><table><tbody>'+(p.specs.length?p.specs.map(function(s){return '<tr><th scope="row">'+esc(s[0])+'</th><td>'+esc(s[1])+'</td></tr>';}).join(''):'<tr><td>Specifications will be added soon.</td></tr>')+'<tr><th scope="row">Category</th><td><a href="#/c/'+p.sub+'">'+esc(sub[0])+'</a></td></tr></tbody></table></section>'+
  (related.length?'<section class="sec"><div class="sec-head"><h2>You may also like</h2></div>'+UI.grid(related)+'</section>':'')+'</div>';
});
document.addEventListener('click',function(e){
  var t=e.target,a;
  if((a=t.closest('.thumb'))){var g=$('#gal-main');g.dataset.view=a.dataset.view;$$('.thumb').forEach(function(b){var on=b===a;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});return;}
  if((a=t.closest('[data-qd]'))){var i=$('#qty'),v=(+i.value||1)+(+a.dataset.qd);i.value=Math.max(1,Math.min(+i.max,v));}
});
document.addEventListener('change',function(e){
  if(e.target.matches&&e.target.matches('#buy input[type=radio]')){
    var nm=e.target.name.slice(2),lab=$('[data-vl="'+nm+'"]');if(lab)lab.textContent=e.target.value;
    if(nm==='Colour'){var p=Store.product($('#buy').dataset.id);if(p&&!(p.images&&p.images[0])){var c=Art.colorFor(e.target.value,p.color);$('#gal-art').innerHTML=Art.art(p.art,c,{label:p.name});$$('.tv').forEach(function(tv){tv.innerHTML=Art.art(p.art,c,{label:''});});}}
  }
});
document.addEventListener('submit',function(e){
  if(e.target.id!=='buy')return;e.preventDefault();
  var f=e.target,opts={};$$('input[type=radio]:checked',f).forEach(function(r){opts[r.name.slice(2)]=r.value;});
  var res=Store.cartAdd(f.dataset.id,opts,+$('#qty').value||1);
  if(res.ok){UI.toast(res.msg);UI.open('cart');}else UI.toast(res.msg,'err');
});

/* ===== CART PAGE ===== */
function summary(t,extra){
  return '<div class="sum"><div><span>Subtotal</span><b>'+M(t.sub)+'</b></div>'+(t.disc?'<div class="disc"><span>Discount ('+esc(t.code)+')</span><b>&minus;'+M(t.disc)+'</b></div>':(t.code?'<div class="disc"><span>'+esc(t.code)+'</span><b>Free delivery</b></div>':''))+'<div><span>Delivery</span><b>'+(t.lines.length?(t.ship?M(t.ship):'Free'):'-')+'</b></div><div class="tot"><span>Total</span><b>'+M(t.total)+'</b></div><p class="muted sm">Includes '+M(t.vat)+' VAT</p></div>'+(extra||'');
}
function codeBox(t){var d=Store.D();return '<form class="code" id="code-form"><label class="sr-only" for="code-in">Discount code</label><input id="code-in" placeholder="Discount code" autocomplete="off" value="'+(d.applied?esc(d.applied):'')+'">'+(d.applied?'<button class="btn btn-ghost btn-sm" type="button" id="code-rm">Remove</button>':'<button class="btn btn-ghost btn-sm" type="submit">Apply</button>')+'</form>';}
R(/^\/cart$/,function(){
  UI.meta('Your cart');var t=Store.totals();
  if(!t.lines.length)return '<section class="wrap narrow center page"><h1>Your cart is empty</h1><p class="muted">Add a few products and they will show up here.</p><a class="btn btn-glow" href="#/shop">Explore products</a></section>';
  return '<div class="wrap page"><h1>Your cart</h1><div class="cart-grid"><div class="cart-list">'+t.lines.map(function(l){return '<div class="cl big"><a class="cl-img" href="#/product/'+l.p.slug+'">'+UI.vis(l.p,l.opts)+'</a><div class="cl-main"><a class="cl-name" href="#/product/'+l.p.slug+'">'+esc(l.p.name)+'</a>'+(Object.keys(l.opts).length?'<div class="muted sm">'+Object.keys(l.opts).map(function(k){return esc(k)+': '+esc(l.opts[k]);}).join(', ')+'</div>':'')+'<div class="muted sm">'+M(l.unit)+' each</div><div class="cl-row"><div class="qty"><button data-q="'+esc(l.key)+'" data-d="-1" aria-label="Decrease">&minus;</button><span>'+l.qty+'</span><button data-q="'+esc(l.key)+'" data-d="1" aria-label="Increase">+</button></div><b>'+M(l.total)+'</b></div></div><button class="x" data-rm="'+esc(l.key)+'" aria-label="Remove">'+UI.icon('close')+'</button></div>';}).join('')+'</div><aside class="box glass"><h2>Order summary</h2>'+codeBox(t)+summary(t,'<a class="btn btn-glow btn-lg wide" href="#/checkout">Checkout</a><a class="center sm link" href="#/shop">Continue shopping</a>')+'</aside></div></div>';
});
Store.on(function(){var p=UI.parse().path;if(p==='/cart'&&!window.__nocart)UI.rerender();});
document.addEventListener('submit',function(e){
  if(e.target.id!=='code-form')return;e.preventDefault();var r=Store.applyCode($('#code-in').value);UI.toast(r.ok?'Discount code applied.':r.msg,r.ok?'':'err');
});
document.addEventListener('click',function(e){if(e.target.id==='code-rm'){Store.removeCode();UI.toast('Discount code removed.');}});

/* ===== CHECKOUT ===== */
var ship='standard';
function sumBox(){var t=Store.totals(ship);return '<h2>Order summary</h2><div class="mini">'+t.lines.map(function(l){return '<div><span class="mi">'+UI.vis(l.p,l.opts)+'<i>'+l.qty+'</i></span><span>'+esc(l.p.name)+(Object.keys(l.opts).length?'<small class="muted">'+Object.keys(l.opts).map(function(k){return esc(l.opts[k]);}).join(', ')+'</small>':'')+'</span><b>'+M(l.total)+'</b></div>';}).join('')+'</div>'+codeBox(t)+summary(t);}
R(/^\/checkout$/,function(){
  UI.meta('Checkout');var t=Store.totals();
  if(!t.lines.length){location.hash='#/cart';return '';}
  var u=Store.me()||{},a=u.addr||{},S=Store.settings();
  var fld=function(id,l,v,ex){return '<label class="fld"><span>'+l+'</span><input id="'+id+'" name="'+id+'" value="'+esc(v||'')+'" required '+(ex||'')+'></label>';};
  return '<div class="wrap page"><h1>Checkout</h1>'+(u.id?'':'<p class="muted">Have an account? <a class="link" href="#/login?next=/checkout">Log in</a> for faster checkout, or continue as a guest.</p>')+'<div class="cart-grid"><form id="checkout" class="box glass co" novalidate><h2>Contact</h2><div class="two">'+fld('name','Full name',u.name,'autocomplete="name"')+fld('phone','Mobile number',u.phone,'type="tel" autocomplete="tel" inputmode="tel" pattern="[0-9 +]{9,15}"')+'</div>'+fld('email','Email address',u.email,'type="email" autocomplete="email"')+
  '<h2>Delivery address</h2>'+fld('line','Street address',a.line,'autocomplete="address-line1"')+'<div class="two">'+fld('suburb','Suburb',a.suburb,'autocomplete="address-line2"')+fld('city','City or town',a.city,'autocomplete="address-level2"')+'</div><div class="two"><label class="fld"><span>Province</span><select id="province" name="province" required><option value="">Select province</option>'+PROV.map(function(p){return '<option'+(a.province===p?' selected':'')+'>'+p+'</option>';}).join('')+'</select></label>'+fld('code','Postal code',a.code,'inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="postal-code"')+'</div>'+
  '<h2>Delivery method</h2><div class="radios"><label class="rad"><input type="radio" name="ship" value="standard" '+(ship==='standard'?'checked':'')+'><span><b>Standard courier</b><small>3 to 5 working days</small></span><em>'+M(S.shipStandard)+' <small>(free over '+M(S.freeShippingOver)+')</small></em></label><label class="rad"><input type="radio" name="ship" value="express" '+(ship==='express'?'checked':'')+'><span><b>Express courier</b><small>1 to 2 working days to major centres</small></span><em>'+M(S.shipExpress)+'</em></label></div>'+
  '<h2>Payment</h2><div class="radios"><label class="rad"><input type="radio" name="method" value="payfast" checked><span><b>PayFast</b><small>Card, instant EFT and more. You will be redirected to PayFast to pay securely.</small></span></label>'+(S.testPayments?'<label class="rad"><input type="radio" name="method" value="test"><span><b>Test payment</b><small>Completes the order without charging anything. Turn this off in Admin &gt; Settings before launch.</small></span></label>':'')+'</div>'+
  '<label class="fld"><span>Order notes (optional)</span><textarea name="note" rows="2" placeholder="Delivery instructions or branding details"></textarea></label><p class="err-msg" id="co-err" role="alert" hidden></p><button class="btn btn-glow btn-lg wide" type="submit">Place order and pay</button><p class="muted sm center">By placing your order you agree to our <a class="link" href="#/page/terms">terms</a> and <a class="link" href="#/page/returns">returns policy</a>.</p></form><aside class="box glass sticky" id="sum">'+sumBox()+'</aside></div></div>';
});
document.addEventListener('change',function(e){if(e.target.name==='ship'&&$('#sum')){ship=e.target.value;$('#sum').innerHTML=sumBox();}});
Store.on(function(){if(UI.parse().path==='/checkout'&&$('#sum')){$('#sum').innerHTML=sumBox();}});
function payfastPost(order){var pf=Store.payfast(order,location.href.split('#')[0]),f=document.createElement('form');f.method='POST';f.action=pf.action;
  pf.fields.forEach(function(x){var i=document.createElement('input');i.type='hidden';i.name=x[0];i.value=x[1];f.appendChild(i);});document.body.appendChild(f);f.submit();}
document.addEventListener('submit',function(e){
  if(e.target.id!=='checkout')return;e.preventDefault();
  var f=e.target,err=$('#co-err'),bad=null;
  ['name','phone','email','line','city','province','code'].forEach(function(k){var el=f.elements[k];if(!bad&&(!el.value.trim()||!el.checkValidity()))bad=el;});
  if(bad){err.hidden=false;err.textContent='Please check the '+(bad.closest('label').querySelector('span').textContent.toLowerCase())+' field.';bad.focus();return;}
  err.hidden=true;
  var d={name:f.name.value.trim(),phone:f.phone.value.trim(),email:f.email.value.trim(),line:f.line.value.trim(),suburb:f.suburb.value.trim(),city:f.city.value.trim(),province:f.province.value,code:f.code.value.trim(),ship:f.ship.value,method:f.method.value,note:f.note.value};
  var u=Store.me();if(u&&!u.addr.line)Store.updateMe({addr:{line:d.line,suburb:d.suburb,city:d.city,province:d.province,code:d.code},phone:u.phone||d.phone});
  var r=Store.placeOrder(d);if(!r.ok){err.hidden=false;err.textContent=r.msg;return;}
  if(d.method==='payfast'){f.querySelector('button[type=submit]').disabled=true;f.querySelector('button[type=submit]').textContent='Redirecting to PayFast...';payfastPost(r.order);}
  else{Store.markPaid(r.order.id,'TEST-'+Date.now().toString(36).toUpperCase());location.hash='#/order/'+r.order.id+'?paid=1';}
});

/* ===== ORDER CONFIRMATION ===== */
R(/^\/order\/([\w-]+)$/,function(m,q){
  var o=Store.order(m[1]),u=Store.me();
  if(!o||(o.userId&&!(u&&(u.id===o.userId||u.role==='admin')))){UI.meta('Order not found');return '<section class="wrap narrow center page"><h1>Order not found</h1><p class="muted">Log in to the account that placed this order to view it.</p><a class="btn btn-glow" href="#/login?next=/order/'+esc(m[1])+'">Log in</a></section>';}
  if(q.paid&&!o.paid){Store.markPaid(o.id,'payfast-return');o=Store.order(o.id);}
  UI.meta('Order '+o.id);
  var cancelled=q.cancelled&&!o.paid;
  return '<div class="wrap narrow page"><div class="confirm glass"><div class="tick">'+UI.icon('check')+'</div><h1>'+(o.paid?'Thank you, '+esc(o.customer.name.split(' ')[0]):cancelled?'Payment was cancelled':'Order received')+'</h1><p class="lead2">Order <b>'+esc(o.id)+'</b> is <span class="pill s-'+o.status.toLowerCase().replace(/\W+/g,'')+'">'+esc(o.status)+'</span>. A confirmation will be sent to '+esc(o.email)+'.</p>'+
  (!o.paid?'<div class="center"><button class="btn btn-glow" id="pay-now" data-order="'+o.id+'">Pay now with PayFast</button></div>':'')+
  '<div class="mini">'+o.items.map(function(i){return '<div><span></span><span>'+esc(i.name)+' &times; '+i.qty+(Object.keys(i.opts||{}).length?'<small class="muted">'+Object.keys(i.opts).map(function(k){return esc(i.opts[k]);}).join(', ')+'</small>':'')+'</span><b>'+M(i.unit*i.qty)+'</b></div>';}).join('')+'</div>'+
  summary({sub:o.sub,disc:o.disc,code:o.coupon,ship:o.shipping,total:o.total,vat:o.vat,lines:o.items})+
  '<div class="two ship-to"><div><h3>Delivering to</h3><p>'+esc(o.customer.name)+'<br>'+esc(o.address.line)+(o.address.suburb?', '+esc(o.address.suburb):'')+'<br>'+esc(o.address.city)+', '+esc(o.address.province)+' '+esc(o.address.code)+'<br>'+esc(o.customer.phone)+'</p></div><div><h3>Delivery method</h3><p>'+(o.ship==='express'?'Express courier':'Standard courier')+'</p><h3>Need help?</h3><p><a class="link" data-wa href="https://wa.me/" target="_blank" rel="noopener">Message us on WhatsApp</a></p></div></div><div class="center"><a class="btn btn-ghost" href="#/shop">Keep shopping</a></div></div></div>';
});
document.addEventListener('click',function(e){var b=e.target.closest('#pay-now');if(b){var o=Store.order(b.dataset.order);if(o)payfastPost(o);}});

/* ===== ACCOUNT ===== */
R(/^\/login$/,function(m,q){
  UI.meta('Log in or register');if(Store.me()){location.hash='#'+(q.next||'/account');return '';}
  var f=function(id,l,t,ex){return '<label class="fld"><span>'+l+'</span><input id="'+id+'" '+((ex||'').indexOf('name=')>-1?'':'name="'+id+'" ')+'type="'+(t||'text')+'" required '+(ex||'')+'></label>';};
  return '<div class="wrap page"><div class="auth"><form class="box glass" id="login-form" data-next="'+esc(q.next||'/account')+'"><h1>Log in</h1>'+f('l-email','Email or username','text','autocomplete="username" name="email"')+f('l-pass','Password','password','autocomplete="current-password" name="pass"')+'<p class="err-msg" role="alert" hidden></p><button class="btn btn-glow wide" type="submit">Log in</button></form>'+
  '<form class="box glass" id="reg-form" data-next="'+esc(q.next||'/account')+'"><h1>Create an account</h1>'+f('r-name','Full name','text','autocomplete="name" name="name"')+f('r-email','Email address','email','autocomplete="email" name="email"')+f('r-phone','Mobile number (optional)','tel','autocomplete="tel" name="phone"').replace(' required','')+f('r-pass','Password (8+ characters)','password','autocomplete="new-password" minlength="8" name="pass"')+'<p class="err-msg" role="alert" hidden></p><button class="btn btn-glow wide" type="submit">Register</button><p class="muted sm">Save addresses, track orders and keep a wishlist.</p></form></div></div>';
});
document.addEventListener('submit',function(e){
  var id=e.target.id;if(id!=='login-form'&&id!=='reg-form')return;e.preventDefault();
  var f=e.target,r=id==='login-form'?Store.login(f.email.value,f.pass.value):Store.register({name:f.name.value.trim(),email:f.email.value,phone:f.phone.value,pass:f.pass.value});
  var er=$('.err-msg',f);if(!r.ok){er.hidden=false;er.textContent=r.msg;return;}
  UI.toast('Welcome, '+r.user.name.split(' ')[0]+'.');location.hash='#'+f.dataset.next;
});
R(/^\/account$/,function(m,q){
  var u=Store.me();if(!u){location.hash='#/login?next=/account';return '';}
  UI.meta('My account');var os=Store.myOrders(),a=u.addr||{},tab=q.tab||'orders';
  var fld=function(k,l,v,ex){return '<label class="fld"><span>'+l+'</span><input name="'+k+'" value="'+esc(v||'')+'" '+(ex||'')+'></label>';};
  var body=tab==='profile'?'<form id="profile-form" class="box glass co"><h2>Your details</h2><div class="two">'+fld('name','Full name',u.name)+fld('phone','Mobile number',u.phone,'type="tel"')+'</div><h2>Default delivery address</h2>'+fld('line','Street address',a.line)+'<div class="two">'+fld('suburb','Suburb',a.suburb)+fld('city','City or town',a.city)+'</div><div class="two">'+fld('province','Province',a.province)+fld('code','Postal code',a.code,'maxlength="4"')+'</div><button class="btn btn-glow" type="submit">Save changes</button></form>':
  (os.length?'<div class="orders">'+os.map(function(o){return '<a class="ord glass" href="#/order/'+o.id+'"><b>'+esc(o.id)+'</b><span class="muted sm">'+new Date(o.date).toLocaleDateString('en-ZA',{day:'numeric',month:'short',year:'numeric'})+'</span><span class="pill s-'+o.status.toLowerCase().replace(/\W+/g,'')+'">'+esc(o.status)+'</span><b>'+M(o.total)+'</b></a>';}).join('')+'</div>':'<div class="empty"><p>You have not placed any orders yet.</p><a class="btn btn-glow" href="#/shop">Start shopping</a></div>');
  return '<div class="wrap page"><div class="list-head"><div><h1>Hello, '+esc(u.name.split(' ')[0])+'</h1><p class="muted">'+esc(u.email)+'</p></div><div class="row-gap">'+(u.role==='admin'?'<a class="btn btn-ghost" href="#/admin">Admin dashboard</a>':'')+'<button class="btn btn-ghost" id="logout">Log out</button></div></div><div class="tabs"><a class="'+(tab==='orders'?'on':'')+'" href="#/account">Orders</a><a class="'+(tab==='profile'?'on':'')+'" href="#/account?tab=profile">Details and address</a><a href="#/wishlist">Wishlist</a></div>'+body+'</div>';
});
document.addEventListener('click',function(e){if(e.target.id==='logout'){Store.logout();UI.toast('You have been logged out.');location.hash='#/';}});
document.addEventListener('submit',function(e){if(e.target.id!=='profile-form')return;e.preventDefault();var f=e.target;Store.updateMe({name:f.name.value.trim()||Store.me().name,phone:f.phone.value.trim(),addr:{line:f.line.value.trim(),suburb:f.suburb.value.trim(),city:f.city.value.trim(),province:f.province.value.trim(),code:f.code.value.trim()}});UI.toast('Details saved.');});
R(/^\/wishlist$/,function(){
  UI.meta('Wishlist');var l=Store.D().wishlist.map(function(id){return Store.product(id);}).filter(Boolean);
  return '<div class="wrap page"><h1>Wishlist</h1>'+(l.length?UI.grid(l):'<div class="empty"><p>Tap the heart on any product to save it here.</p><a class="btn btn-glow" href="#/shop">Explore products</a></div>')+'</div>';
});

/* ===== CONTACT + INFO ===== */
R(/^\/contact$/,function(){
  UI.meta('Contact us','Contact CHIGO TECH by WhatsApp or message. We answer product, delivery and branding questions.');var S=Store.settings();
  return '<div class="wrap page"><h1>Contact us</h1><div class="cart-grid"><form id="contact-form" class="box glass co"><h2>Send a message</h2><div class="two"><label class="fld"><span>Your name</span><input name="name" required autocomplete="name"></label><label class="fld"><span>Email address</span><input name="email" type="email" required autocomplete="email"></label></div><label class="fld"><span>How can we help?</span><textarea name="msg" rows="5" required placeholder="Tell us about your order, a product or a branding project"></textarea></label><button class="btn btn-glow" type="submit">Send message</button></form><aside class="box glass"><h2>Talk to us now</h2><p class="muted">WhatsApp is the fastest way to reach us for stock, delivery and order questions.</p><a class="btn btn-glow wide" data-wa target="_blank" rel="noopener" href="https://wa.me/">Chat on WhatsApp</a>'+(S.email?'<p><b>Email</b><br>'+esc(S.email)+'</p>':'')+(S.phone?'<p><b>Phone</b><br>'+esc(S.phone)+'</p>':'')+'<p><b>Delivery</b><br>Nationwide, from '+M(S.shipStandard)+'. Free over '+M(S.freeShippingOver)+'.</p></aside></div></div>';
});
document.addEventListener('submit',function(e){if(e.target.id!=='contact-form')return;e.preventDefault();var f=e.target,d=Store.D();d.messages.unshift({id:Date.now(),name:f.name.value,email:f.email.value,msg:f.msg.value,date:Date.now()});Store.touch();f.reset();UI.toast('Message sent. We will reply by email or WhatsApp.');});
var INFO={
 shipping:['Shipping and delivery',function(S){return '<p>We deliver to every province in South Africa by courier.</p><h2>Delivery options</h2><ul><li><b>Standard courier</b>, '+M(S.shipStandard)+'. Usually 3 to 5 working days. Free on orders over '+M(S.freeShippingOver)+'.</li><li><b>Express courier</b>, '+M(S.shipExpress)+'. Usually 1 to 2 working days to major centres.</li></ul><h2>Good to know</h2><ul><li>Orders are processed once payment is confirmed.</li><li>Remote areas and very large orders can take longer. We will contact you if so.</li><li>You will get an email when your order ships.</li></ul>';}],
 returns:['Returns and refunds',function(){return '<p>If something is not right, tell us and we will sort it out.</p><h2>Returns</h2><ul><li>Unused items in original packaging can be returned within 7 days of delivery.</li><li>Faulty or incorrect items are replaced or refunded.</li><li>Branded or custom-printed items can only be returned if faulty.</li></ul><h2>How to return an item</h2><ol><li>Message us on WhatsApp or through the contact page with your order number.</li><li>We will confirm the return and share collection or drop-off details.</li><li>Refunds go back to your original payment method once we receive the item.</li></ol>';}],
 privacy:['Privacy policy',function(){return '<p>CHIGO TECH respects your privacy and handles personal information in line with the Protection of Personal Information Act (POPIA).</p><h2>What we collect</h2><p>Your name, contact details, delivery address and order history, so we can process and deliver your orders.</p><h2>How we use it</h2><ul><li>To fulfil orders and provide support.</li><li>To process payments through PayFast. We never see or store your card details.</li></ul><h2>Your rights</h2><p>You can ask us to access, correct or delete your information at any time through the contact page.</p>';}],
 terms:['Terms and conditions',function(){return '<p>By using this site and placing an order you agree to these terms.</p><h2>Orders and pricing</h2><ul><li>All prices are in South African Rand and include VAT.</li><li>An order is confirmed once payment is received. We may cancel and refund orders if stock or pricing errors occur.</li></ul><h2>Delivery and returns</h2><p>See our <a class="link" href="#/page/shipping">shipping</a> and <a class="link" href="#/page/returns">returns</a> pages.</p><h2>Liability</h2><p>Nothing in these terms limits your rights under the Consumer Protection Act.</p>';}],
 about:['About CHIGO TECH',function(){return '<p>CHIGO TECH is a South African online store for technology accessories, stationery, school essentials and promotional gifts.</p><p>We keep the range practical and the shopping simple: clear prices in Rand, nationwide delivery and real people on WhatsApp when you need help.</p><h2>For businesses and schools</h2><p>Need bulk quantities or branded merchandise? <a class="link" href="#/contact">Get in touch</a> and we will quote.</p>';}],
 support:['Customer support',function(S){return '<p>We are here to help with orders, deliveries and products.</p><h2>Quick answers</h2><ul><li><b>Where is my order?</b> Log in and open <a class="link" href="#/account">your orders</a>.</li><li><b>How long does delivery take?</b> See <a class="link" href="#/page/shipping">shipping and delivery</a>.</li><li><b>Can I return something?</b> See <a class="link" href="#/page/returns">returns and refunds</a>.</li></ul><p><a class="btn btn-glow" data-wa target="_blank" rel="noopener" href="https://wa.me/">Chat on WhatsApp</a> <a class="btn btn-ghost" href="#/contact">Send a message</a></p>';}]
};
R(/^\/page\/([\w-]+)$/,function(m){var p=INFO[m[1]];if(!p)return '';UI.meta(p[0]);return '<div class="wrap narrow page prose"><nav class="crumbs"><a href="#/">Home</a><span>'+p[0]+'</span></nav><h1>'+p[0]+'</h1>'+p[1](Store.settings())+'</div>';});

/* gallery view css hook + admin placeholder route set in ui-admin.js */
})();
