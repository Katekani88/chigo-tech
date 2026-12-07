/* CHIGO TECH data layer. Persists to localStorage so the storefront and admin work end to end.
   Every function here maps 1:1 to a REST endpoint you would build on a real backend. */
(function(){
var KEY='chigo.store.v1', SALT='ct$', mem=null, listeners=[];

function md5(str){
  var s=unescape(encodeURIComponent(str)),n=s.length,w=[],i,o;
  for(i=0;i<n;i++)w[i>>2]|=s.charCodeAt(i)<<((i%4)*8);
  w[n>>2]|=0x80<<((n%4)*8);
  var blocks=((n+8)>>6)+1; w[blocks*16-2]=n*8;
  var SH=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21],T=[];
  for(i=0;i<64;i++)T[i]=Math.floor(Math.abs(Math.sin(i+1))*4294967296)|0;
  var a=1732584193,b=-271733879,c=-1732584194,d=271733878;
  for(o=0;o<blocks*16;o+=16){
    var A=a,B=b,C=c,D=d;
    for(i=0;i<64;i++){
      var f,g;
      if(i<16){f=(B&C)|(~B&D);g=i;}
      else if(i<32){f=(D&B)|(~D&C);g=(5*i+1)%16;}
      else if(i<48){f=B^C^D;g=(3*i+5)%16;}
      else{f=C^(B|~D);g=(7*i)%16;}
      var t=D;D=C;C=B;
      var x=(A+f+T[i]+(w[o+g]|0))|0,sh=SH[(i>>4)*4+(i%4)];
      B=(B+((x<<sh)|(x>>>(32-sh))))|0;A=t;
    }
    a=(a+A)|0;b=(b+B)|0;c=(c+C)|0;d=(d+D)|0;
  }
  var out='';[a,b,c,d].forEach(function(v){for(var j=0;j<4;j++)out+=('0'+((v>>>(j*8))&255).toString(16)).slice(-2);});
  return out;
}
function slugify(s){return String(s).toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function clone(o){return JSON.parse(JSON.stringify(o));}

function seedProducts(){
  return SEED.map(function(r,i){
    var f=r.split('|');
    return {id:'P'+(1001+i),sku:'CT-'+(1001+i),slug:slugify(f[0]),name:f[0],sub:f[1],art:f[2],color:f[3],
      price:+f[4],sale:f[5]?+f[5]:null,stock:+f[6],available:true,desc:f[7],
      specs:(f[8]||'').split(';').filter(Boolean).map(function(p){var k=p.indexOf(':');return [p.slice(0,k),p.slice(k+1)];}),
      variants:(f[9]||'').split(';').filter(Boolean).map(function(v){var e=v.split('=');return {label:e[0],options:e[1].split(',')};}),
      images:[],added:i};
  });
}
function seed(){
  return {v:1,products:seedProducts(),cart:[],wishlist:[],applied:null,session:null,orders:[],seq:1000,
    users:[{id:'U1',name:'Store admin',email:CONFIG.adminEmail,pass:md5(SALT+'chigo-admin'),role:'admin',phone:'',addr:{},joined:Date.now()}],
    discounts:[{code:'CHIGO10',type:'percent',value:10,min:0,active:true},{code:'WELCOME50',type:'amount',value:50,min:500,active:true},{code:'FREESHIP',type:'shipping',value:0,min:0,active:true}],
    settings:clone(CONFIG),messages:[],customSubs:[],renames:{}};
}
function load(){
  try{var raw=localStorage.getItem(KEY);if(raw){var d=JSON.parse(raw);if(d&&d.v===1){d.messages=d.messages||[];d.customSubs=d.customSubs||[];d.renames=d.renames||{};d.settings=Object.assign(clone(CONFIG),d.settings||{});return d;}}}catch(e){}
  return seed();
}
var D=load();
function save(){ try{localStorage.setItem(KEY,JSON.stringify(D));}catch(e){mem=D;} listeners.forEach(function(f){try{f();}catch(e){console.error(e);}}); }

/* ---------- catalogue ---------- */
function products(all){return all?D.products:D.products.filter(function(p){return p.available;});}
function product(k){return D.products.filter(function(p){return p.slug===k||p.id===k;})[0];}
function price(p){return p.sale&&p.sale<p.price?p.sale:p.price;}
function pct(p){return p.sale&&p.sale<p.price?Math.round((1-p.sale/p.price)*100):0;}
function inCollection(slug){
  var c=COLLECTIONS[slug];if(!c)return [];
  return products().filter(function(p){return c.subs.indexOf(p.sub)>-1;});
}
function search(q){
  q=String(q||'').toLowerCase().trim();if(!q)return products();
  var words=q.split(/\s+/);
  return products().filter(function(p){
    var hay=(p.name+' '+p.desc+' '+(SUBS[p.sub]?SUBS[p.sub][0]:'')+' '+p.sku).toLowerCase();
    return words.every(function(w){return hay.indexOf(w)>-1;});
  });
}
function money(n){var v=Math.round(n*100)/100;return 'R'+v.toLocaleString('en-ZA',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}).replace(/[\s\u00a0\u202f]/g,'\u00a0');}

/* ---------- cart ---------- */
function lineKey(pid,opts){return pid+'|'+Object.keys(opts||{}).sort().map(function(k){return k+'='+opts[k];}).join(';');}
function cartAdd(pid,opts,qty){
  var p=product(pid);qty=Math.max(1,qty|0);opts=opts||{};
  if(!p||!p.available||p.stock<1)return {ok:false,msg:'This item is out of stock.'};
  var key=lineKey(p.id,opts),line=D.cart.filter(function(l){return l.key===key;})[0];
  var inCart=D.cart.filter(function(l){return l.pid===p.id;}).reduce(function(s,l){return s+l.qty;},0);
  if(inCart+qty>p.stock){return {ok:false,msg:'Only '+p.stock+' in stock.'};}
  if(line)line.qty+=qty;else D.cart.push({key:key,pid:p.id,opts:opts,qty:qty});
  save();return {ok:true,msg:p.name+' added to cart.'};
}
function cartSet(key,qty){
  var l=D.cart.filter(function(x){return x.key===key;})[0];if(!l)return {ok:false};
  var p=product(l.pid);qty=qty|0;
  if(qty<1){D.cart=D.cart.filter(function(x){return x.key!==key;});save();return {ok:true};}
  var others=D.cart.filter(function(x){return x.pid===l.pid&&x.key!==key;}).reduce(function(s,x){return s+x.qty;},0);
  var max=Math.max(0,p.stock-others);
  if(qty>max){l.qty=max||1;save();return {ok:false,msg:'Only '+p.stock+' in stock.'};}
  l.qty=qty;save();return {ok:true};
}
function cartLines(){
  return D.cart.map(function(l){var p=product(l.pid);if(!p)return null;var u=price(p);return {key:l.key,p:p,qty:l.qty,opts:l.opts,unit:u,total:u*l.qty};}).filter(Boolean);
}
function cartCount(){return D.cart.reduce(function(s,l){return s+l.qty;},0);}
function validateCode(code,subtotal){
  code=String(code||'').trim().toUpperCase();
  var d=D.discounts.filter(function(x){return x.code===code&&x.active;})[0];
  if(!d)return {ok:false,msg:'That code is not valid.'};
  if(subtotal<d.min)return {ok:false,msg:'Spend '+money(d.min)+' or more to use '+code+'.'};
  return {ok:true,d:d};
}
function totals(shipId){
  var lines=cartLines(),sub=lines.reduce(function(s,l){return s+l.total;},0),disc=0,d=null;
  if(D.applied){var v=validateCode(D.applied,sub);if(v.ok)d=v.d;else{D.applied=null;}}
  if(d){disc=d.type==='percent'?Math.round(sub*d.value)/100:d.type==='amount'?Math.min(d.value,sub):0;}
  var S=D.settings,ship=0,express=shipId==='express';
  if(lines.length){ship=express?S.shipExpress:(sub-disc>=S.freeShippingOver?0:S.shipStandard);if(d&&d.type==='shipping')ship=0;}
  var total=sub-disc+ship;
  return {lines:lines,sub:sub,disc:disc,code:d?d.code:null,ship:ship,total:total,vat:total*15/115};
}
function applyCode(code){var t=totals();var v=validateCode(code,t.sub);if(v.ok){D.applied=v.d.code;save();}return v;}
function removeCode(){D.applied=null;save();}

/* ---------- wishlist ---------- */
function wishHas(id){return D.wishlist.indexOf(id)>-1;}
function wishToggle(id){var i=D.wishlist.indexOf(id);if(i>-1)D.wishlist.splice(i,1);else D.wishlist.push(id);save();return i===-1;}

/* ---------- accounts ---------- */
function me(){return D.users.filter(function(u){return u.id===D.session;})[0]||null;}
function isAdmin(){var u=me();return !!(u&&u.role==='admin');}
function register(o){
  var email=String(o.email||'').trim().toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(email))return {ok:false,msg:'Enter a valid email address.'};
  if(String(o.pass||'').length<8)return {ok:false,msg:'Use a password with at least 8 characters.'};
  if(D.users.some(function(u){return u.email===email;}))return {ok:false,msg:'An account with this email already exists. Log in instead.'};
  var u={id:'U'+(D.users.length+1)+Date.now().toString(36),name:o.name||email,email:email,pass:md5(SALT+o.pass),role:'customer',phone:o.phone||'',addr:{},joined:Date.now()};
  D.users.push(u);D.session=u.id;save();return {ok:true,user:u};
}
function login(email,pass){
  email=String(email||'').trim().toLowerCase();
  var u=D.users.filter(function(x){var un=String(x.username||(x.role==='admin'?'admin':'')).toLowerCase();return (x.email===email||(un&&un===email))&&x.pass===md5(SALT+pass);})[0];
  if(!u)return {ok:false,msg:'Email or password is incorrect.'};
  D.session=u.id;save();return {ok:true,user:u};
}
function logout(){D.session=null;save();}
function updateMe(patch){var u=me();if(!u)return;Object.assign(u,patch);save();}

