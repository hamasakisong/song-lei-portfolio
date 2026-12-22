import { now, reject, type Handler } from './shared';
import { createData,cents,yuan,sum,month,type Row } from './property-seeds';
const grouped=(rows:Row[],key:(r:Row)=>string)=>{const map=new Map<string,Row[]>();for(const r of rows){const k=key(r);if(!map.has(k))map.set(k,[]);map.get(k)!.push(r)}return [...map.values()]};
function search(rows:Row[],q:URLSearchParams){return rows.filter(r=>{for(const [k,f] of Object.entries({projectId:'project_id',buildingId:'building_id',roomId:'room_id',period:'period',channel:'channel',feeCode:'fee_code',status:'status',flowType:'flow_type',medium:'medium'})){if(q.get(k)&&r[f]!==q.get(k)&&!(k==='feeCode'&&r.items?.some((i:Row)=>i.fee_code===q.get(k))))return false}
 const at=String(r.received_at||r.created_at||'').slice(0,10), kw=q.get('keyword')?.trim().toLowerCase();
 return (!kw||[r.id,r.bill_no,r.room_number,r.owner_name,r.project_name,r.order_no,r.building_name].some(x=>String(x||'').toLowerCase().includes(kw)))&&(!q.get('paymentStatus')||(q.get('paymentStatus')==='PAID'?cents(r.net_paid)>=cents(r.effective_amount):cents(r.net_paid)<cents(r.effective_amount)))&&(!q.get('orderNo')||r.order_no===q.get('orderNo')||r.business_order_no===q.get('orderNo')||r.pay_order_no===q.get('orderNo')||r.payment_order_no===q.get('orderNo'))&&(!q.get('operator')||r.operator_name?.includes(q.get('operator')))&&(!q.get('from')||at>=q.get('from')!)&&(!q.get('to')||at<=q.get('to')!)})}
