/* Standalone portfolio demo. No remote requests, credentials or payments. */
(() => {
'use strict';
const el=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], main=el('main'), nav=el('nav');
const groups=[
 ['desk','运营工作台',[['desk','工作台概览','*']]],
 ['pay','支付管理',[['orders','创建支付订单','ao'],['checkout','聚合收银台','ao'],['results','支付结果','ao'],['transactions','交易查询与详情','ao']]],
 ['service','售后管理',[['after-sales','退款与撤销','ao']]],
 ['notify','通知管理',[['callbacks','通道回调','ao'],['notifications','商户通知','ao']]],
 ['recon','对账管理',[['batches','账单导入与批次','ao'],['reconciliation','差异处理','ao']]],
 ['merchant','商户管理',[['merchant-admin','商户资料','a'],['payment-config','支付方式配置','a']]],
 ['report','报表管理',[['report','日月交易汇总','*'],['merchant','商户交易明细','*']]],
 ['system','系统管理',[['audits','操作审计','ao'],['admin','角色权限','*'],['credential-config','证书与密钥','a']]]
];
const roles={ops:'平台运营员',admin:'平台管理员',merchant:'商户运营员'},roleKey='aggpay:role:'+location.pathname;
let role='ops';try{const a=sessionStorage.getItem(roleKey);if(Object.hasOwn(roles,a))role=a}catch{}
window.demoRole=()=>role;
const keys=Object.fromEntries(groups.flatMap(([g,_,entries])=>entries.map(([k,title,access])=>[k,{g,title,access}])));keys.login={title:'演示角色入口',g:'system',access:'*'};
const alias={home:'orders',audit:'audits','method-admin':'payment-config',credentials:'credential-config',refunds:'after-sales',revocations:'after-sales'};
const allowed=k=>!!keys[k]&&(keys[k].access==='*'||keys[k].access.includes(({admin:'a',ops:'o',merchant:'m'})[role]));
// Keep the original five interactive panels and their controls; new panels have explicit renderer ownership.
const preserved=new Set(['checkout','transactions','merchant','report','reconciliation']);
for(const n of all('main > section.view'))if(!preserved.has(n.id))n.remove();
for(const id of Object.keys(keys)){if(el('#'+id))continue;const n=document.createElement('section');n.className='view business-view';n.id=id;main.append(n)}
nav.setAttribute('aria-label','主导航');nav.id='businessNav';const hdr=el('main > header');hdr.innerHTML='<div class="crumb-wrap"><button class="menu-trigger" aria-expanded="false" aria-controls="businessNav">导航</button><span id="crumb">运营工作台</span></div><div class="demo-controls"><span class="demo-badge">本地模拟</span><label for="roleSelector">演示角色</label><select id="roleSelector"><option value="ops">平台运营员</option><option value="merchant">商户运营员 · M100</option><option value="admin">平台管理员</option></select></div>';
const user=el('.user');user.innerHTML='<b>业务交互原型</b><small>模拟业务日 · 2026-08-19</small><button class="switch-role" type="button">查看角色入口</button>';
el('#toast').setAttribute('role','status');el('#modal .modal').setAttribute('role','dialog');el('#modal .modal').setAttribute('aria-modal','true');el('#modal .modal').setAttribute('aria-label','业务详情');el('#modal .close').setAttribute('aria-label','关闭弹窗');
let active='',backFocus;const backdrop=el('#modal');
new MutationObserver(()=>{if(backdrop.classList.contains('open')){if(!backdrop.contains(document.activeElement)){backFocus=document.activeElement;el('#modal .close').focus()}}else if(backFocus?.isConnected){backFocus.focus();backFocus=null}}).observe(backdrop,{attributes:true,attributeFilter:['class']});
document.addEventListener('keydown',e=>{if(e.key!=='Tab'||!backdrop.classList.contains('open'))return;const f=all('#modal button:not([disabled]),#modal input:not([disabled]),#modal select:not([disabled]),#modal textarea:not([disabled])').filter(x=>x.getClientRects().length);if(!f.length)return;const a=document.activeElement;if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}});
const close=()=>{backdrop.classList.remove('open');el('#modalContent').replaceChildren()};
function menus(k){nav.replaceChildren();for(const [g,name,links]of groups){const valid=links.filter(([id])=>allowed(id));if(!valid.length)continue;const wrap=document.createElement('details');wrap.open=(g===keys[k]?.g||g==='desk'||(g==='pay'&&k==='desk'));wrap.className='nav-group';wrap.dataset.group=g;
 const summary=document.createElement('summary');summary.textContent=name;wrap.append(summary);for(const [id,title] of valid){const b=document.createElement('button');b.type='button';b.className='nav'+(id===k?' active':'');b.dataset.view=id;b.textContent=title;if(id===k)b.setAttribute('aria-current','page');b.onclick=()=>go(id);wrap.append(b)}nav.append(wrap)}}