/* ---------- orders ---------- */
function placeOrder(o){
  var t=totals(o.ship);if(!t.lines.length)return {ok:false,msg:'Your cart is empty.'};
  for(var i=0;i<t.lines.length;i++){var l=t.lines[i];if(l.qty>l.p.stock)return {ok:false,msg:l.p.name+' only has '+l.p.stock+' left in stock.'};}
  D.seq++;
  var order={id:'CT-'+D.seq,date:Date.now(),userId:D.session,email:o.email,customer:{name:o.name,phone:o.phone},
    address:{line:o.line,suburb:o.suburb,city:o.city,province:o.province,code:o.code},ship:o.ship,
    items:t.lines.map(function(l){return {pid:l.p.id,name:l.p.name,sku:l.p.sku,opts:l.opts,qty:l.qty,unit:l.unit};}),
    sub:t.sub,disc:t.disc,coupon:t.code,shipping:t.ship,total:t.total,vat:t.vat,status:'Awaiting payment',paid:false,method:o.method,note:o.note||''};
  t.lines.forEach(function(l){l.p.stock-=l.qty;});
  D.orders.unshift(order);D.cart=[];D.applied=null;save();return {ok:true,order:order};
}
function order(id){return D.orders.filter(function(o){return o.id===id;})[0];}
function markPaid(id,ref){var o=order(id);if(!o)return;o.paid=true;o.status='Processing';o.payRef=ref||'';save();}
function setStatus(id,s){var o=order(id);if(!o)return;o.status=s;if(s==='Cancelled'&&!o.restocked){o.items.forEach(function(it){var p=product(it.pid);if(p)p.stock+=it.qty;});o.restocked=true;}save();}
function myOrders(){var u=me();return u?D.orders.filter(function(o){return o.userId===u.id||o.email===u.email;}):[];}

