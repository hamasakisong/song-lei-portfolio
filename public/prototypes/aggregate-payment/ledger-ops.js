(function(){
'use strict';
const q=(s,r=document)=>r.querySelector(s), qa=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'¥'+(n/100).toFixed(2);
const key='aggregate-ledger-v1:'+location.pathname;
let batches=[];
try{batches=JSON.parse(sessionStorage.getItem(key))||[]}catch{}
function persist(){try{sessionStorage.setItem(key,JSON.stringify(batches))}catch{}}
const store=()=>window.paymentState;
const role=()=>window.demoRole?.()||'ops', allowed=()=>['admin','ops'].includes(role());
const navigate=view=>window.demoNavigate?window.demoNavigate(view):q('.nav[data-view="'+view+'"]')?.click();
const header=(title,caption)=>'<div class="page-title"><div><h2>'+title+'</h2><p>'+caption+'</p></div><span class="badge">本地模拟</span></div>';
const card=(label,n,sub)=>'<div><small>'+label+'</small><b>'+esc(n)+'</b><em>'+sub+'</em></div>';
const table=(header,rows)=>'<div class="table-wrap"><table><thead><tr>'+header.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+(rows.length?'':'<tr><td colspan="'+header.length+'">暂无符合条件的记录</td></tr>')+'</tbody></table></div>';
const row=values=>'<tr>'+values.map(s=>'<td>'+esc(s)+'</td>').join('')+'</tr>';
const settled=o=>['PAID','PARTIALLY_REFUNDED','REFUNDED','REVOKED'].includes(o.status);
const reversed=o=>o.status==='REVOKED';
const scoped=()=>store()?.orders()||[];
const diffs=()=>store()?.diffs()||[];
const entries=typeof document!=='undefined'?qa('#channels .channel').map(b=>[String(b.dataset.channel||''),q('span',b)?.textContent.trim()]).filter(x=>x[0]&&x[1]):[];
const channelMap=new Map(entries.length?entries:[['WOPAY','沃支付'],['WECHAT','微信支付'],['ALIPAY','支付宝']]);
const firstChannel=channelMap.get('PLATFORM')||channelMap.get('WOPAY')||'沃支付';
const norm=s=>{const v=String(s??'').trim(),u=v.toUpperCase();if(['WOPAY','WO_PAY','PLATFORM','沃支付','平台支付'].includes(u))return firstChannel;if(['WECHAT','WECHATPAY','WECHAT_PAY','微信','微信支付'].includes(u))return channelMap.get('WECHAT')||'微信支付';if(['ALIPAY','支付宝'].includes(u))return channelMap.get('ALIPAY')||'支付宝';return channelMap.get(u)||v};
const channels=Array.from(channelMap.values());
const code=s=>Array.from(channelMap).find(([,label])=>label===norm(s))?.[0];
const paid=o=>(o.paidTime||o.time||'').slice(0,10);
const ledgerDay=()=>store()?.day||'2026-08-19';
const audit=(a,b)=>window.demoAudit?.(a,{target:b,type:'对账批次',result:'成功'});
const batchDate=b=>b.day;
const currentDiffs=b=>diffs().filter(d=>d.batchId===b.id);
function batchState(b){const d=currentDiffs(b);return !d.length||d.every(x=>x.state==='已解决')?'已完成':d.some(x=>x.state==='处理中')?'复核中':'待复核'}
function dashboard(host){
 const orders=scoped(), captured=orders.filter(settled), sum=captured.reduce((a,o)=>a+o.amount,0), refunds=captured.reduce((a,o)=>a+(reversed(o)?o.amount:o.refund||0),0), pending=orders.filter(o=>o.status==='PENDING').length;
 const d=allowed()?diffs().filter(x=>x.state!=='已解决').length:0;
 const grouped=channels.map(c=>{const rs=captured.filter(o=>norm(o.channel)===c);return [c,rs.length,money(rs.reduce((a,o)=>a+o.amount,0)),money(rs.reduce((a,o)=>a+(reversed(o)?o.amount:o.refund||0),0)),money(rs.reduce((a,o)=>a+o.amount-(reversed(o)?o.amount:o.refund||0),0))]});
 host.innerHTML=header('运营工作台','运营管理 / 交易概览')+'<p class="notice">所有数据来自当前浏览器的模拟交易账本；统计为样例累计，不代表真实结算。</p><div class="stats">'+card('累计支付金额',money(sum),captured.length+' 笔已支付（含售后）')+card('累计退款及撤销',money(refunds),'按订单实际售后金额')+card('净收金额（模拟）',money(sum-refunds),'支付总额扣除售后')+'</div><div class="stats">'+card('待支付订单',pending,'尚未确认支付')+card('待处理差异',allowed()?d:'—',allowed()?'待处理与处理中':'仅平台可见')+card('对账批次',allowed()?batches.length:'—',allowed()?'当前会话新增批次':'仅平台可见')+'</div><div class="table-card"><div class="table-tools"><b>支付方式概览</b><span>关联同一交易账本</span></div>'+table(['通道','支付笔数','支付金额','退款及撤销','净收金额'],grouped.map(row))+'</div><div class="table-card" style="margin-top:16px"><div class="table-tools"><b>异常待办与业务入口</b><span>点击进入处理页面</span></div><div style="padding:16px;display:flex;gap:12px;flex-wrap:wrap"><button class="secondary" data-ledger-nav="'+(allowed()?'transactions':'merchant')+'">查询交易（'+orders.length+' 笔）</button>'+(allowed()?'<button class="secondary" data-ledger-nav="reconciliation">差异处理（'+d+' 项）</button><button class="secondary" data-ledger-nav="batches">账单与对账批次</button><button class="secondary" data-ledger-nav="notifications">商户通知</button><button class="secondary" data-ledger-nav="after-sales">售后记录</button>':'')+'</div></div>';
 qa('[data-ledger-nav]',host).forEach(b=>b.onclick=()=>navigate(b.dataset.ledgerNav));
}
const csvHeader='paymentNo,channelCode,channelTradeNo,totalAmountFen,tradeTime,status';
function parseCSV(text){
 const rows=[]; let row=[],value='',quoted=false;
 text=String(text).replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){
   const c=text[i];
   if(quoted){if(c==='"'){if(text[i+1]==='"'){value+='"';i++}else quoted=false}else value+=c}
   else if(c==='"'&&!value)quoted=true;
   else if(c===','){row.push(value.trim());value=''}
   else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(value.trim());if(row.some(Boolean))rows.push(row);row=[];value=''}
   else value+=c;
 }
 if(quoted)throw new Error('CSV 引号未闭合');row.push(value.trim());if(row.some(Boolean))rows.push(row);
 if(!rows.length||rows.shift().join(',')!==csvHeader)throw new Error('CSV 表头不符，请使用模板');
 if(!rows.length)throw new Error('账单至少需一条明细；没有交易时请勿导入空账单');
 if(rows.length>10000)throw new Error('演示单次最多 10,000 条');
 return rows.map((a,i)=>{if(a.length!==6)throw new Error('第 '+(i+2)+' 行必须为六列');const [no,ch,serial,amount,time,status]=a;const channel=norm(ch);
   if(!no||!serial||!channels.includes(channel)||!/^\d+$/.test(amount)||!Number.isSafeInteger(Number(amount))||Number(amount)<=0||!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/.test(time)||Number.isNaN(Date.parse(time.replace(' ','T')))||!['SUCCESS','PAID'].includes(status))throw new Error('第 '+(i+2)+' 行存在无效字段，仅支持成功支付、正整数分，日期格式 YYYY-MM-DD HH:mm:ss');
   return {no,channel,serial,amount:Number(amount),time,status}
 });
}
const getSerial=o=>o.channelTradeNo||o.channelTradeId||o.tradeNo||o.channelSerial||o.channelFlow||'SIM-'+o.no;
function reconcile(text,channel,day,name,options={}){channel=norm(channel);
 if(!allowed())throw new Error('当前角色无导入权限');if(!channels.includes(channel)||!day)throw new Error('请选择账单通道与日期');
 if(batches.some(b=>b.day===day&&norm(b.channel)===channel))throw new Error('该账单日及通道已导入，请勿重复');
 const entries=parseCSV(text);
 if(entries.some(x=>x.channel!==channel||x.time.slice(0,10)!==day))throw new Error('文件明细必须属于选定通道及账单日期');
 if(new Set(entries.map(x=>x.no)).size!==entries.length||new Set(entries.map(x=>x.serial)).size!==entries.length)throw new Error('账单内支付单号或通道流水号重复');
 const locals=scoped().filter(o=>settled(o)&&norm(o.channel)===channel&&paid(o)===day), localMap=new Map(locals.map(o=>[o.no,o])), entryMap=new Map(entries.map(e=>[e.no,e]));
 const batch={id:'RB-DEMO-'+String(batches.length+1).padStart(4,'0'),day,channel,name:String(name||'本地样例'),imported:options.imported||new Date().toISOString(),source:options.seed?'fixture':'manual',rows:[],localTotal:locals.reduce((s,o)=>s+o.amount,0),channelTotal:entries.reduce((s,e)=>s+e.amount,0)};
 function add(o,e,type){
   const item={no:e?.no||o.no,serial:e?.serial||getSerial(o),local:o?.amount||0,channelAmount:e?.amount||0,type};
   if(type!=='一致'){
     item.diffId=batch.id+'-D'+String(batch.rows.length+1).padStart(3,'0');
     diffs().push({fields:[item.diffId,item.no,channel,money(item.local),money(item.channelAmount),type],state:'待处理',batchId:batch.id,merchant:o?.merchant||''});
   }
   batch.rows.push(item);
 }
 entries.forEach(e=>{let o=localMap.get(e.no);add(o,e,!o?'通道单边':o.amount!==e.amount?'金额不符':getSerial(o)!==e.serial?'流水号不符':'一致')});
 locals.filter(o=>!entryMap.has(o.no)).forEach(o=>add(o,null,'本地单边'));
 batches.unshift(batch);persist();store().save();store().refresh();if(!options.seed)audit('对账导入',batch.id);
 return batch;
}
function makeSample(channel,day){channel=norm(channel);
 const os=scoped().filter(o=>settled(o)&&norm(o.channel)===channel&&paid(o)===day);
 const fields=os.map((o,i)=>[o.no,code(channel),getSerial(o),o.amount+(i===0?100:0),o.paidTime||o.time,'SUCCESS'].join(','));
 fields.push(['SIM-ONLY-'+day,code(channel),'SIM-CLEAR-'+day,2000,day+' 10:00:00','SUCCESS'].join(','));
 return csvHeader+'\r\n'+fields.join('\r\n')+'\r\n';
}
function seedIfNeeded(){
 if(window.aggregateFixtures?.version!==3||!allowed()||!store())return {batches:batches.length,diffs:diffs().length};
 const marker=key+':fixture3';
 try{if(sessionStorage.getItem(marker)==='yes')return {batches:batches.length,diffs:diffs().length}}catch{}
 const groups=new Map();
 for(const o of scoped()){
  const day=paid(o),channel=norm(o.channel);
  // Keep the documented 8/19 WeChat import demo available.
  if(!settled(o)||!day||!channels.includes(channel)||day>=ledgerDay())continue;
  const k=day+'|'+channel;
  if(!groups.has(k))groups.set(k,{day,channel,orders:[]});
  groups.get(k).orders.push(o);
 }
 if(!groups.size)return {batches:batches.length,diffs:diffs().length};
 const sorted=[...groups.values()].sort((a,b)=>a.day.localeCompare(b.day)||channels.indexOf(a.channel)-channels.indexOf(b.channel));
 // At most 15 representative, genuinely populated day/channel scopes across history; do not overwrite prior imports.
 const chosen=sorted.length<=15?sorted:Array.from({length:15},(_,j)=>sorted[Math.round(j*(sorted.length-1)/14)]);
 let created=0,i=0,errors=[];
 for(const g of chosen){
  const {day,channel,orders}=g,mode=i++%6;
  if(batches.some(b=>b.day===day&&norm(b.channel)===channel))continue;
  const flatCode=code(channel);
  const billed=orders.filter((o,j)=>!(mode===2&&j===orders.length-1&&orders.length>1)).map((o,j)=>[
    o.no,flatCode,(mode===3&&j===0?'FIX-MISMATCH-'+o.no:getSerial(o)),
    o.amount+(mode===1&&j===0?100:0),
    (o.paidTime||o.time).replace('T',' ').slice(0,19),'SUCCESS'
  ].join(','));
  if(mode===4||mode===5||mode===2&&orders.length===1)
   billed.push(['FIX-ONLY-'+day+'-'+flatCode,flatCode,'FIX-CHANNEL-'+day+'-'+flatCode,2000,day+' 10:00:00','SUCCESS'].join(','));
  if(!billed.length)continue;
  const csv=csvHeader+'\r\n'+billed.join('\r\n')+'\r\n';
  try{
   const imported=new Date(Date.parse(day+'T09:00:00Z')+86400000).toISOString();
   const b=reconcile(csv,channel,day,'历史模拟-'+flatCode+'-'+day+'.csv',{seed:true,imported});
   const states=['待处理','处理中','已解决'];
   currentDiffs(b).forEach((d,j)=>d.state=states[(i+j)%states.length]);
   created++;
  }catch(e){errors.push({day,channel,message:e.message})}
 }
 persist();store().save();store().refresh();
 if(!errors.length){try{sessionStorage.setItem(marker,'yes')}catch{}}
 return {batches:batches.length,diffs:diffs().length,created,errors};
}
function detail(b){
 let page=1;
 const html='<h3>对账批次详情 · '+esc(b.id)+'</h3><p>'+esc(b.day)+' · '+esc(norm(b.channel))+' · '+esc(b.name)+'</p><p>本地支付总额 '+money(b.localTotal)+'　通道账单总额 '+money(b.channelTotal)+'<br>批次状态：'+batchState(b)+'</p><div id="ledgerDetailRows" style="max-height:48vh;overflow:auto"></div><div class="pager" id="ledgerDetailPager"></div><p><button class="primary" id="ledgerGoDiff">查看全部对账差异</button></p>';
 q('#modalContent').innerHTML=html;q('#modal').classList.add('open');
 function draw(){
  const max=Math.max(1,Math.ceil(b.rows.length/10));page=Math.min(max,Math.max(page,1));
  const rows=b.rows.slice((page-1)*10,page*10).map(r=>row([r.no,r.serial,money(r.local),money(r.channelAmount),r.type,r.diffId?(diffs().find(d=>d.fields[0]===r.diffId)?.state||'—'):'—']));
  q('#ledgerDetailRows').innerHTML=table(['支付单号','通道流水','本地金额','通道金额','匹配结果','复核状态'],rows);
  q('#ledgerDetailPager').innerHTML='共 '+b.rows.length+' 条　每页 10 条　第 '+page+' / '+max+' 页 <button id="ledgerDetailPrev" '+(page===1?'disabled':'')+'>上一页</button><button id="ledgerDetailNext" '+(page===max?'disabled':'')+'>下一页</button>';
  q('#ledgerDetailPrev').onclick=()=>{page--;draw()};
  q('#ledgerDetailNext').onclick=()=>{page++;draw()};
 }
 draw();
 q('#ledgerGoDiff').onclick=()=>{q('#modal').classList.remove('open');navigate('reconciliation')};
}
function batchPage(host){
 if(!allowed()){host.innerHTML=header('账单与对账批次','仅平台用户可访问');return}
 let page=1,filter='',channel='微信支付',day=ledgerDay();
 host.innerHTML=header('账单与对账批次','对账管理 / 账单导入')+'<p class="notice">本地 T+1 模拟对账：先选账单日期及通道，再导入 CSV。只匹配原支付成功账单（含之后退款、撤销），不执行真实清分、打款或冲正。测试文件为演示数据，请勿上传实际账单。</p><div class="form-card" style="margin-bottom:16px;padding:18px"><h3>导入通道账单</h3><div class="filter" style="margin-bottom:12px"><label>账单日期 <input type="date" id="ledgerDate"></label><label>通道 <select id="ledgerChannel">'+channels.map(c=>'<option>'+c+'</option>').join('')+'</select></label><label>账单文件 <input type="file" id="ledgerFile" accept=".csv,text/csv"></label><button class="primary" id="ledgerImport">校验并导入</button><button class="secondary" id="ledgerSample">下载模拟样例 CSV</button></div><div id="ledgerResult" role="status" aria-live="polite"></div></div><div class="table-card"><div class="table-tools"><b>对账批次</b><label>批次查询 <input id="ledgerFilter" placeholder="批次编号 / 账单日期"></label></div><div id="ledgerRows"></div><div class="pager" id="ledgerPager"></div></div>';
 const ch=q('#ledgerChannel',host),date=q('#ledgerDate',host),file=q('#ledgerFile',host),result=q('#ledgerResult',host);
 ch.value=channel;date.value=day;
 function draw(){const list=batches.filter(b=>!filter||b.id.includes(filter)||b.day.includes(filter)||b.channel.includes(filter));const max=Math.max(1,Math.ceil(list.length/10));page=Math.min(page,max);
 q('#ledgerRows',host).innerHTML=table(['批次编号','账单日期','通道','本地金额','通道金额','匹配 / 差异','状态','操作'],list.slice((page-1)*10,page*10).map(b=>'<tr>'+[b.id,b.day,b.channel,money(b.localTotal),money(b.channelTotal),b.rows.filter(x=>x.type==='一致').length+' / '+b.rows.filter(x=>x.type!=='一致').length,batchState(b)].map(v=>'<td>'+esc(v)+'</td>').join('')+'<td><button class="link" data-batch="'+esc(b.id)+'">查看详情</button></td></tr>'));
 q('#ledgerPager',host).innerHTML='共 '+list.length+' 条　每页 10 条　第 '+page+' / '+max+' 页 <button id="ledgerPrev" '+(page===1?'disabled':'')+'>上一页</button><button id="ledgerNext" '+(page===max?'disabled':'')+'>下一页</button>';
 q('#ledgerPrev',host).onclick=()=>{page--;draw()};q('#ledgerNext',host).onclick=()=>{page++;draw()};qa('[data-batch]',host).forEach(x=>x.onclick=()=>detail(batches.find(b=>b.id===x.dataset.batch)))
 }
 q('#ledgerFilter',host).oninput=e=>{filter=e.target.value.trim();page=1;draw()};
 q('#ledgerSample',host).onclick=()=>{if(!date.value){result.textContent='请选择日期';return}saveLocalFile('模拟账单-'+code(ch.value)+'-'+date.value+'.csv',new Blob(['\uFEFF'+makeSample(ch.value,date.value)],{type:'text/csv;charset=utf-8'}))};
 q('#ledgerImport',host).onclick=async()=>{try{if(!file.files[0])throw new Error('请选择 CSV 文件');if(file.files[0].size>2000000)throw new Error('演示文件不得超过 2MB');const b=reconcile(await file.files[0].text(),ch.value,date.value,file.files[0].name);result.textContent='已导入 '+b.id+'：'+b.rows.filter(r=>r.type==='一致').length+' 条一致，'+currentDiffs(b).length+' 条差异，可进入差异页面处理。';file.value='';draw()}catch(err){result.textContent=err.message}};
 draw();
}
function decorateReconciliation(){
 const h=q('#reconciliation');if(!h)return;const existing=q('#chooseCsv',h);
 if(existing){existing.textContent='前往账单导入';existing.onclick=()=>navigate('batches')}
 const card=q('.batch-card',h);if(card){card.innerHTML='<h3>最近对账批次</h3>'+(batches.length?batches.slice(0,3).map(b=>'<div class="batch-row"><span><b>'+esc(b.id)+'</b><small>'+esc(b.day+' · '+b.channel)+'</small></span><span class="tag">'+batchState(b)+'</span><button class="link" data-recon-batch="'+esc(b.id)+'">详情</button></div>').join(''):'<p>暂无新增批次；下方初始差异为模拟样例。</p>')+'<button class="secondary" id="ledgerToBatches">全部批次</button>';qa('[data-recon-batch]',card).forEach(b=>b.onclick=()=>detail(batches.find(x=>x.id===b.dataset.reconBatch)));q('#ledgerToBatches',card).onclick=()=>navigate('batches')}
 const label=q('.table-card .table-tools b',h);if(label)label.textContent='全部批次差异明细（含初始样例）';
 const select=q('.table-tools select',h);if(select)for(const t of ['通道单边','本地单边','流水号不符'])if(!Array.from(select.options).some(o=>o.value===t))select.add(new Option(t,t));
 const stat=qa('.stats em',h);stat.forEach(e=>e.textContent='所有演示批次');
}
window.ledgerOps={render(view,host){if(view==='desk')dashboard(host);else if(view==='batches')batchPage(host)},decorateReconciliation,reconcile,makeSample,seedIfNeeded,batches:()=>batches.slice()};
})();