function paged(rows:Row[],q:URLSearchParams){const start=Math.max(0,Number(q.get('offset')||0)),size=Math.min(200,Math.max(1,Number(q.get('limit')||100)));return rows.slice(start,start+size).map(r=>({...r,page_total:rows.length}))}
const viewBill=(b:Row)=>{const due=yuan(cents(b.effective_amount)-cents(b.net_paid));return {...b,due_amount:due,writeoff_status:due===0?'SETTLED':b.net_paid>0?'PARTIAL':'DUE'}};
const total=(bs:Row[])=>{const a=sum(bs,'effective_amount'),p=sum(bs,'net_paid');return {effective_receivable:a,net_paid:p,applied_paid:p,arrears:yuan(cents(a)-cents(p)),bill_count:bs.length,collection_rate:a?p/a*100:0}};
const channels=(rows:Row[])=>grouped(rows,r=>r.channel).map(g=>({channel:g[0].channel,count:g.length,payment_count:g.length,amount:sum(g,'amount')}));
export function createHandler():Handler{
 const d=createData(),{projects,buildings,rooms,bills,orders,payments,refunds}=d;
 return(url,method,b)=>{const p=url.pathname,q=url.searchParams;
 if(method==='GET'){
 const match=(rs:Row[])=>search(rs,q),list=(rs:Row[])=>paged(match(rs),q),pid=q.get('projectId'),selected=(rs:Row[])=>rs.filter(r=>!pid||r.project_id===pid);
 if(p==='/api/health')return {demoMode:true,status:'UP'};
 if(p==='/api/me')return {id:'OP-DEMO',username:'demo',display_name:'演示管理员',roles:['ADMIN'],all_projects:true,projectIds:projects.map(x=>x.id),pageKeys:[],actionKeys:[]};
 if(p==='/api/projects')return projects;if(p==='/api/buildings')return selected(buildings);
 if(p==='/api/rooms')return list(rooms);
 if(p.startsWith('/api/rooms/')){const r=rooms.find(r=>r.id===p.split('/')[3]);if(!r)reject('无此演示房号',404);return {...r,bills:bills.filter(x=>x.room_id===r.id).map(viewBill)}}
 if(p==='/api/bills')return paged(match(bills).map(viewBill),q);
 if(p==='/api/orders')return list([...orders].reverse());if(p.startsWith('/api/orders/'))return orders.find(o=>o.id===p.split('/')[3])||reject('无此演示订单',404);
 if(p==='/api/payments')return list([...payments].reverse());if(p==='/api/refunds')return list([...refunds].reverse());
 if(p==='/api/payment-orders')return list([...d.intents].reverse());if(p==='/api/channel-flows')return list([...d.flows].reverse());
 if(p==='/api/property-rates')return selected(d.rates);if(p==='/api/tariffs')return selected(d.tariffs);
 if(p==='/api/dashboard'){const bs=selected(bills),m=q.get('month')||month(),current=bs.filter(r=>r.created_at.startsWith(m)),all=total(bs),t=total(current),pay=selected(payments).filter(r=>r.received_at.startsWith(m)),rf=selected(refunds).filter(r=>r.completed_at?.startsWith(m));return {currentRate:t.collection_rate,cumulativeRate:all.collection_rate,currentAppliedPaid:t.net_paid,currentReceivable:t.effective_receivable,cumulativeAppliedPaid:all.net_paid,cumulativeReceivable:all.effective_receivable,monthlyReceipts:sum(pay,'amount'),arrears:all.arrears,arrearsBills:bs.filter(r=>r.net_paid<r.effective_amount).length,byFee:grouped(current,r=>r.fee_code).map(g=>({fee_code:g[0].fee_code,current_applied_paid:sum(g,'net_paid'),current_receivable:sum(g,'effective_amount')})),monthlyChannels:channels(pay),pendingDiscountRefunds:0,monthlyRefunds:sum(rf,'amount'),monthlyOrdinaryRefunds:sum(rf,'amount'),monthlyUtilityCashRefunds:0}}
 if(p==='/api/reports/collection')return grouped(selected(bills),r=>r.fee_code).map(g=>({fee_code:g[0].fee_code,...total(g)}));
 if(p==='/api/reports/daily'){const date=q.get('date')||'';return {payments:channels(payments.filter(r=>r.received_at.startsWith(date))),refunds:channels(refunds.filter(r=>r.completed_at?.startsWith(date))),utilityCashCorrections:[]}}
 if(p==='/api/reports/arrears'){const rows=match(bills).filter(r=>r.net_paid<r.effective_amount).map(r=>({...r,bill_id:r.id,bill_status:r.status,effective_receivable:r.effective_amount,arrears:yuan(cents(r.effective_amount)-cents(r.net_paid))}));return {rows:paged(rows,q),total:rows.length,totalArrears:sum(rows,'arrears')}}
 if(p==='/api/reports/collection-analysis'){const rows=match(bills).filter(r=>!q.get('month')||r.created_at.startsWith(q.get('month'))),t=total(rows);return {rows:grouped(rows,r=>r.building_id+'/'+r.fee_code).map(g=>({building_id:g[0].building_id,building_name:g[0].building_name,fee_code:g[0].fee_code,...total(g)})),billCount:t.bill_count,effectiveReceivable:t.effective_receivable,appliedPaid:t.applied_paid,arrears:t.arrears,collectionRate:t.collection_rate}}
 if(p==='/api/reports/monthly-finance'||p==='/api/reports/monthly-finance/entries'){const m=q.get('month')||month(),entries:Row[]=[];for(const o of selected(orders)){for(const pay of o.payments.filter((x:Row)=>x.received_at.startsWith(m)))for(const i of o.items){entries.push({...i,...byOrder(o),event_type:'RECEIPT',event_at:pay.received_at,source_id:pay.id,source_no:pay.receipt_no,channel:pay.channel})}for(const r of o.refunds.filter((x:Row)=>x.completed_at?.startsWith(m)))entries.push({...r,...byOrder(o),event_type:'REFUND',event_at:r.completed_at,source_id:r.id,source_no:r.refund_no})}
 function byOrder(o:Row){return {project_id:o.project_id,project_name:o.project_name,room_number:o.room_number,building_name:o.building_name,order_no:o.order_no}}
 const subject=(f:string)=>f==='PROPERTY'?'S-P':'S-W';
 if(p.endsWith('/entries'))return paged(entries.filter(e=>(!q.get('feeCode')||e.fee_code===q.get('feeCode'))&&(!q.get('subjectCode')||subject(e.fee_code)===q.get('subjectCode'))),q);
 const agg=(g:Row[])=>{const r=g.filter(e=>e.event_type==='RECEIPT'),f=g.filter(e=>e.event_type==='REFUND'),a=sum(r,'amount'),b=sum(f,'amount');return {receipts:a,refunds:b,utility_cash:0,receipt_count:r.length,refund_count:new Set(f.map(e=>e.source_id)).size,utility_cash_count:0,net_amount:yuan(cents(a)-cents(b))}};
 const rows=grouped(entries,r=>r.project_id+'/'+r.fee_code).map(g=>({project_id:g[0].project_id,project_name:g[0].project_name,fee_code:g[0].fee_code,...agg(g)})),s=agg(entries);
 return {month:m,rows,subjectRows:rows.map(r=>({...r,subject_code:subject(r.fee_code),subject_name:r.fee_code==='PROPERTY'?'物业费收入':'水费代收'})),receipts:s.receipts,refunds:s.refunds,utilityCash:0,netAmount:s.net_amount,receiptCount:s.receipt_count,refundCount:s.refund_count,utilityCashCount:0}}
 if(p==='/api/roles/catalog')return {pages:[],actions:[]};if(p==='/api/reconciliation')return {status:'NOT_RUN',summary:[],differences:[],suspects:[]};
 if(p==='/api/reconciliation/official-files')return {files:[],jobs:[],configs:[],zeroDays:[]};
 if(p==='/api/payment-channel-configs')return {configs:[],realAllowed:false};if(p==='/api/exception-cases')return {rows:[],total:0};
 if(p==='/api/payment-metrics')return {};if(p==='/api/readings/review-summary')return {pending:0,reviewable:0,own:0};
 if(p==='/api/readings/preview')reject('离线演示仅展示已出账样例，暂不支持新一期计费预览。');
 if(p.includes('/export'))reject('离线演示未实现该导出。');return []}
 if(p==='/api/orders'&&method==='POST'){
 if(!Array.isArray(b.billIds)||!b.billIds.length||new Set(b.billIds).size!==b.billIds.length)reject('请选择账单，且不可重复',400);
 const bs=b.billIds.map((id:string)=>bills.find(x=>x.id===id));if(bs.some((r:Row)=>!r||r.net_paid>=r.effective_amount)||new Set(bs.map((r:Row)=>r.room_id)).size!==1)reject('仅可合并同一房号的待缴账单',409);
 if(orders.some(o=>o.status==='PENDING'&&o.items.some((i:Row)=>b.billIds.includes(i.bill_id))))reject('账单已有待支付订单，请先处理原单',409);
 return d.makeOrder(rooms.find(r=>r.id===bs[0].room_id)!,bs,'PENDING',now())}
 if(p.startsWith('/api/orders/')&&method==='POST'){const o=orders.find(o=>o.id===p.split('/')[3]);if(!o)reject('无此演示订单',404);
 if(p.endsWith('/cash-payment')){const received=cents(Number(b.received)),due=cents(o.amount);if(!Number.isSafeInteger(received)||received<due)reject('实收不足应收金额',400);if(o.status!=='PENDING')reject('此订单已处理，不能重复收款',409);d.receive(o,'CASH',now());return {change:yuan(received-due)}}
 if(p.endsWith('/close')){if(o.status!=='PENDING')reject('仅待支付订单可取消',409);o.status='CLOSED';return o}if(p.endsWith('/query'))return {status:o.status};}
 reject()
 };
}