/* ---------- PayFast ---------- */
function pfEncode(v){return encodeURIComponent(String(v).trim()).replace(/%20/g,'+').replace(/[!'()*]/g,function(c){return '%'+c.charCodeAt(0).toString(16).toUpperCase();});}
function payfast(order,returnBase){
  var pf=D.settings.payfast,fields=[
    ['merchant_id',pf.merchantId],['merchant_key',pf.merchantKey],
    ['return_url',returnBase+'#/order/'+order.id+'?paid=1'],['cancel_url',returnBase+'#/order/'+order.id+'?cancelled=1'],
    ['name_first',(order.customer.name||'').split(' ')[0]],['name_last',(order.customer.name||'').split(' ').slice(1).join(' ')],
    ['email_address',order.email],['m_payment_id',order.id],['amount',order.total.toFixed(2)],
    ['item_name','CHIGO TECH order '+order.id],['item_description',order.items.length+' item(s)']
  ].filter(function(f){return f[1]!==''&&f[1]!=null;});
  var qs=fields.map(function(f){return f[0]+'='+pfEncode(f[1]);}).join('&');
  if(pf.passphrase)qs+='&passphrase='+pfEncode(pf.passphrase);
  fields.push(['signature',md5(qs)]);
  return {action:pf.mode==='live'?'https://www.payfast.co.za/eng/process':'https://sandbox.payfast.co.za/eng/process',fields:fields};
}

/* ---------- admin ---------- */
function saveProduct(p){
  var i=D.products.findIndex(function(x){return x.id===p.id;});
  if(i<0){var n=D.products.reduce(function(m,x){return Math.max(m,+x.id.slice(1));},1000)+1;p.id='P'+n;p.sku=p.sku||'CT-'+n;p.added=Date.now();D.products.unshift(p);}
  else D.products[i]=p;
  p.slug=slugify(p.name)||p.id.toLowerCase();
  var clash=D.products.filter(function(x){return x.slug===p.slug&&x.id!==p.id;}).length;if(clash)p.slug+='-'+p.id.toLowerCase();
  save();return p;
}
function deleteProduct(id){D.products=D.products.filter(function(p){return p.id!==id;});D.wishlist=D.wishlist.filter(function(x){return x!==id;});D.cart=D.cart.filter(function(l){return l.pid!==id;});save();}
function csvParse(t){
  var rows=[],r=[],c='',q=false,i;
  for(i=0;i<t.length;i++){var ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++;}else q=false;}else c+=ch;}
    else if(ch==='"')q=true;else if(ch===','){r.push(c);c='';}
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(c);c='';if(r.some(Boolean))rows.push(r);r=[];}
    else c+=ch;}
  if(c||r.length){r.push(c);rows.push(r);}
  return rows;
}
/* Feed columns: sku,name,sub,price,sale,stock,description,image  (JSON array with the same keys also works).
   Matching rows (by sku) update price/stock; new SKUs create products. */
