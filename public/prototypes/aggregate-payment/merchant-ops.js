(function(g){
'use strict';
const role=()=>g.demoRole?.()||'admin', roles={admin:'平台管理员',ops:'平台运营员',merchant:'商户运营员'},users={admin:'admin',ops:'operator',merchant:'merchant_m100'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const q=(s,r=document)=>r.querySelector(s), vals=(a,v='')=>a.map(t=>{const [x,l]=Array.isArray(t)?t:[t,t];return '<option value="'+esc(x)+'" '+(x===v?'selected':'')+'>'+esc(l)+'</option>'}).join('');
const now=()=>new Date().toLocaleString('sv-SE').replace('T',' '),copy=v=>JSON.parse(JSON.stringify(v));
function names(){return [q('#channels .channel span')?.textContent.trim()||'沃支付','微信支付','支付宝']}
const channels=(wx=true,ali=true)=>names().map((name,i)=>({name,priority:i+1,enabled:i===0||(i===1?wx:ali)}));
const key='aggregate-merchant-v1:'+location.pathname;let state;
const mSeed=()=>{const src=typeof orders!=='undefined'?orders:[];return [{id:'M100',name:src[0]?.merchant||'北京联通营业厅',province:'北京',business:'话费充值',notify:'https://pay.bj.example/notify',status:'ACTIVE',channels:channels(),updated:'2026-08-18 16:20'},{id:'M200',name:src.find(o=>o.province==='上海')?.merchant||'上海联通营业厅',province:'上海',business:'宽带缴费',notify:'https://pay.sh.example/notify',status:'ACTIVE',channels:channels(true,false),updated:'2026-08-17 11:06'},{id:'M305',name:(src[0]?.merchant||'').includes('示例')?'广东示例商户':'广东联通终端商城',province:'广东',business:'终端销售',notify:'https://mall.gd.example/notify',status:'DISABLED',channels:channels(false,false),updated:'2026-08-12 09:48'}]};
function seededAudit(merchants){
 const records=[], seedOrders=typeof orders!=='undefined'?orders:[];
 const add=(when,r,action,type,target,result='成功')=>{if(!target)return;records.push({time:when,actor:users[r],role:roles[r],action,type,target,result,trace:'DEMO-HIST-'+String(records.length+1).padStart(4,'0')})};
 // Historical demo fixtures are snapshots, not new operations. Do not invent financial mutations.
 merchants.forEach((m,i)=>{const when=m.updated||'2026-08-17 09:00:00';add(when,'admin','商户资料维护','商户',m.id);if(i%3===0)add(when,'admin','保存支付方式','商户',m.id)});
 const fixtureOrders=seedOrders.length&&typeof g.aggregateFixtures?.orders==='function'?g.aggregateFixtures.orders(copy(seedOrders),copy(merchants)):seedOrders;
 fixtureOrders.filter((_,i)=>i<4||i%4===0).forEach((o,i)=>{
  const when=o.time||'2026-08-19 10:00:00';add(when,'ops','交易查询','支付订单',o.no||o.order);
  if(o.merchantId==='M100'||i===0)add(when,'merchant','交易查询','支付订单',o.no||o.order);
  // Emit only refund/reversal events already represented in the fixture order ledger.
  (o.history||[]).forEach(r=>add(r.time||when,'ops',r.kind==='撤销'?'撤销':'退款','售后单',r.id));
 });
 const portal=merchants.find(m=>m.id==='M100');if(portal){add('2026-08-19 10:35:21','merchant','交易明细导出','商户',portal.id);add('2026-08-19 10:36:09','merchant','跨商户查询','商户',portal.id,'拒绝')}
 return records.sort((a,b)=>b.time.localeCompare(a.time));
}
function init(){
 if(state)return;
 const base=mSeed(),fixture=g.aggregateFixtures?.merchants,full=typeof fixture==='function'?fixture(copy(base)):base;
 state={merchants:full,audit:[],serial:0};
 try{const x=JSON.parse(sessionStorage.getItem(key));if(Array.isArray(x?.merchants)&&Array.isArray(x?.audit))state=x}catch{}
 if(typeof fixture==='function'){
  // Merge by stable id; retain changed names, status, channel choices and new local merchants.
  const seen=new Set(state.merchants.map(m=>m.id));
  full.forEach(m=>{if(!seen.has(m.id)){state.merchants.push(m);seen.add(m.id)}});
  if(!state.auditFixturesV1){state.audit.push(...seededAudit(full));state.audit=state.audit.slice(0,300);state.auditFixturesV1=true}
  save();
 }
}
function save(){try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}}
const merchant=id=>(init(),state.merchants.find(m=>m.id===id||m.name===id||(m.aliases||[]).includes(id)));
g.demoMerchants=()=>{init();return copy(state.merchants)};
g.merchantChannels=(id,env='普通浏览器')=>{const m=merchant(id);if(!m||m.status!=='ACTIVE')return [];return m.channels.filter((c,i)=>(i===0||c.enabled)&&!(c.name==='支付宝'&&/微信|wechat|^wx$/i.test(env)&&!/普通/.test(env))).sort((a,b)=>a.priority-b.priority).map(c=>c.name)};
const safe=(t,len=40)=>{const s=String(t??'');return /^[\p{L}\p{N}\p{Zs}_./:()（）-]+$/u.test(s)&&!/(https?:|password|signature|secret|token)/i.test(s)?s.slice(0,len):'—'};
g.demoAudit=(action,details={})=>{init();const d=typeof details==='object'&&details?details:{target:details};state.audit.unshift({time:now(),actor:users[role()]||'demo',role:roles[role()]||'演示角色',action:safe(action),type:safe(d.type||'业务操作'),target:safe(d.target||d.id||d.no||'—',64),result:d.result&&['成功','失败','拒绝','处理中','已解决','已提交','已忽略','重复'].includes(d.result)?d.result:'成功',trace:'DEMO-AUD-'+String(++state.serial).padStart(6,'0')});if(state.audit.length>300)state.audit.length=300;save()};
const title=(h,s,a='')=>'<div class="page-title"><div><h2>'+esc(h)+'</h2><p>'+esc(s)+'</p></div>'+a+'</div>',btn=(i,t,c='primary')=>'<button type="button" class="'+c+'" id="'+i+'">'+esc(t)+'</button>',note=t=>'<div class="notice">'+esc(t)+'</div>',input=(i,l,v='',ph='')=>'<label>'+esc(l)+' <input id="'+i+'" value="'+esc(v)+'" placeholder="'+esc(ph)+'"></label>',select=(i,l,a,v='')=>'<label>'+esc(l)+' <select id="'+i+'">'+vals(a,v)+'</select></label>',cell=v=>'<td>'+esc(v)+'</td>',row=a=>'<tr>'+a.map(cell).join('')+'</tr>';
const table=(id,t,head)=>'<div class="table-card"><div class="table-tools"><b>'+esc(t)+'</b><span id="'+id+'Count"></span></div><div class="table-wrap"><table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody id="'+id+'Rows"></tbody></table></div><div class="pager" id="'+id+'Pager"></div></div>';
function page(h,id,list,render,n,p=1){const pages=Math.max(1,Math.ceil(list.length/10));p=Math.min(Math.max(1,p),pages);q('#'+id+'Count',h).textContent='共 '+list.length+' 条';q('#'+id+'Rows',h).innerHTML=list.slice((p-1)*10,p*10).map(render).join('')||'<tr><td colspan="'+n+'">没有符合条件的记录</td></tr>';q('#'+id+'Pager',h).innerHTML='每页 10 条　 第 '+p+' / '+pages+' 页　'+btn(id+'Prev','上一页','plain')+btn(id+'Next','下一页','plain');q('#'+id+'Prev',h).disabled=p===1;q('#'+id+'Next',h).disabled=p===pages;q('#'+id+'Prev',h).onclick=()=>page(h,id,list,render,n,p-1);q('#'+id+'Next',h).onclick=()=>page(h,id,list,render,n,p+1)}
const saveBtn='<p id="moError" role="alert" style="color:#b42318"></p><p style="text-align:right;margin-top:20px">'+btn('moSave','保存')+'</p>';
function modal(t,b){const m=q('#modal'),el=q('#modalContent');el.innerHTML='<h3>'+esc(t)+'</h3>'+b;m.classList.add('open');m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label',t);q('input:not([readonly]),select,button',el)?.focus();return el}
const close=()=>q('#modal').classList.remove('open'), err=(el,t)=>{q('#moError',el).textContent=t},deny=(h,t)=>{h.innerHTML=title(t,'系统管理')+note('当前角色无权访问该模块，请切换相应演示账号。')};
const prov=['北京','上海','广东','浙江','山西','江苏','山东','其他'],biz=['话费充值','宽带缴费','终端销售','其他'],known=(field,base)=>[...new Set([...base,...state.merchants.map(m=>m[field]).filter(Boolean)])],st=m=>m.status==='ACTIVE'?'正常':'停用';
const mask=x=>{try{return new URL(x).hostname.split('.').slice(0,2).join('.')+'…/notify'}catch{return '未配置'}};
function merchantAdmin(h){
 if(role()!=='admin')return deny(h,'商户管理');
 h.innerHTML=title('商户管理','商户与账户 / 商户资料',btn('createMerchant','录入商户'))+note('模拟商户资料和启停。配置仅影响本原型新增订单；不会改变历史付款与售后记录。')+
 '<div class="filter">'+input('maId','商户号','','M100')+input('maName','商户名称','','支持模糊查询')+select('merchantStatus','状态',[['ALL','全部状态'],['ACTIVE','正常'],['DISABLED','停用']],'ALL')+select('maBusiness','业务类型',[['ALL','全部业务'],...known('business',biz)],'ALL')+btn('merchantAdminSearch','查询')+btn('maReset','重置','plain')+'</div>'+table('merchantAdmin','商户列表',['商户号','商户名称','省市','业务类型','通知地址','开通通道','状态','更新时间','操作']);
 function render(){const id=q('#maId',h).value.trim().toUpperCase(),n=q('#maName',h).value.trim(),s=q('#merchantStatus',h).value,b=q('#maBusiness',h).value;page(h,'merchantAdmin',state.merchants.filter(m=>(!id||m.id.includes(id))&&(!n||m.name.includes(n))&&(s==='ALL'||m.status===s)&&(b==='ALL'||m.business===b)),m=>'<tr>'+[m.id,m.name,[m.province,m.city].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(' / '),m.business,mask(m.notify),m.channels.filter(c=>c.enabled).sort((a,b)=>a.priority-b.priority).map(c=>c.name).join(' / ')].map(cell).join('')+'<td><span class="tag '+(m.status==='ACTIVE'?'':'warning')+'">'+st(m)+'</span></td>'+cell(m.updated)+'<td>'+[['detail','查看'],['edit','维护'],['toggle',m.status==='ACTIVE'?'停用':'启用']].map(([op,t])=>'<button class="link" data-op="'+op+'" data-merchant="'+esc(m.id)+'">'+t+'</button>').join('')+'</td></tr>',9)}
 function form(m){const el=modal(m?'维护商户':'录入新商户','<label>商户号<input id="moId" '+(m?'readonly':'')+' maxlength="32" value="'+esc(m?.id||'')+'"></label>'+input('moName','商户名称',m?.name||'')+select('moProvince','省份',known('province',prov),m?.province||'北京')+input('moCity','城市（选填）',m?.city||'')+select('moBusiness','业务类型',known('business',biz),m?.business||biz[0])+input('moNotify','模拟异步通知地址',m?.notify||'https://merchant.example/notify')+'<p>示例地址仅作展示，不发送网络请求。请使用 .example 或 .example.invalid 演示地址。</p>'+saveBtn);
 q('#moSave',el).onclick=()=>{if(role()!=='admin')return err(el,'当前角色无权限');const id=q('#moId',el).value.trim().toUpperCase(),name=q('#moName',el).value.trim(),province=q('#moProvince',el).value,city=q('#moCity',el).value.trim(),business=q('#moBusiness',el).value,notify=q('#moNotify',el).value.trim();
 if(!/^M[A-Z0-9_-]{2,31}$/.test(id)||!name||name.length>60||city.length>40)return err(el,'请输入有效商户号（M 开头）与商户名称。');if(!m&&merchant(id))return err(el,'商户号已存在。');if(state.merchants.some(o=>o!==m&&o.name===name))return err(el,'商户名称已存在。');
 try{const u=new URL(notify);if(u.protocol!=='https:'||!(u.hostname.endsWith('.example')||u.hostname.endsWith('.example.invalid'))||u.username||u.password||u.search||u.hash)throw Error()}catch{return err(el,'请输入无用户名、密码或参数的 HTTPS .example 或 .example.invalid 演示地址。')}
 if(m){m.aliases=[...new Set([...(m.aliases||[]),m.name])];Object.assign(m,{name,province,city,business,notify,updated:now()})}else state.merchants.unshift({id,name,province,city,business,notify,status:'ACTIVE',channels:channels(false,false),updated:now()});demoAudit(m?'维护商户':'录入商户',{type:'商户',target:id});save();close();render()}
 }
 q('#merchantAdminSearch',h).onclick=render;q('#maReset',h).onclick=()=>{q('#maId',h).value=q('#maName',h).value='';q('#merchantStatus',h).value=q('#maBusiness',h).value='ALL';render()};q('#createMerchant',h).onclick=()=>form(null);
 q('tbody',h).onclick=e=>{const b=e.target.closest('[data-merchant]');if(!b||role()!=='admin')return;const m=merchant(b.dataset.merchant);if(!m)return;
 if(b.dataset.op==='edit')return form(m);
 if(b.dataset.op==='detail')return modal('商户详情','<dl><dt>商户号 · 商户名称</dt><dd>'+esc(m.id)+' · '+esc(m.name)+'</dd><dt>省份 · 业务</dt><dd>'+esc([m.province,m.city].filter(Boolean).join(' / '))+' · '+esc(m.business)+'</dd><dt>状态</dt><dd>'+st(m)+'</dd><dt>模拟通知地址</dt><dd style="overflow-wrap:anywhere">'+esc(m.notify)+'</dd><dt>启用通道</dt><dd>'+esc(m.channels.filter(c=>c.enabled).sort((a,b)=>a.priority-b.priority).map(c=>c.name).join(' / '))+'</dd></dl><p>接口标识：APP-'+esc(m.id)+'-••••-9C2A（虚构示例）</p><p>仅本商户交易与报表。</p>');
 const next=m.status==='ACTIVE'?'DISABLED':'ACTIVE',el=modal(next==='ACTIVE'?'启用商户':'停用商户','<p>'+esc(m.name)+'（'+esc(m.id)+'）</p><p>'+(next==='ACTIVE'?'允许新订单按已保存配置发起。':'拒绝该商户的新订单，历史交易及售后不变。')+'</p>'+saveBtn);
 q('#moSave',el).onclick=()=>{if(role()!=='admin')return;m.status=next;m.updated=now();demoAudit(next==='ACTIVE'?'启用商户':'停用商户',{type:'商户',target:m.id});save();close();render()}
 };render()
}
let currentMerchant='M100';
function methods(h){if(role()!=='admin')return deny(h,'支付方式配置');
 h.innerHTML=title('支付方式配置','商户与账户 / 收银台渠道')+note('仅为本地配置演示。平台默认支付方式始终可用；微信内隐藏支付宝，微信支付使用公众号支付。保存的开通状态和优先级仅对新增订单生效。')+
 '<div class="filter">'+select('configMerchant','商户',state.merchants.map(m=>[m.id,m.id+' · '+m.name]),currentMerchant)+select('configEnv','客户端环境',['普通浏览器','微信内浏览器'])+btn('previewCheckout','预览可用渠道','secondary')+'</div><div id="moChannels"></div><p>'+btn('saveChannelConfig','保存支付方式')+'</p><p id="configFeedback" role="status"></p>';
 function render(){const m=merchant(q('#configMerchant',h).value);if(!m)return;currentMerchant=m.id;
 q('#moChannels',h).innerHTML='<div class="table-card"><div class="table-tools"><b>'+esc(m.name)+'</b><span>'+st(m)+'</span></div><div class="table-wrap"><table style="min-width:580px"><thead><tr><th>支付方式</th><th>场景</th><th>启用</th><th>排序优先级</th></tr></thead><tbody>'+m.channels.map((c,i)=>'<tr>'+cell(c.name)+cell(c.name==='微信支付'?'H5 / 公众号支付':c.name==='支付宝'?'H5（微信内隐藏）':'H5 默认')+'<td><label><input type="checkbox" aria-label="'+esc(c.name)+'启用" data-channel="'+esc(c.name)+'" '+(c.enabled?'checked ':'')+(i===0?'disabled':'')+'>'+ (i===0?'默认启用':'启用')+'</label></td><td><select class="priority" aria-label="'+esc(c.name)+'优先级" data-priority="'+esc(c.name)+'">'+vals([['1','1（最优先）'],['2','2'],['3','3']],String(c.priority))+'</select></td></tr>').join('')+'</tbody></table></div></div>';q('#configFeedback',h).textContent='';
 }
 q('#configMerchant',h).onchange=render;q('#saveChannelConfig',h).onclick=()=>{if(role()!=='admin')return;const m=merchant(q('#configMerchant',h).value);if(!m)return;const cs=m.channels.map((c,i)=>({...c,enabled:i===0||q('[data-channel="'+c.name+'"]',h).checked,priority:Number(q('[data-priority="'+c.name+'"]',h).value)}));const feedback=q('#configFeedback',h);if(new Set(cs.map(c=>c.priority)).size!==3){feedback.textContent='三个支付方式的优先级不能重复。';return}m.channels=cs;m.updated=now();demoAudit('保存支付方式',{type:'商户',target:m.id});save();feedback.textContent='已保存。新订单将按以上配置展示。'};
 q('#previewCheckout',h).onclick=()=>{const m=merchant(q('#configMerchant',h).value),env=q('#configEnv',h).value,cs=g.merchantChannels(m?.id,env);modal('收银台可用方式预览','<p>'+esc(m?.name)+' · '+esc(env)+'（已保存配置）</p>'+(cs.length?'<ol>'+cs.map(c=>'<li>'+esc(c)+(c==='微信支付'&&env.startsWith('微信')?' · 公众号支付':' · H5')+'</li>').join('')+'</ol>':'<p>当前商户停用，不可发起新订单。</p>')+'<p>模拟预览，不创建订单。保存后即可在新增订单的实际收银台体验。</p>')};render()
}
function keys(h){if(role()!=='admin')return deny(h,'证书与密钥');const cs=names().map((n,i)=>[n,'DEMO '+n+'凭据',['应用证书','平台公钥','商户私钥'][i],['SHA256 · 9F:21:••:8C','SERIAL · 72C4••91','KEY-ID · ALI••6B2'][i],'2026-01-01','2027-01-01','演示有效']);
 h.innerHTML=title('证书与密钥','系统管理 / 接入凭据（只读模拟）')+note('以下均为虚构脱敏样例，不读取真实密钥，不提供新增、下载、轮换或生产签约功能。生产环境需要安全存储与双人复核。')+'<div class="filter">'+select('creChannel','支付通道',[['ALL','全部通道'],...names()],'ALL')+select('creType','凭据类型',[['ALL','全部类型'],'应用证书','平台公钥','商户私钥'],'ALL')+btn('credentialSearch','查询')+'</div>'+table('credential','脱敏凭据样例',['通道','凭据名称','类型','指纹摘要','模拟生效日期','模拟到期日期','状态','操作']);
 function render(){const c=q('#creChannel',h).value,t=q('#creType',h).value;page(h,'credential',cs.filter(r=>(c==='ALL'||r[0]===c)&&(t==='ALL'||r[2]===t)),r=>'<tr>'+r.map(cell).join('')+'<td><button class="link credential-detail" data-channel="'+esc(r[0])+'">查看</button></td></tr>',8)}
 q('#credentialSearch',h).onclick=render;q('tbody',h).onclick=e=>{const b=e.target.closest('[data-channel]');if(!b)return;const c=cs.find(r=>r[0]===b.dataset.channel);if(!c)return;demoAudit('查看脱敏凭据',{type:'凭据',target:c[0]});modal('凭据详情（虚构）','<p>'+esc(c[1])+'</p><dl><dt>脱敏指纹</dt><dd>'+esc(c[3])+'</dd><dt>模拟有效期</dt><dd>'+esc(c[4])+' 至 '+esc(c[5])+'</dd></dl><p>不含真实私钥、完整证书、签名或生产凭证。</p>')};render()
}
function audit(h){if(role()==='merchant')return deny(h,'操作审计');
 h.innerHTML=title('操作审计','系统管理 / 演示历史与本次操作')+note('包含模拟历史样例（DEMO-HIST）和本次本地操作（DEMO-AUD），不记录密码、签名、完整密钥、通知地址或请求原文。')+'<div class="filter">'+input('audTarget','动作或目标')+select('audRole','操作角色',[['ALL','全部角色'],...Object.values(roles)],'ALL')+select('audResult','结果',[['ALL','全部结果'],'成功','失败','拒绝','处理中','已解决','已提交','已忽略','重复'],'ALL')+btn('auditSearch','查询')+btn('auditExport','导出','secondary')+'</div>'+table('audit','操作记录',['时间','操作人','角色','动作','目标类型','目标编号','结果','追踪编号']);
 const columns=r=>[r.time,r.actor,r.role,r.action,r.type,r.target,r.result,r.trace],filtered=()=>state.audit.filter(r=>{const t=q('#audTarget',h).value.trim(),rf=q('#audRole',h).value,s=q('#audResult',h).value;return (!t||(r.action+' '+r.target).includes(t))&&(rf==='ALL'||r.role===rf)&&(s==='ALL'||r.result===s)}),render=()=>page(h,'audit',filtered(),r=>row(columns(r)),8);
 q('#auditSearch',h).onclick=render;q('#auditExport',h).onclick=()=>{if(typeof downloadTable==='function')downloadTable('操作审计',[['时间','操作人','角色','动作','目标类型','目标编号','结果','追踪编号'],...filtered().map(columns)]);demoAudit('审计导出',{type:'操作审计',target:'本地文件'});render()};render()
}
g.merchantOps={render(view,host){init();if(!host)return;switch(view){case 'merchant-admin':return merchantAdmin(host);case 'payment-config':case 'method-admin':return methods(host);case 'credential-config':case 'credentials':return keys(host);case 'audits':case 'audit':return audit(host)}},auditRows:()=>{init();return role()==='merchant'?[]:copy(state.audit)}};
})(window);




