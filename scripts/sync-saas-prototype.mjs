import {readFile,writeFile,cp,mkdir,access} from 'node:fs/promises';
const source='F:/saaSManagement/html-prototype';
let js=(await readFile(source+'/prototype.js','utf8')).replace(/\r\n/g,'\n');
const replace=(old,next)=>{if(js.includes(next))return;if(!js.includes(old))throw Error('SaaS source changed: '+old.slice(0,60));js=js.replace(old,next)};
replace("if(action==='queryRefund'){toast('模拟查单已完成，原退款请求保持不变');return;}",`if(action==='queryRefund'){const r=db.refunds.find(r=>r.id===id);if(!mayTrade()&&!mayFinance())return;if(r?.status!=='结果未知')return;open('查询原退款结果',details([['原退款单',r.id],['原订单',r.order],['占用金额',money(r.amount)]])+'<label class="field">模拟查询结果<select id="refundQueryResult"><option value="pending">仍在处理中</option><option value="success">已成功</option><option value="failed">已明确失败</option></select></label><p>仅查询原退款，不创建新退款；未知期间保持占用。</p>',B('取消','close')+B('确认查询','confirmRefundQuery',id,true));return;}
    if(action==='confirmRefundQuery'){if(!mayTrade()&&!mayFinance())return;window.SaasFeedbackRules.refund(db,id,$('#refundQueryResult').value,now());persist();close();render();toast('已更新原退款结果，未新增退款请求');return;}`);
replace("if(action==='settlementFeedback'){if(!mayFinance())return;const r=find(id);if(page==='statements')r.status=r.amount?'渠道结算成功':'无应结金额';else r.status='已完成';persist();render();toast('已查询当前明细版本的模拟渠道反馈');return;}",`if(action==='settlementFeedback'){if(!mayFinance())return;open('核验当前版本渠道反馈',details([['记录编号',id],['核验范围',page==='statements'?'当前结算单':'批次内全部结算单']])+'<label class="field">模拟渠道反馈<select id="settlementResult"><option value="pending">处理中</option><option value="success">成功</option><option value="failed">失败</option><option value="unknown">结果未知</option></select></label><p>批次状态由关联结算单汇总；仅模拟渠道反馈，不代表银行实际到账。</p>',B('取消','close')+B('确认核验','confirmSettlementFeedback',id,true));return;}
    if(action==='confirmSettlementFeedback'){if(!mayFinance())return;try{window.SaasFeedbackRules.settlement(db,page,id,$('#settlementResult').value,now());}catch(e){return error(e.message)}persist();close();render();toast('结算单与批次状态已同步');return;}`);
replace('<label class="field" style="margin-top:16px">退款原因', '<label class="field">模拟退款结果<select id="refundOutcome"><option value="success">成功</option><option value="unknown">结果未知</option><option value="failed">明确失败</option></select></label><label class="field" style="margin-top:16px">退款原因');
replace("const feeReturn=$('#feeReturn').value==='true',gap=", "const outcome=$('#refundOutcome').value;const feeReturn=$('#feeReturn').value==='true',gap=");
replace("status:gap?'待补差':'已成功',gap,time:now()", "status:gap?'待补差':outcome==='unknown'?'结果未知':outcome==='failed'?'已失败':'已成功',channelResult:outcome,gap,time:now()");
replace("if(!gap)o.status='已退款';else db.exceptions.unshift", "if(!gap&&outcome==='success')o.status='已退款';if(gap)db.exceptions.unshift");
replace("toast(gap?'退款等待商户模拟补差，未扣减客户退款':'全额退款成功，已生成唯一冲减')", "toast(gap?'退款等待商户模拟补差':outcome==='unknown'?'退款结果未知，保持原单占用，请查原退款':outcome==='failed'?'退款明确失败，可基于原订单重新申请':'全额退款成功，已生成唯一冲减')");
if(!js.includes("r.channelResult==='unknown'"))replace("r.fundingNo=$('#fundingNo').value;r.status='已成功';r.gap=0;const o=orderFor(r.order);if(o)o.status='已退款';", "r.fundingNo=$('#fundingNo').value;r.status=r.channelResult==='unknown'?'结果未知':r.channelResult==='failed'?'已失败':'已成功';r.gap=0;const o=orderFor(r.order);if(o&&r.status==='已成功')o.status='已退款';");
replace("db.sharing.filter(s=>s.order===o.id).forEach(s=>s.status='已回退');if(!gap", "if(!gap&&outcome==='success')db.sharing.filter(s=>s.order===o.id).forEach(s=>s.status='已回退');if(!gap");
replace("if(o&&r.status==='已成功')o.status='已退款';", "if(o&&r.status==='已成功'){o.status='已退款';db.sharing.filter(s=>s.order===o.id).forEach(s=>s.status='已回退');}");
replace("db.rolePermissions ||= {}; db.closedChannels ||= []; db.closures ||= [];", `db.rolePermissions ||= {}; db.closedChannels ||= []; db.closures ||= [];
  for(const s of db.statements)if(!s.feedbackVersion&&['渠道结算成功','无应结金额'].includes(s.status))s.feedbackVersion=s.version;
  for(const b of db.batches)window.SaasFeedbackRules.refreshBatch(db,b.id);`);
replace("['今日支付金额'", "['累计支付金额'");
replace("['今日退款金额'", "['累计退款金额'");
replace("2026-10-17 · 交易与运营概览", "交易与运营概览 · 演示数据");
replace("r.channel===v.channel&&r.status!=='已成功'", "r.channel===v.channel&&!['已成功','已失败'].includes(r.status)");
try{await access('tmp/saas-before-sync/prototype.js')}catch{await mkdir('tmp/saas-before-sync',{recursive:true});await cp(source,'tmp/saas-before-sync',{recursive:true});}
await writeFile(source+'/prototype.js',js);await cp('scripts/saas-feedback-rules.js',source+'/feedback-rules.js');
let html=await readFile(source+'/index.html','utf8');if(!html.includes('feedback-rules.js'))html=html.replace('<script src="prototype.js">','<script src="feedback-rules.js"></script>\n  <script src="prototype.js">');await writeFile(source+'/index.html',html);
for(const file of ['index.html','prototype.js','prototype.css','data.js','icons.js','icons.svg','acquiring-mark.svg','LUCIDE-LICENSE.txt','feedback-rules.js'])await cp(source+'/'+file,'public/prototypes/saas-suite/'+file);
console.log('SaaS source fixed and complete HTML bundle synced.');