function importFeed(text){
  var recs=[];text=String(text||'').trim();
  try{if(text[0]==='['){recs=JSON.parse(text);}else{var rows=csvParse(text),h=rows.shift().map(function(x){return x.trim().toLowerCase();});
    recs=rows.map(function(r){var o={};h.forEach(function(k,i){o[k]=r[i];});return o;});}}catch(e){return {ok:false,msg:'Could not read the feed: '+e.message};}
  var added=0,updated=0,skipped=0;
  recs.forEach(function(r){
    var sku=String(r.sku||'').trim(),name=String(r.name||'').trim(),ex=sku&&D.products.filter(function(p){return p.sku===sku;})[0];
    if(ex){if(r.price!==''&&r.price!=null)ex.price=+r.price;if(r.sale!==undefined)ex.sale=r.sale===''||r.sale==null?null:+r.sale;if(r.stock!==''&&r.stock!=null)ex.stock=+r.stock|0;updated++;}
    else if(name&&SUBS[r.sub]&&+r.price>0){var p={id:'',sku:sku,name:name,sub:r.sub,art:'notebook',color:'#247BFF',price:+r.price,sale:r.sale?+r.sale:null,stock:+r.stock|0,available:true,desc:r.description||r.desc||'',specs:[],variants:[],images:r.image?[r.image]:[]};
      saveProduct(p);added++;}
    else skipped++;
  });
  save();return {ok:true,msg:added+' added, '+updated+' updated, '+skipped+' skipped.'};
}
function saveDiscounts(list){D.discounts=list;save();}
function touch(){save();}
function setPassword(pw){var u=me();if(u){u.pass=md5(SALT+pw);save();}}
function saveSettings(s){D.settings=Object.assign(D.settings,s);save();}
function reset(){try{localStorage.removeItem(KEY);}catch(e){}D=seed();save();}

window.Store={D:function(){return D;},on:function(f){listeners.push(f);},md5:md5,slugify:slugify,money:money,
  products:products,product:product,price:price,pct:pct,inCollection:inCollection,search:search,
  cartAdd:cartAdd,cartSet:cartSet,cartLines:cartLines,cartCount:cartCount,totals:totals,applyCode:applyCode,removeCode:removeCode,
  wishHas:wishHas,wishToggle:wishToggle,me:me,isAdmin:isAdmin,register:register,login:login,logout:logout,updateMe:updateMe,
  placeOrder:placeOrder,order:order,markPaid:markPaid,setStatus:setStatus,myOrders:myOrders,payfast:payfast,
  saveProduct:saveProduct,deleteProduct:deleteProduct,importFeed:importFeed,saveDiscounts:saveDiscounts,saveSettings:saveSettings,reset:reset,touch:touch,setPassword:setPassword,
  settings:function(){return D.settings;}};
})();
