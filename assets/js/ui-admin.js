/* CHIGO TECH admin: products (add, edit, duplicate, delete), inventory, orders, customers, categories, discounts, feeds, settings. */
(function(){
var $=UI.$,$$=UI.$$,esc=UI.esc,M=UI.M,R=UI.route;
var STATUS=['Awaiting payment','Processing','Packed','Shipped','Delivered','Cancelled'];
var cur=[]; // images being edited

/* ---------- modal helpers ---------- */
function modal(html,cls){closeModal();var w=document.createElement('div');w.className='modal-wrap';w.innerHTML='<div class="modal '+(cls||'')+'" role="dialog" aria-modal="true">'+html+'</div>';
  w.addEventListener('mousedown',function(e){if(e.target===w)closeModal();});document.body.appendChild(w);document.body.classList.add('lock');
  var f=$('input:not([type=file]),select,textarea',w);if(f)f.focus();return w;}
function closeModal(){var w=$('.modal-wrap');if(w){w.remove();document.body.classList.remove('lock');}}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeModal();});
function confirmBox(title,msg,ok){return new Promise(function(res){
  var w=modal('<h2>'+esc(title)+'</h2><p class="muted">'+esc(msg)+'</p><div class="modal-actions"><button class="btn btn-ghost" data-no>Cancel</button><button class="btn btn-danger" data-yes>'+esc(ok||'Delete')+'</button></div>','sm');
  w.addEventListener('click',function(e){if(e.target.closest('[data-yes]')){closeModal();res(true);}else if(e.target.closest('[data-no]')){closeModal();res(false);}});$('[data-no]',w).focus();});}

/* ---------- admin bar shown on the storefront ---------- */
UI.adminBar=function(){
  var b=$('#adminbar');if(!b)return;
  if(!Store.isAdmin()||UI.parse().path.indexOf('/admin')===0){b.hidden=true;b.innerHTML='';document.body.classList.remove('has-adm');return;}
  b.hidden=false;document.body.classList.add('has-adm');
  b.innerHTML='<div class="wrap adm-row"><b>Admin mode</b><span class="grow"></span><button class="btn btn-sm btn-glow" data-addprod>+ Add product</button><a class="btn btn-sm btn-ghost" href="#/admin?tab=products">Manage products</a><a class="btn btn-sm btn-ghost" href="#/admin">Dashboard</a></div>';
};
var baseRender=UI.render;
UI.render=function(){baseRender();UI.adminBar();
  var m=UI.parse().path.match(/^\/product\/([\w-]+)$/);
  if(m&&Store.isAdmin()){var p=Store.product(m[1]),i=$('.info');if(p&&i){var d=document.createElement('div');d.className='adm-inline';d.innerHTML='<button class="btn btn-sm btn-ghost" data-edit="'+p.id+'">Edit this product</button><button class="btn btn-sm btn-danger-o" data-del="'+p.id+'" data-back="1">Delete</button>';i.insertBefore(d,i.firstChild);}}
};