function renderRoles(k,h){const opts=['ops','merchant','admin'];h.innerHTML='<div class="page-title"><div><span class="page-kicker">角色与权限</span><h2>'+(k==='login'?'选择演示身份':'角色权限说明')+'</h2><p>本地身份切换用于演示界面权限，不代表生产系统的身份认证。</p></div></div><div class="ops-grid role-grid">'+opts.map((r,i)=>'<article class="ops-card"><small>0'+(i+1)+'</small><h3>'+roles[r]+'</h3><p>'+({ops:'查看全平台交易、办理退款或当日撤销、复核差异、重试通知、导出报表和查看审计。',merchant:'以 M100 查看本商户的交易、已退金额、净收与日月报表，可导出，不能办理退款或修改配置。',admin:'在运营演示能力之外，可维护商户、配置通道并查看脱敏凭据示例。此处不管理真实证书。'})[r]+'</p><button class="'+(r===role?'secondary':'primary')+'" data-set-role="'+r+'">'+(r===role?'当前身份 · 进入工作台':'以此身份体验')+'</button></article>').join('')+'</div>';}
const payViews=new Set(['orders','results','after-sales','callbacks','notifications']),merchViews=new Set(['audits','merchant-admin','payment-config','credential-config']);
let flow;
function go(name,historyMode='push'){
 let id=alias[name]||name;if(!keys[id])id='desk';if(!allowed(id)){id='desk';toast('此演示角色没有该页面权限。')}
 if(active!==id)close();active=id;document.body.classList.remove('login-mode','nav-open');el('.menu-trigger').setAttribute('aria-expanded','false');
 menus(id);for(const s of all('section.view'))s.classList.toggle('visible',s.id===id);
 const h=el('#'+id);el('#crumb').textContent=(groups.find(g=>g[0]===keys[id].g)?.[1]||'系统管理')+' / '+keys[id].title;el('#roleSelector').value=role;
 if(payViews.has(id))window.payOps.render(id,h);
 else if(merchViews.has(id))window.merchantOps.render(id,h);
 else if(id==='desk'||id==='batches')window.ledgerOps.render(id,h);
 else if(id==='reconciliation')window.ledgerOps.decorateReconciliation?.();
 else if(id==='admin'||id==='login')renderRoles(id,h);
 if(['transactions','merchant','report','checkout','reconciliation'].includes(id))window.paymentState?.refresh();
 if(id==='report'){const title=el('#report .page-title h2');if(title)title.textContent=role==='merchant'?'本商户日月汇总':'平台交易统计';}
 if(historyMode!=='none'){try{const u=new URL(location.href);u.searchParams.set('view',id);u.searchParams.delete('state');if(u.href!==location.href)history[historyMode==='replace'?'replaceState':'pushState']({},'',u)}catch{}}
}
window.demoNavigate=go;
function changeRole(next){if(!Object.hasOwn(roles,next))return;close();role=next;try{sessionStorage.setItem(roleKey,role)}catch{}
 for(const id of ['desk','batches',...payViews,...merchViews])el('#'+id)?.replaceChildren();window.ledgerOps?.seedIfNeeded?.();window.paymentState?.refresh();go('desk','replace');}
el('#roleSelector').onchange=e=>changeRole(e.target.value);el('.switch-role').onclick=()=>go('login');
document.addEventListener('click',e=>{const b=e.target.closest('[data-set-role]');if(b)changeRole(b.dataset.setRole)});
el('.menu-trigger').onclick=e=>e.currentTarget.setAttribute('aria-expanded',String(document.body.classList.toggle('nav-open')));
window.addEventListener('popstate',()=>go(new URLSearchParams(location.search).get('view')||'desk','none'));
const chartAxis=el('#report .axis');
function spaceAxis(){if(!chartAxis)return;const ticks=[...chartAxis.children];const step=Math.max(1,Math.ceil(ticks.length/5));ticks.forEach((t,i)=>{const show=i===0||i===ticks.length-1||(i%step===0&&i<ticks.length-step/2);t.style.visibility=show?'visible':'hidden';t.title=t.textContent});}
if(chartAxis)new MutationObserver(spaceAxis).observe(chartAxis,{childList:true});
flow=setupPaymentFlow(orders,go,toast);window.ledgerOps?.seedIfNeeded?.();const r=new URLSearchParams(location.search),init=r.get('state');
go(init==='refund'?'transactions':init==='processing'?'reconciliation':r.get('view')||'desk','none');
if(init==='refund'&&allowed('transactions'))flow.openRefund('P20260819000001');
})();