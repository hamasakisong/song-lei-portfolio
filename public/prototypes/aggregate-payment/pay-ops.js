(function(){
'use strict';
const q=(s,r=document)=>r.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state=()=>window.paymentState, role=()=>window.demoRole?.()||'ops';
const th=a=>'<thead><tr>'+a.map(v=>'<th>'+esc(v)+'</th>').join('')+'</tr></thead>';
const td=a=>a.map(v=>'<td>'+esc(v)+'</td>').join('');
const btn=(action,label,val,key='no')=>'<button class="link" data-pay-action="'+action+'" data-'+key+'="'+esc(val)+'">'+label+'</button>';
let active=null,host=null,filter='',pages={};
function panel(title,note,html){return '<div class="page-title"><div><h2>'+title+'</h2><p>'+note+'</p></div><span class="badge">本地模拟</span></div>'+html;}
function table(head,rows,key='main'){const total=Math.max(1,Math.ceil(rows.length/10)),page=pages[key]=Math.min(total,Math.max(1,pages[key]||1));return '<div class="table-wrap"><table>'+th(head)+'<tbody>'+ (rows.slice((page-1)*10,page*10).join('')||'<tr><td colspan="'+head.length+'">暂无符合条件的记录</td></tr>')+'</tbody></table></div><div class="pager">共 '+rows.length+' 条 · 每页 10 条 · '+page+' / '+total+' 页 <button data-pay-action="prev" data-key="'+key+'" '+(page<=1?'disabled':'')+'>上一页</button> <button data-pay-action="next" data-key="'+key+'" '+(page>=total?'disabled':'')+'>下一页</button></div>'}
function filterRows(rows){return rows.filter(r=>!filter||r.join(' ').includes(filter))}
const search=label=>'<div class="filter" style="margin-bottom:20px"><label>'+label+'<input id="payOpsSearch" value="'+esc(filter)+'"></label><button data-pay-action="query" class="primary">查询</button><button class="plain" data-pay-action="reset">重置</button></div>';
function render(view,target,reset=true){if(!state()||!target)return;active=view;host=target;if(reset){filter='';pages={}}const s=state(),rows=s.orders(),allowed=role()!=='merchant',money=s.money;let content='';
if(view==='orders'){
const ms=window.demoMerchants?.()||[{id:'M100',name:rows[0]?.merchant||'北京联通营业厅',province:'北京'},{id:'M200',name:'上海联通营业厅',province:'上海'}];
content=panel('支付订单','创建订单后进入聚合收银台；演示日期 '+s.day,allowed?'<div class="form-card"><h3>创建演示订单</h3><div class="form-grid"><label>商户<select id="opsMerchant">'+ms.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'（'+esc(m.id)+'）</option>').join('')+'</select></label><label>商户订单号<input id="opsOrder" value="DEMO'+Date.now()+'"></label><label>商品名称<input id="opsProduct" value="联通话费充值"></label><label>订单金额（分）<input id="opsAmount" inputmode="numeric" value="1999"></label><label>客户端环境<select id="opsEnv"><option>普通浏览器</option><option>微信内浏览器</option></select></label></div><p id="opsCreateError" role="alert"></p><button class="primary" data-pay-action="create">创建订单并进入收银台</button></div>':'<p class="notice">商户运营员只读，可在商户交易页查看自身交易。</p>');
content+='<div class="form-card"><h3>订单记录</h3>'+search('订单号 / 商户名称')+table(['商户','订单号','支付单号','金额','订单状态','操作'],filterRows(rows.map(o=>[o.merchant,o.order,o.no,money(o.amount),s.label(o.status)] )).map(a=>'<tr>'+td(a)+'<td>'+btn('ledger','详情',a[2])+(allowed&&rows.find(o=>o.no===a[2])?.status==='PENDING'?btn('openCheckout','进入收银台',a[2]):'')+'</td></tr>'))+'</div>';
}
if(view==='results'){
const o=s.current();content=panel('支付结果','仅显示本地模拟订单，不产生实际扣款或通知。','<div class="form-card">'+(o?'<h3>'+esc(s.label(o.status))+'</h3><p>商户：'+esc(o.merchant)+'</p><p>订单号：'+esc(o.order)+'</p><p>平台支付单号：'+esc(o.no)+'</p><p>订单金额：'+esc(money(o.amount))+'</p><p>支付方式：'+esc(o.channel||'—')+'</p>':'<p>尚未创建或选择订单。</p>')+'<button class="secondary" data-pay-action="merchantReturn">返回商户模拟页面</button> '+(allowed?'<button class="plain" data-pay-action="checkout">返回收银台</button>':'')+'</div>');
}
if(view==='after-sales'){
const records=rows.flatMap(o=>o.history.map(h=>[o.no,o.merchant,h.id,h.kind||'退款',money(h.n),h.time,h.reason]));
content=panel('售后管理','退款一年内可多次申请；撤销仅限演示当日全额且未退款。','<div class="form-card"><h3>可售后订单</h3>'+search('订单号 / 商户')+table(['商户','支付单号','支付金额','已退金额','订单状态','可执行操作'],filterRows(rows.filter(o=>s.canRefund(o)).map(o=>[o.merchant,o.no,money(o.amount),money(o.refund),s.label(o.status)])).map(a=>'<tr>'+td(a)+'<td>'+btn('refund','申请退款',a[1])+(s.canRevoke(rows.find(o=>o.no===a[1]))?btn('revoke','当日撤销',a[1]):'')+'</td></tr>'))+'</div><div class="form-card"><h3>退款及撤销记录</h3>'+table(['支付单号','商户','售后单号','类型','金额','时间','原因'],filterRows(records).map(a=>'<tr>'+td(a)+'</tr>'),'history')+'</div>');
}
if(view==='callbacks'){
content=panel('通道回调','通过/未通过仅为演示结果，不执行真实签名验证。重复通道流水不重复记账。','<div class="form-card"><h3>模拟回调校验</h3><div class="form-grid"><label>关联订单<select id="callbackOrder">'+rows.filter(o=>o.status==='PENDING'||o.channel).map(o=>'<option value="'+esc(o.no)+'">'+esc(o.no)+' · '+esc(s.label(o.status))+'</option>').join('')+'</select></label><label>模拟结果<select id="callbackMode"><option value="valid">签名有效、金额一致</option><option value="invalid">签名校验未通过</option><option value="amount">金额不一致</option></select></label></div><button class="primary" id="submitCallback" data-pay-action="callback">提交模拟回调</button></div><div class="form-card"><h3>回调记录</h3>'+search('平台支付单号 / 通道 / 处理状态')+table(['回调单号','支付单号','通道','金额','处理结果','说明','时间'],filterRows(s.callbacks().map(c=>[c.id,c.no,c.channel,money(c.amount),c.state,c.reason,c.time])).map(a=>'<tr>'+td(a)+'</tr>'))+'</div>');
}
if(view==='notifications'){
content=panel('商户通知','初次投递失败后最多重试三次。仅本地记录，不发送 HTTP 请求。','<div class="form-card"><h3>异步通知记录</h3>'+search('平台支付单号 / 商户 / 状态')+table(['支付单号','商户','事件','尝试次数','投递状态','操作'],s.notifications().filter(n=>!filter||[n.no,n.merchant,n.kind,n.state].join(' ').includes(filter)).map(n=>'<tr>'+td([n.no,n.merchant,n.kind,n.attempt,n.state])+'<td>'+btn('notify-detail','查看投递详情',n.id,'id')+(n.state==='已送达'||n.state==='已失败'?'':btn('notify-success',n.attempt?'重试成功':'模拟成功',n.id,'id')+btn('notify-fail',n.attempt?'重试超时':'模拟超时',n.id,'id'))+'</td></tr>'))+'</div>');
}
if(!content)return;host.innerHTML=content;host.onclick=click;
}
function click(e){const b=e.target.closest('[data-pay-action]');if(!b)return;const a=b.dataset.payAction,s=state(),no=b.dataset.no,id=b.dataset.id;
const key=b.dataset.key||'main';switch(a){case'prev':pages[key]=Math.max(1,(pages[key]||1)-1);break;case'next':pages[key]=(pages[key]||1)+1;break;case'query':filter=q('#payOpsSearch',host)?.value.trim()||'';pages={};break;case'reset':filter='';pages={};break;
case'ledger':s.ledger(no);return;case'refund':s.refund(no,false);return;case'revoke':s.refund(no,true);return;case'openCheckout':s.select(no);s.go('checkout');return;
case'checkout':s.go('checkout');return;case'merchantReturn':s.go('merchant');return;
case'create':{const mid=q('#opsMerchant',host).value,m=window.demoMerchants?.().find(x=>x.id===mid),amount=q('#opsAmount',host).value.trim(),product=q('#opsProduct',host).value.trim(),order=q('#opsOrder',host).value.trim();if(!/^\d+$/.test(amount)||!Number.isSafeInteger(+amount)||+amount<=0||!order||!product){q('#opsCreateError',host).textContent='请填写订单号、商品及正整数金额（分）';return}if(s.create({merchantId:mid,merchant:m?.name,province:m?.province,order,product,amount:+amount,environment:q('#opsEnv',host).value})){s.go('checkout');return}q('#opsCreateError',host).textContent='无法创建，请检查商户状态或是否有未支付订单';return;}
case'callback':{const o=s.orders().find(o=>o.no===q('#callbackOrder',host).value);if(!o)return;const mode=q('#callbackMode',host).value;s.callback(o.no,o.channel||o.allowed?.[0]||'沃支付',mode!=='invalid',mode==='amount'?o.amount+1:o.amount);break;}
case'notify-success':s.delivery(id,true);break;case'notify-fail':s.delivery(id,false);break;
case'notify-detail':{const n=s.notifications().find(x=>x.id===id);if(!n)return;s.modal('<h3>投递详情</h3><p>'+esc(n.no)+' · '+esc(n.kind)+' · '+esc(n.state)+'</p><p>初次投递 + 最多三次重试。</p><ol>'+n.history.map(h=>'<li>第 '+h.attempt+' 次 · '+esc(h.result)+' · '+esc(h.time)+'</li>').join('')+'</ol>');return;}
default:return;}render(active,host,false);}
function init(){const checkout=q('.checkout-card'),pay=q('#payButton');if(!checkout||!pay||q('#failPayment'))return;const box=document.createElement('div');box.style.cssText='display:flex;flex-wrap:wrap;gap:10px;margin:12px 0';box.innerHTML='<button class="plain" id="failPayment">模拟支付失败</button><button class="plain" id="cancelPayment">取消支付</button><button class="secondary" id="viewPayResult">查看支付结果</button>';pay.after(box);q('#failPayment').onclick=()=>{if(state().cancel('FAILED'))state().go('results')};q('#cancelPayment').onclick=()=>{if(state().cancel('CANCELLED'))state().go('results')};q('#viewPayResult').onclick=()=>state().go('results');}
window.payOps={render,init,update:()=>{init();const p=state()?.current()?.status==='PENDING';for(const id of ['#failPayment','#cancelPayment']){const x=q(id);if(x)x.disabled=!p||role()==='merchant'}if(host?.classList.contains('visible'))render(active,host,false);}};
})();