/* ---------- product form ---------- */
function subOptions(sel){
  var seen={};return UI.depts.map(function(k){var c=COLLECTIONS[k];
    var opts=c.subs.filter(function(s){if(seen[s])return false;seen[s]=1;return true;}).map(function(s){return '<option value="'+s+'"'+(sel===s?' selected':'')+'>'+esc(COLLECTIONS[s].name)+'</option>';}).join('');
    return opts?'<optgroup label="'+esc(c.short||c.name)+'">'+opts+'</optgroup>':'';}).join('');
}
function imgPrev(){return cur.length?cur.map(function(src,i){return '<div class="ip"><img src="'+esc(src)+'" alt="Product photo '+(i+1)+'"><button type="button" class="ip-x" data-rmimg="'+i+'" aria-label="Remove photo '+(i+1)+'">&times;</button>'+(i===0?'<span class="ip-main">Main</span>':'')+'</div>';}).join(''):'<p class="muted sm">No photos yet. Until you add one, a stylised render is shown.</p>';}
function productForm(p,isNew){
  p=p||{name:'',sub:'',price:'',sale:'',stock:10,available:true,desc:'',specs:[],variants:[],images:[],art:'notebook',color:'#247BFF'};
  cur=(p.images||[]).slice();
  return '<h2>'+(isNew?'Add a product':'Edit product')+'</h2><form id="pform" data-id="'+esc(p.id||'')+'" novalidate>'+
  '<label class="fld"><span>Product name *</span><input name="name" required value="'+esc(p.name)+'" placeholder="e.g. Aurora Wireless Headphones"></label>'+
  '<div class="two"><label class="fld"><span>Category *</span><select name="sub" required><option value="">Choose a category</option>'+subOptions(p.sub)+'</select></label><label class="fld"><span>Stock quantity *</span><input name="stock" type="number" min="0" step="1" required value="'+esc(p.stock)+'"></label></div>'+
  '<div class="two"><label class="fld"><span>Price (R, incl. VAT) *</span><input name="price" type="number" min="0" step="0.01" required value="'+esc(p.price)+'"></label><label class="fld"><span>Sale price (R), optional</span><input name="sale" type="number" min="0" step="0.01" value="'+(p.sale==null?'':esc(p.sale))+'"></label></div>'+
  '<div class="fld"><span>Photos</span><label class="drop" id="drop"><input type="file" id="pfile" accept="image/*" multiple hidden><b>Add photos</b><small>Click to choose, or drop images here. The first one is the main photo.</small></label><div class="ips" id="ips">'+imgPrev()+'</div></div>'+
  '<label class="fld"><span>Description</span><textarea name="desc" rows="3" placeholder="What is it, and who is it for?">'+esc(p.desc)+'</textarea></label>'+
  '<details class="more"><summary>More options (specifications, variations, artwork)</summary><label class="fld"><span>Specifications (one per line, Name: value)</span><textarea name="specs" rows="4" placeholder="Battery: Up to 40 hours">'+esc(p.specs.map(function(s){return s[0]+': '+s[1];}).join('\n'))+'</textarea></label>'+
  '<label class="fld"><span>Variations (one per line, Label: option, option)</span><textarea name="variants" rows="3" placeholder="Colour: Black, Blue, White">'+esc(p.variants.map(function(v){return v.label+': '+v.options.join(', ');}).join('\n'))+'</textarea></label>'+
  '<div class="two"><label class="fld"><span>Placeholder artwork</span><select name="art">'+Art.types.map(function(t){return '<option'+(p.art===t?' selected':'')+'>'+t+'</option>';}).join('')+'</select></label><label class="fld"><span>Artwork colour</span><input name="color" type="color" value="'+esc(p.color||'#247BFF')+'"></label></div></details>'+
  '<label class="switch-l"><input type="checkbox" name="available" '+(p.available!==false?'checked':'')+'><span class="sw-ui"></span> Visible in the shop</label><p class="err-msg" id="perr" role="alert" hidden></p>'+
  '<div class="modal-actions">'+(isNew?'':'<button type="button" class="btn btn-danger-o" data-del="'+esc(p.id)+'" data-inmodal="1">Delete product</button>')+'<span class="grow"></span><button type="button" class="btn btn-ghost" data-no>Cancel</button><button class="btn btn-glow" type="submit">'+(isNew?'Add product':'Save changes')+'</button></div></form>';
}
function openProduct(id,dup){
  var p=id?Store.product(id):null;
  if(dup&&p){p=JSON.parse(JSON.stringify(p));p.id='';p.sku='';p.name+=' (copy)';modal(productForm(p,true),'wide');return;}
  modal(productForm(p,!p),'wide');
}
function resize(file){return new Promise(function(res){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var m=760,s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.8));};im.onerror=function(){res(null);};im.src=r.result;};r.onerror=function(){res(null);};r.readAsDataURL(file);});}
function addFiles(files){Promise.all(Array.prototype.slice.call(files).filter(function(f){return /^image\//.test(f.type);}).map(resize)).then(function(a){a.filter(Boolean).forEach(function(s){if(cur.length<5)cur.push(s);});$('#ips').innerHTML=imgPrev();});}
document.addEventListener('change',function(e){if(e.target.id==='pfile'){addFiles(e.target.files);e.target.value='';}});
document.addEventListener('dragover',function(e){if(e.target.closest&&e.target.closest('#drop')){e.preventDefault();$('#drop').classList.add('over');}});
document.addEventListener('dragleave',function(e){var d=$('#drop');if(d)d.classList.remove('over');});
document.addEventListener('drop',function(e){if(e.target.closest&&e.target.closest('#drop')){e.preventDefault();$('#drop').classList.remove('over');addFiles(e.dataTransfer.files);}});
document.addEventListener('submit',function(e){
  if(e.target.id!=='pform')return;e.preventDefault();
  var f=e.target,er=$('#perr'),id=f.dataset.id,old=id?Store.product(id):null;
  function bad(m,el){er.hidden=false;er.textContent=m;if(el)el.focus();}
  var name=f.name.value.trim(),price=parseFloat(f.price.value),sale=f.sale.value===''?null:parseFloat(f.sale.value),stock=parseInt(f.stock.value,10);
  if(!name)return bad('Enter a product name.',f.name);
  if(!f.sub.value)return bad('Choose a category.',f.sub);
  if(!(price>0))return bad('Enter a price greater than 0.',f.price);
  if(sale!=null&&!(sale>0&&sale<price))return bad('The sale price must be lower than the normal price.',f.sale);
  if(!(stock>=0))return bad('Enter the stock quantity (0 or more).',f.stock);
  var specs=f.specs.value.split('\n').map(function(l){var i=l.indexOf(':');return i>0?[l.slice(0,i).trim(),l.slice(i+1).trim()]:null;}).filter(Boolean);
  var variants=f.variants.value.split('\n').map(function(l){var i=l.indexOf(':');if(i<1)return null;var o=l.slice(i+1).split(',').map(function(x){return x.trim();}).filter(Boolean);return o.length?{label:l.slice(0,i).trim(),options:o}:null;}).filter(Boolean);
  var p=Object.assign({},old||{id:'',sku:'',images:[]},{name:name,sub:f.sub.value,price:price,sale:sale,stock:stock,available:f.available.checked,desc:f.desc.value.trim(),specs:specs,variants:variants,images:cur.slice(),art:f.art.value,color:f.color.value});
  var saved=Store.saveProduct(p);closeModal();UI.toast(old?'Saved '+saved.name+'.':'Added '+saved.name+'.');
  if(UI.parse().path==='/product/'+(old?old.slug:'')&&old&&old.slug!==saved.slug)location.hash='#/product/'+saved.slug;else UI.rerender();
});
function del(id,back,inModal){
  var p=Store.product(id);if(!p)return;
  confirmBox('Delete this product?','"'+p.name+'" will be removed from the shop and from any carts and wishlists. Past orders keep their details.','Delete product').then(function(ok){
    if(!ok){if(inModal)openProduct(id);return;}
    Store.deleteProduct(id);UI.toast('Deleted '+p.name+'.');if(back)location.hash='#/admin?tab=products';else UI.rerender();});
}
document.addEventListener('click',function(e){
  var t=e.target,a;
  if(t.closest('[data-addprod]')){openProduct();return;}
  if((a=t.closest('[data-edit]'))){e.preventDefault();openProduct(a.dataset.edit);return;}
  if((a=t.closest('[data-dup]'))){openProduct(a.dataset.dup,true);return;}
  if((a=t.closest('[data-del]'))){del(a.dataset.del,a.dataset.back,a.dataset.inmodal);return;}
  if((a=t.closest('[data-rmimg]'))){cur.splice(+a.dataset.rmimg,1);$('#ips').innerHTML=imgPrev();return;}
  if(t.closest('.modal [data-no]')&&!t.closest('.modal.sm')){closeModal();return;}
  if(t.id==='bulk-del'){var ids=$$('.rowsel:checked').map(function(c){return c.value;});if(!ids.length)return;
    confirmBox('Delete '+ids.length+' product'+(ids.length>1?'s':'')+'?','They will be removed from the shop. This cannot be undone.','Delete '+ids.length).then(function(ok){if(ok){ids.forEach(Store.deleteProduct);UI.toast('Deleted '+ids.length+' product'+(ids.length>1?'s':'')+'.');UI.rerender();}});return;}
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.classList&&t.classList.contains('rowsel')||t.id==='selall'){if(t.id==='selall')$$('.rowsel').forEach(function(c){c.checked=t.checked;});var n=$$('.rowsel:checked').length,b=$('#bulk-del');if(b){b.disabled=!n;b.textContent=n?'Delete selected ('+n+')':'Delete selected';}return;}
  if(t.dataset&&t.dataset.inl){var p=Store.product(t.dataset.id);if(!p)return;var f=t.dataset.inl,v=t.value===''?null:parseFloat(t.value);
    if(f==='price'&&!(v>0)){UI.toast('Enter a price above 0.','err');t.value=p.price;return;}
    if(f==='sale'&&v!=null&&!(v>0&&v<p.price)){UI.toast('Sale price must be lower than the price.','err');t.value=p.sale==null?'':p.sale;return;}
    if(f==='stock'&&!(v>=0)){UI.toast('Stock must be 0 or more.','err');t.value=p.stock;return;}
    var q=Object.assign({},p);q[f]=f==='stock'?Math.round(v):v;Store.saveProduct(q);UI.toast('Saved '+f+' for '+p.name+'.');return;}
  if(t.dataset&&t.dataset.vis){var p2=Store.product(t.dataset.vis);if(p2){Store.saveProduct(Object.assign({},p2,{available:t.checked}));UI.toast(p2.name+(t.checked?' is now visible.':' is now hidden.'));}return;}
  if(t.dataset&&t.dataset.ost){Store.setStatus(t.dataset.ost,t.value);UI.toast('Order '+t.dataset.ost+' set to '+t.value+'.');UI.rerender();return;}
});
var ptimer;document.addEventListener('input',function(e){if(e.target.id==='psearch'){clearTimeout(ptimer);var v=e.target.value;ptimer=setTimeout(function(){var h=UI.parse(),q=Object.assign({},h.q,{tab:'products',s:v});location.hash='#/admin?'+UI.qs(q);setTimeout(function(){var i=$('#psearch');if(i){i.focus();i.setSelectionRange(v.length,v.length);}},60);},350);}});

/* ---------- admin pages ---------- */
function gate(){
  UI.meta('Admin');
  return '<div class="wrap narrow page"><form class="box glass" id="admin-login"><h1>Admin login</h1><p class="muted">Sign in with the store administrator account.</p><label class="fld"><span>Email or username</span><input name="email" type="text" required autocomplete="username"></label><label class="fld"><span>Password</span><input name="pass" type="password" required autocomplete="current-password"></label><p class="err-msg" role="alert" hidden></p><button class="btn btn-glow wide" type="submit">Log in</button></form></div>';
}
document.addEventListener('submit',function(e){if(e.target.id!=='admin-login')return;e.preventDefault();var f=e.target,r=Store.login(f.email.value,f.pass.value),er=$('.err-msg',f);
  if(!r.ok||r.user.role!=='admin'){if(r.ok)Store.logout();er.hidden=false;er.textContent=r.ok?'This account is not an administrator.':r.msg;return;}UI.rerender();});

var TABS=[['dashboard','Dashboard'],['products','Products'],['inventory','Inventory'],['orders','Orders'],['customers','Customers'],['categories','Categories'],['discounts','Discount codes'],['feeds','Supplier feeds'],['settings','Settings']];
function thumb(p){return UI.vis(p);}
function pill(s){return '<span class="pill s-'+s.toLowerCase().replace(/\W+/g,'')+'">'+esc(s)+'</span>';}
function dateS(t){return new Date(t).toLocaleDateString('en-ZA',{day:'numeric',month:'short',year:'numeric'});}

var views={
dashboard:function(){
  var d=Store.D(),paid=d.orders.filter(function(o){return o.paid&&o.status!=='Cancelled';}),rev=paid.reduce(function(s,o){return s+o.total;},0);
  var low=Store.products(true).filter(function(p){return p.stock<=5;}).sort(function(a,b){return a.stock-b.stock;}).slice(0,6);
  var open=d.orders.filter(function(o){return ['Processing','Packed'].indexOf(o.status)>-1;}).length;
  return '<div class="stats"><div class="stat"><span>Revenue (paid)</span><b>'+M(rev)+'</b></div><div class="stat"><span>Orders to fulfil</span><b>'+open+'</b></div><div class="stat"><span>Products</span><b>'+d.products.length+'</b></div><div class="stat"><span>Customers</span><b>'+d.users.filter(function(u){return u.role!=='admin';}).length+'</b></div></div>'+
  '<div class="quick"><button class="btn btn-glow" data-addprod>+ Add product</button><a class="btn btn-ghost" href="#/admin?tab=products">Manage products</a><a class="btn btn-ghost" href="#/admin?tab=orders">View orders</a></div>'+
  '<div class="two cols"><div class="box"><h2>Recent orders</h2>'+(d.orders.length?d.orders.slice(0,6).map(function(o){return '<a class="row-l" href="#/admin?tab=orders"><b>'+esc(o.id)+'</b><span class="muted sm">'+esc(o.customer.name)+'</span>'+pill(o.status)+'<b>'+M(o.total)+'</b></a>';}).join(''):'<p class="muted">No orders yet. They will appear here as customers check out.</p>')+'</div><div class="box"><h2>Low or out of stock</h2>'+(low.length?low.map(function(p){return '<div class="row-l"><span class="mi sm-t">'+thumb(p)+'</span><span class="grow">'+esc(p.name)+'</span><b class="'+(p.stock<1?'bad':'warn')+'">'+(p.stock<1?'Sold out':p.stock+' left')+'</b></div>';}).join(''):'<p class="muted">Everything is well stocked.</p>')+'</div></div>';
},
products:function(q){
  var s=(q.s||'').toLowerCase(),sub=q.sub||'',list=Store.products(true).filter(function(p){return (!s||(p.name+' '+p.sku).toLowerCase().indexOf(s)>-1)&&(!sub||p.sub===sub);});
  return '<div class="toolbar"><button class="btn btn-glow btn-lg" data-addprod>+ Add product</button><input id="psearch" type="search" placeholder="Search by name or SKU" value="'+esc(q.s||'')+'" aria-label="Search products"><select id="psub" aria-label="Filter by category" onchange="location.hash=\'#/admin?tab=products&sub=\'+this.value"><option value="">All categories</option>'+subOptions(sub)+'</select><span class="grow"></span><button class="btn btn-danger-o" id="bulk-del" disabled>Delete selected</button></div>'+
  '<p class="muted sm">'+list.length+' product'+(list.length===1?'':'s')+'. Edit price, sale price and stock right in the table, or click Edit for everything else.</p>'+
  (list.length?'<div class="tbl-wrap"><table class="tbl"><thead><tr><th><input type="checkbox" id="selall" aria-label="Select all"></th><th>Product</th><th>Price (R)</th><th>Sale (R)</th><th>Stock</th><th>Visible</th><th>Actions</th></tr></thead><tbody>'+list.map(function(p){
    return '<tr><td><input type="checkbox" class="rowsel" value="'+p.id+'" aria-label="Select '+esc(p.name)+'"></td><td><div class="pcell"><span class="mi sm-t">'+thumb(p)+'</span><span><b>'+esc(p.name)+'</b><small class="muted">'+esc(p.sku)+' - '+esc((SUBS[p.sub]||['Uncategorised'])[0])+'</small></span></div></td>'+
    '<td><input class="num" type="number" min="0" step="0.01" data-inl="price" data-id="'+p.id+'" value="'+p.price+'" aria-label="Price"></td><td><input class="num" type="number" min="0" step="0.01" data-inl="sale" data-id="'+p.id+'" value="'+(p.sale==null?'':p.sale)+'" placeholder="none" aria-label="Sale price"></td><td><input class="num sm" type="number" min="0" step="1" data-inl="stock" data-id="'+p.id+'" value="'+p.stock+'" aria-label="Stock"></td>'+
    '<td><label class="switch"><input type="checkbox" data-vis="'+p.id+'" '+(p.available?'checked':'')+' aria-label="Visible in shop"><span class="sw-ui"></span></label></td><td class="acts"><button class="btn btn-sm btn-ghost" data-edit="'+p.id+'">Edit</button><button class="btn btn-sm btn-ghost" data-dup="'+p.id+'">Duplicate</button><button class="btn btn-sm btn-danger-o" data-del="'+p.id+'">Delete</button></td></tr>';}).join('')+'</tbody></table></div>':'<div class="empty"><p>No products found.</p><button class="btn btn-glow" data-addprod>+ Add product</button></div>');
},
inventory:function(q){
  var list=Store.products(true).slice().sort(function(a,b){return a.stock-b.stock;});
  return '<p class="muted">Sorted with the lowest stock first. Change a number to update stock instantly.</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Product</th><th>SKU</th><th>Stock</th><th>Status</th></tr></thead><tbody>'+list.map(function(p){return '<tr><td><div class="pcell"><span class="mi sm-t">'+thumb(p)+'</span><b>'+esc(p.name)+'</b></div></td><td>'+esc(p.sku)+'</td><td><input class="num sm" type="number" min="0" step="1" data-inl="stock" data-id="'+p.id+'" value="'+p.stock+'" aria-label="Stock for '+esc(p.name)+'"></td><td>'+(p.stock<1?'<span class="pill s-cancelled">Sold out</span>':p.stock<=5?'<span class="pill s-awaitingpayment">Low</span>':'<span class="pill s-delivered">In stock</span>')+'</td></tr>';}).join('')+'</tbody></table></div>';
},
orders:function(){
  var os=Store.D().orders;if(!os.length)return '<div class="empty"><p>No orders yet. They will appear here once customers check out.</p></div>';
  return os.map(function(o){return '<details class="ordd box"><summary><b>'+esc(o.id)+'</b><span class="muted sm">'+dateS(o.date)+'</span><span>'+esc(o.customer.name)+'</span>'+pill(o.status)+(o.paid?'<span class="pill s-delivered">Paid</span>':'<span class="pill s-awaitingpayment">Unpaid</span>')+'<b>'+M(o.total)+'</b></summary><div class="ord-body"><div class="two"><div><h3>Items</h3>'+o.items.map(function(i){return '<p>'+esc(i.name)+' &times; '+i.qty+(Object.keys(i.opts||{}).length?' <span class="muted sm">('+Object.keys(i.opts).map(function(k){return esc(i.opts[k]);}).join(', ')+')</span>':'')+' <b>'+M(i.unit*i.qty)+'</b></p>';}).join('')+'<p class="muted sm">Delivery '+M(o.shipping)+(o.coupon?', code '+esc(o.coupon):'')+'</p></div><div><h3>Customer</h3><p>'+esc(o.customer.name)+'<br>'+esc(o.email)+'<br>'+esc(o.customer.phone)+'</p><h3>Deliver to</h3><p>'+esc(o.address.line)+(o.address.suburb?', '+esc(o.address.suburb):'')+'<br>'+esc(o.address.city)+', '+esc(o.address.province)+' '+esc(o.address.code)+'</p>'+(o.note?'<p class="muted sm">Note: '+esc(o.note)+'</p>':'')+'</div></div><div class="row-gap"><label class="fld inl"><span>Status</span><select data-ost="'+o.id+'">'+STATUS.map(function(s){return '<option'+(o.status===s?' selected':'')+'>'+s+'</option>';}).join('')+'</select></label>'+(o.paid?'':'<button class="btn btn-sm btn-glow" data-markpaid="'+o.id+'">Mark as paid</button>')+'</div></div></details>';}).join('');
},
customers:function(){
  var d=Store.D(),us=d.users.filter(function(u){return u.role!=='admin';});
  return (us.length?'<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Joined</th></tr></thead><tbody>'+us.map(function(u){var os=d.orders.filter(function(o){return o.userId===u.id&&o.paid;});return '<tr><td><b>'+esc(u.name)+'</b></td><td>'+esc(u.email)+'</td><td>'+esc(u.phone||'-')+'</td><td>'+os.length+'</td><td>'+M(os.reduce(function(s,o){return s+o.total;},0))+'</td><td>'+dateS(u.joined)+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="empty"><p>No customer accounts yet.</p></div>')+
  '<h2 class="mt">Messages</h2>'+(d.messages.length?d.messages.map(function(m){return '<div class="box msg"><b>'+esc(m.name)+'</b> <span class="muted sm">'+esc(m.email)+' - '+dateS(m.date)+'</span><p>'+esc(m.msg)+'</p></div>';}).join(''):'<p class="muted">No messages yet.</p>');
},
categories:function(){
  var d=Store.D(),custom=(d.customSubs||[]).map(function(c){return c.slug;});
  return '<p class="muted">Rename categories or add new ones. New categories appear in menus, filters and the product form straight away.</p>'+UI.depts.map(function(k){var c=COLLECTIONS[k];return '<div class="box"><h2>'+esc(c.short||c.name)+'</h2>'+c.subs.map(function(s){var n=Store.products(true).filter(function(p){return p.sub===s;}).length;return '<div class="row-l"><input class="cat-in" data-cat="'+s+'" value="'+esc(COLLECTIONS[s].name)+'" aria-label="Category name"><span class="muted sm">'+n+' product'+(n===1?'':'s')+'</span>'+(custom.indexOf(s)>-1&&!n?'<button class="btn btn-sm btn-danger-o" data-catdel="'+s+'">Remove</button>':'')+'</div>';}).join('')+'</div>';}).join('')+
  '<form class="box toolbar" id="cat-form"><b>Add a category</b><input name="name" placeholder="Category name" required><select name="dept">'+UI.depts.map(function(k){return '<option value="'+k+'">'+esc(COLLECTIONS[k].short||COLLECTIONS[k].name)+'</option>';}).join('')+'</select><button class="btn btn-glow" type="submit">Add category</button></form>';
},
discounts:function(){
  var l=Store.D().discounts;
  return '<p class="muted">Customers enter these codes in the cart or at checkout.</p><div class="tbl-wrap"><table class="tbl" id="dtbl"><thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Minimum spend (R)</th><th>Active</th><th></th></tr></thead><tbody>'+l.map(function(d,i){return '<tr><td><input class="dc" data-k="code" value="'+esc(d.code)+'" aria-label="Code"></td><td><select class="dc" data-k="type" aria-label="Type"><option value="percent"'+(d.type==='percent'?' selected':'')+'>Percent off</option><option value="amount"'+(d.type==='amount'?' selected':'')+'>Rand amount off</option><option value="shipping"'+(d.type==='shipping'?' selected':'')+'>Free delivery</option></select></td><td><input class="dc num" type="number" min="0" data-k="value" value="'+d.value+'" aria-label="Value"></td><td><input class="dc num" type="number" min="0" data-k="min" value="'+d.min+'" aria-label="Minimum"></td><td><label class="switch"><input class="dc" type="checkbox" data-k="active" '+(d.active?'checked':'')+' aria-label="Active"><span class="sw-ui"></span></label></td><td><button class="btn btn-sm btn-danger-o" data-ddel="'+i+'">Delete</button></td></tr>';}).join('')+'</tbody></table></div><button class="btn btn-glow" id="dadd">+ Add discount code</button>';
},
feeds:function(){
  return '<p class="muted">Import products, prices and stock from an authorised supplier file. Existing SKUs are updated; new SKUs are added. A server-side scheduled sync can post the same format automatically once the store has a backend.</p><div class="box"><h2>Import a feed</h2><p class="sm muted">Columns: <code>sku, name, sub, price, sale, stock, description, image</code>. CSV or JSON accepted. <code>sub</code> is a category slug such as <code>pens</code> or <code>headphones</code>.</p><input type="file" id="feedfile" accept=".csv,.json,text/csv,application/json"><textarea id="feedtext" rows="7" placeholder="Paste CSV or JSON here"></textarea><div class="row-gap"><button class="btn btn-glow" id="feedgo">Import</button><a class="btn btn-ghost" id="feedtpl" download="chigo-feed-template.csv" href="data:text/csv;charset=utf-8,'+encodeURIComponent('sku,name,sub,price,sale,stock,description,image\nCT-2001,Sample pen box,pens,99,79,40,A box of smooth pens,\n')+'">Download template</a></div><p id="feedmsg" class="muted" role="status"></p></div>';
},
settings:function(){
  var S=Store.settings(),pf=S.payfast;
  var f=function(n,l,v,ex){return '<label class="fld"><span>'+l+'</span><input name="'+n+'" value="'+esc(v)+'" '+(ex||'')+'></label>';};
  return '<form id="set-form" class="box co"><h2>Delivery</h2><div class="two">'+f('shipStandard','Standard delivery (R)',S.shipStandard,'type="number" min="0"')+f('shipExpress','Express delivery (R)',S.shipExpress,'type="number" min="0"')+'</div>'+f('freeShippingOver','Free standard delivery over (R)',S.freeShippingOver,'type="number" min="0"')+
  '<h2>Contact</h2><div class="two">'+f('whatsapp','WhatsApp number (digits, e.g. 27821234567)',S.whatsapp)+f('phone','Phone',S.phone)+'</div>'+f('email','Support email',S.email,'type="email"')+
  '<h2>PayFast</h2><div class="two"><label class="fld"><span>Mode</span><select name="pfmode"><option value="sandbox"'+(pf.mode==='sandbox'?' selected':'')+'>Sandbox (testing)</option><option value="live"'+(pf.mode==='live'?' selected':'')+'>Live</option></select></label>'+f('pfid','Merchant ID',pf.merchantId)+'</div><div class="two">'+f('pfkey','Merchant key',pf.merchantKey)+f('pfpass','Passphrase',pf.passphrase)+'</div><label class="switch-l"><input type="checkbox" name="testPayments" '+(S.testPayments?'checked':'')+'><span class="sw-ui"></span> Offer "Test payment" at checkout (turn off before launch)</label>'+
  '<h2>Admin password</h2>'+f('newpass','New password (leave blank to keep)','','type="password" autocomplete="new-password" minlength="8"')+
  '<div class="modal-actions"><button class="btn btn-danger-o" type="button" id="reset-all">Reset demo data</button><span class="grow"></span><button class="btn btn-glow" type="submit">Save settings</button></div></form>';
}};

R(/^\/admin$/,function(m,q){
  if(!Store.isAdmin())return gate();
  UI.meta('Admin');var tab=views[q.tab]?q.tab:'dashboard';
  return '<div class="wrap page adm"><div class="list-head"><div><h1>Admin</h1><p class="muted">Manage your store</p></div><div class="row-gap"><a class="btn btn-ghost" href="#/">View shop</a><button class="btn btn-ghost" id="logout">Log out</button></div></div><nav class="tabs scroll" aria-label="Admin sections">'+TABS.map(function(t){return '<a class="'+(t[0]===tab?'on':'')+'" href="#/admin?tab='+t[0]+'">'+t[1]+'</a>';}).join('')+'</nav>'+views[tab](q)+'</div>';
});

/* discount, category, feed, settings handlers */
function readDisc(){return $$('#dtbl tbody tr').map(function(tr){var g=function(k){return tr.querySelector('[data-k='+k+']');};return {code:g('code').value.trim().toUpperCase(),type:g('type').value,value:+g('value').value||0,min:+g('min').value||0,active:g('active').checked};}).filter(function(d){return d.code;});}
document.addEventListener('change',function(e){if(e.target.classList&&e.target.classList.contains('dc')){Store.saveDiscounts(readDisc());UI.toast('Discount codes saved.');}
  if(e.target.dataset&&e.target.dataset.cat){var d=Store.D(),v=e.target.value.trim();if(!v){UI.rerender();return;}d.renames[e.target.dataset.cat]=v;UI.applyCategories();Store.touch();UI.toast('Category renamed.');}
  if(e.target.id==='feedfile'&&e.target.files[0]){var r=new FileReader();r.onload=function(){$('#feedtext').value=r.result;};r.readAsText(e.target.files[0]);}});
document.addEventListener('click',function(e){var t=e.target,a;
  if(t.id==='dadd'){var l=readDisc();l.push({code:'NEWCODE'+(l.length+1),type:'percent',value:10,min:0,active:false});Store.saveDiscounts(l);UI.rerender();return;}
  if((a=t.closest('[data-ddel]'))){var l2=Store.D().discounts.slice();l2.splice(+a.dataset.ddel,1);Store.saveDiscounts(l2);UI.toast('Discount code deleted.');UI.rerender();return;}
  if((a=t.closest('[data-markpaid]'))){Store.markPaid(a.dataset.markpaid,'manual');UI.toast('Marked as paid.');UI.rerender();return;}
  if((a=t.closest('[data-catdel]'))){var d=Store.D(),s=a.dataset.catdel;d.customSubs=d.customSubs.filter(function(c){return c.slug!==s;});delete SUBS[s];delete COLLECTIONS[s];Object.keys(COLLECTIONS).forEach(function(k){var i=COLLECTIONS[k].subs.indexOf(s);if(i>-1&&k!==s)COLLECTIONS[k].subs.splice(i,1);});Store.touch();UI.toast('Category removed.');UI.rerender();return;}
  if(t.id==='feedgo'){var r=Store.importFeed($('#feedtext').value);$('#feedmsg').textContent=r.msg;UI.toast(r.msg,r.ok?'':'err');return;}
  if(t.id==='reset-all'){confirmBox('Reset all demo data?','This restores the sample catalogue and deletes all orders, customers, discount codes and settings you have changed.','Reset everything').then(function(ok){if(ok){Store.reset();UI.toast('Demo data restored.');location.hash='#/';}});}
});
document.addEventListener('submit',function(e){
  if(e.target.id==='cat-form'){e.preventDefault();var f=e.target,n=f.name.value.trim(),slug=Store.slugify(n);if(!slug||SUBS[slug]||COLLECTIONS[slug]){UI.toast('A category with that name already exists.','err');return;}Store.D().customSubs.push({slug:slug,name:n,dept:f.dept.value});UI.applyCategories();Store.touch();UI.toast('Added category '+n+'.');UI.rerender();return;}
  if(e.target.id==='set-form'){e.preventDefault();var s=e.target;
    var np=s.newpass.value;if(np&&np.length<8){UI.toast('Use a password with at least 8 characters.','err');return;}
    Store.saveSettings({shipStandard:+s.shipStandard.value||0,shipExpress:+s.shipExpress.value||0,freeShippingOver:+s.freeShippingOver.value||0,whatsapp:s.whatsapp.value.replace(/\D/g,''),phone:s.phone.value.trim(),email:s.email.value.trim(),testPayments:s.testPayments.checked,payfast:{mode:s.pfmode.value,merchantId:s.pfid.value.trim(),merchantKey:s.pfkey.value.trim(),passphrase:s.pfpass.value}});
    if(np)Store.setPassword(np);UI.toast('Settings saved.');}
});
})();
