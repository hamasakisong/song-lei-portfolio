// Offline channel statements use deterministic fictional transactions; no network or real funds.
type Method = 'CARD'|'WECHAT'|'ALIPAY'|'ALL'
type Row = {kind:'PAYMENT'|'REFUND'; transactionId:string; merchantNo:string; orderNo:string; channelRef:string|null; amountFen:number; currency:string; status:string; bookedAt:string; method:Method}
type Batch = {id:number; statement_day:string; row_count:number; channel:Method; createdAt:string; rows:Row[]}
type Run = {id:number; batchId:number; platform_success_count:number; matched_success_count:number; issue_count:number; started_at:string; createdAt:string}
type History = {action_name:string;actor_name:string;note:string;evidence_ref:string|null;created_at:string}
type Issue = {id:number;runId:number;kind:Row['kind'];transaction_id:string;discrepancy:string;state:string;version:number;platform_snapshot:Row|null;channel_snapshot:Row|null;history:History[];reconciliation_refund:{refund_no:string;amount_fen:number;status:string;evidence_ref:string}|null}
const header='kind,transaction_id,merchant_no,order_no,channel_ref,amount_fen,currency,status,booked_at'
const now=()=>new Date().toISOString()
const beijingDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'})
const day=(s:string)=>beijingDate.format(new Date(s))
const today=()=>day(now())
const shifted=(s:string,n:number)=>new Date(new Date(s).getTime()+n*86400000).toISOString()
const clone=<T>(a:T):T=>JSON.parse(JSON.stringify(a))
const key=(r:Row)=>r.kind+':'+r.transactionId
function fail(message:string,status=400):never{throw {status,message}}
function parseDate(value:string|null){if(!value||!/^20\d{2}-\d{2}-\d{2}$/.test(value)||value>today()||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value)fail('请选择北京时间今天或之前的有效账期');return value}
function methodOf(s:any):Method{return s==='CARD'||s==='WECHAT'||s==='ALIPAY'?s:'ALL'}
const sorted=(rows:Row[])=>rows.slice().sort((a,b)=>key(a).localeCompare(key(b)))
function csv(rows:Row[]){return header+'\n'+sorted(rows).map(r=>[r.kind,r.transactionId,r.merchantNo,r.orderNo,r.channelRef,r.amountFen,r.currency,r.status,r.bookedAt].join(',')).join('\n')+(rows.length?'\n':'')}
const csvResponse=(rows:Row[])=>new Response(csv(rows),{status:200,headers:{'Content-Type':'text/csv;charset=utf-8'}})
const publicBatch=({rows,...b}:Batch)=>b
export function makeReconciliation(payments:any[],refunds:any[],page:(rows:any[],q:URLSearchParams)=>any,createRefund?:(orderNo:string,b:{amountFen:number;reason:string;merchantRefundNo:string})=>any){
 const batches:Batch[]=[],runs:Run[]=[],issues:Issue[]=[]
 const outputOrders=()=>payments
 const findOrder=(orderNo:string)=>outputOrders().find(r=>r.orderNo===orderNo)
 function paymentRow(r:any):Row{return {kind:'PAYMENT',transactionId:r.orderNo,merchantNo:r.merchantNo,orderNo:r.orderNo,channelRef:r.channelTradeNo||null,amountFen:r.amountFen,currency:r.currency||'CNY',status:r.status,bookedAt:r.paidAt||r.createdAt,method:methodOf(r.paymentMethod)}}
 function refundRow(r:any):Row{return {kind:'REFUND',transactionId:r.refundNo,merchantNo:r.merchantNo,orderNo:r.orderNo,channelRef:r.channelRefundNo||null,amountFen:r.amountFen,currency:r.currency||'CNY',status:r.status,bookedAt:r.finishedAt||r.createdAt,method:methodOf(findOrder(r.orderNo)?.paymentMethod)}}
 function allPlatform(){return [...payments.map(paymentRow),...refunds.map(refundRow)].filter(r=>Number.isFinite(Date.parse(r.bookedAt)))}
 function channelRows(date:string,method:Method){
  const platform=allPlatform(), selected=platform.filter(r=>method==='ALL'||r.method===method)
  const result:Row[]=[]
  for(const r of selected){
   const id=Number(/(\d+)$/.exec(r.transactionId)?.[1]||0)
   // Predefined scenario applies to seed references only. New demo payments/refunds settle normally.
   const special=r.kind==='PAYMENT'&&/^PAY-DEMO-\d{4}$/.test(r.transactionId)&&id<=paymentsSeedCount 
   const specialRefund=r.kind==='REFUND'&&/^REF-DEMO-SEED-\d{4}$/.test(r.transactionId)
   const type=special?(id===2?'STATUS':id>2&&id%17===0?'ONLY_PLATFORM':id>2&&id%19===0?'AMOUNT':id>2&&id%23===0?'IDENTITY':id>2&&id%29===0?'DATE':'MATCH'):specialRefund&&r.status==='SUCCESS'&&id%11===0?'AMOUNT':specialRefund&&r.status==='PROCESSING'&&id%5===0?'STATUS':'MATCH'
   if(type==='ONLY_PLATFORM')continue
   if(type==='DATE'){
    const at=shifted(r.bookedAt,-1)
    // Ledger for this fictional channel posted one day early.
    if(r.status==='SUCCESS'&&day(at)===date)result.push({...r,bookedAt:at,channelRef:r.channelRef||'CH-'+r.transactionId})
    continue
   }
   if(day(r.bookedAt)!==date)continue
   const channelRef=r.channelRef||'CH-'+r.transactionId
   if(type==='STATUS'){result.push({...r,status:'SUCCESS',channelRef});continue}
   if(r.status!=='SUCCESS')continue
   if(type==='AMOUNT')result.push({...r,channelRef,amountFen:r.amountFen+125})
   else if(type==='IDENTITY')result.push({...r,channelRef,orderNo:r.orderNo+'-X'})
   else result.push({...r,channelRef})
  }
  const examples=selected.filter(r=>r.kind==='PAYMENT'&&day(r.bookedAt)===date&&Number(/(\d+)$/.exec(r.transactionId)?.[1]||0)%20===0)
  if(examples.length){
   const ex=examples[0]
   result.push({...ex,transactionId:'CHANNEL-ONLY-'+date.replace(/-/g,'')+'-'+method,orderNo:'CHANNEL-ONLY-'+date.replace(/-/g,'')+'-'+method,channelRef:'CH-ONLY-'+date.replace(/-/g,'')+'-'+method,status:'SUCCESS',amountFen:8800})
  }
  return sorted(result)
 }
 const paymentsSeedCount=payments.length
 function importedRows(text:string,date:string,method:Method){
  const raw=text.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\n$/,'').split('\n')
  if(raw.shift()!==header||raw.length>10000||text.length>2500000)fail('账单表头不正确或超过大小限制')
  const keys=new Set(),refs=new Set()
  const rows:Row[]=[]
  for(const [i,line] of raw.entries()){
   const [kind,transactionId,merchantNo,orderNo,channelRef,amount,currency,status,bookedAt,...other]=line.split(',')
   const validId=(s:string,max:number)=>!!s&&s.length<=max&&/^[A-Za-z0-9_-]+$/.test(s)
   const valid=(kind==='PAYMENT'||kind==='REFUND')&&validId(transactionId,40)&&validId(merchantNo,32)&&validId(orderNo,40)&&validId(channelRef,40)&&/^[1-9][0-9]{0,11}$/.test(amount||'')&&currency==='CNY'&&['SUCCESS','PROCESSING','FAILED',...(kind==='PAYMENT'?['CLOSED']:[])].includes(status)&&!!bookedAt&&bookedAt.endsWith('Z')&&Number.isFinite(Date.parse(bookedAt))&&day(bookedAt)===date&&!other.length
   if(!valid)fail('账单第 '+(i+2)+' 行字段、日期或唯一标识不正确')
   const r:Row={kind:kind as Row['kind'],transactionId,merchantNo,orderNo,channelRef,amountFen:Number(amount),currency,status,bookedAt,method:methodOf(findOrder(orderNo)?.paymentMethod||method)}
   if(method!=='ALL'&&r.method!==method)fail('账单中的交易与所选支付方式不一致')
   if(keys.has(key(r))||refs.has(r.kind+':'+r.channelRef))fail('账单第 '+(i+2)+' 行交易或通道号重复')
   keys.add(key(r));refs.add(r.kind+':'+r.channelRef);rows.push(r)
  }
  return sorted(rows)
 }
 function createBatch(date:string,method:Method,rows:Row[]){
  const existing=batches.find(b=>b.statement_day===date&&b.channel===method&&csv(b.rows)===csv(rows))
  if(existing)return {batch:publicBatch(existing),duplicate:true}
  const batch:Batch={id:batches.length+1,statement_day:date,channel:method,row_count:rows.length,createdAt:now(),rows:clone(rows)}
  batches.unshift(batch);return {batch:publicBatch(batch),duplicate:false}
 }
 function getBatch(id:number){return batches.find(b=>b.id===id)||fail('未找到账单批次',404)}
 function getIssue(id:number){return issues.find(i=>i.id===id)||fail('未找到对账差错',404)}
 function reconcile(b:Batch){
  const all=allPlatform().filter(r=>b.channel==='ALL'||r.method===b.channel),channel=new Map(b.rows.map(r=>[key(r),r])),platform=new Map(all.filter(r=>r.status==='SUCCESS'&&day(r.bookedAt)===b.statement_day||channel.has(key(r))).map(r=>[key(r),r]))
  const keys=new Set([...platform.keys(),...channel.keys()]),run:Run={id:runs.length+1,batchId:b.id,platform_success_count:0,matched_success_count:0,issue_count:0,started_at:now(),createdAt:now()}
  for(const k of keys){
   const p=platform.get(k),c=channel.get(k)
   const ps=!!p&&p.status==='SUCCESS'&&day(p.bookedAt)===b.statement_day,cs=!!c&&c.status==='SUCCESS'
   if(ps)run.platform_success_count++
   if(!ps&&!cs)continue
   const reason=!c?'PLATFORM_ONLY':!p?'CHANNEL_ONLY':p.orderNo!==c.orderNo||p.merchantNo!==c.merchantNo||p.channelRef&&p.channelRef!==c.channelRef?'IDENTITY_MISMATCH':(p.status==='SUCCESS')!==cs?'STATUS_MISMATCH':!ps?'DATE_MISMATCH':p.amountFen!==c.amountFen||p.currency!==c.currency?'AMOUNT_MISMATCH':null
   if(!reason){run.matched_success_count++;continue}
   const r=c||p!
   issues.push({id:issues.length+1,runId:run.id,kind:r.kind,transaction_id:r.transactionId,discrepancy:reason,state:'OPEN',version:1,platform_snapshot:p?clone(p):null,channel_snapshot:c?clone(c):null,history:[],reconciliation_refund:null})
   run.issue_count++
  }
  runs.unshift(run);return run
 }
 function change(i:Issue,b:any){
  const action=b.action,allowed=i.state==='OPEN'?['SUBMIT']:i.state==='PENDING_REVIEW'?['RESOLVE','RETURN','CANCEL']:[]
  if(!allowed.includes(action)||b.version!==i.version)fail('差错状态已变化，请重新查询',409)
  if(!String(b.note||'').trim())fail('请填写处理原因')
  i.state=({SUBMIT:'PENDING_REVIEW',RESOLVE:'RESOLVED',RETURN:'OPEN',CANCEL:'CANCELLED'} as Record<string,string>)[action];i.version++
  i.history.push({action_name:action,actor_name:'演示运营人员',note:b.note,evidence_ref:b.evidenceRef||null,created_at:now()})
  return i
 }
 // Seed meaningful historical batches, each with a genuine comparison and realistic reviewed records.
 const datePool=allPlatform().map(r=>day(r.bookedAt))
 for(const r of allPlatform())if(r.kind==='PAYMENT'&&r.status==='SUCCESS'&&Number(r.transactionId.slice(-4))%29===0)datePool.push(day(shifted(r.bookedAt,-1)))
 const dates=[...new Set(datePool)].filter(d=>d<=today()).sort().reverse()
 for(const d of dates.reverse()){
  const rows=channelRows(d,'ALL'),created=createBatch(d,'ALL',rows)
  reconcile(getBatch(created.batch.id))
 }
 const older=issues.filter(i=>i.runId!==runs[0]?.id)
 for(const [idx,i] of older.entries()){
  if(idx%4===0)change(i,{action:'SUBMIT',version:i.version,note:'已核查模拟通道原始账单，等待复核',evidenceRef:'DEMO-EVIDENCE-'+i.id})
  if(idx%12===0)change(i,{action:'RESOLVE',version:i.version,note:'演示账单差异已人工确认，保留核对结论',evidenceRef:'DEMO-EVIDENCE-'+i.id})
  else if(idx%12===4)change(i,{action:'CANCEL',version:i.version,note:'演示重复差错已取消',evidenceRef:'DEMO-EVIDENCE-'+i.id})
 }
 const base='/api/operations/reconciliation'
 return (p:string,q:URLSearchParams,method:string,body:any)=>{
  const path=p.slice(base.length),m=methodOf(q.get('channel')||q.get('method'))
  if(path==='/channel-statement'&&method==='GET')return csvResponse(channelRows(parseDate(q.get('date')),m))
  if(path==='/batches/page')return page(batches.filter(b=>(!q.get('date')||b.statement_day===q.get('date'))&&(m==='ALL'||b.channel===m)).map(publicBatch),q)
  if(path==='/batches'&&method==='POST'){const d=parseDate(q.get('date'));return createBatch(d,m,typeof body==='string'&&body.trim()?importedRows(body,d,m):channelRows(d,m))}
  let match=/^\/batches\/(\d+)\/(original|runs(?:\/page)?)$/.exec(path)
  if(match){const b=getBatch(Number(match[1]));if(match[2]==='original')return csvResponse(b.rows);if(match[2]==='runs/page')return page(runs.filter(r=>r.batchId===b.id),q);if(match[2]==='runs'&&method==='POST')return reconcile(b)}
  if(path==='/runs/page')return page(runs,q)
  match=/^\/runs\/(\d+)\/issues\/page$/.exec(path)
  if(match)return page(issues.filter(i=>i.runId===Number(match![1])),q)
  if(path==='/issues/page')return page(issues,q)
  match=/^\/issues\/(\d+)(?:\/(decision|refund))?$/.exec(path)
  if(match){
   const i=getIssue(Number(match[1]))
   if(method==='GET'&&!match[2])return i
   if(method==='POST'&&match[2]==='decision')return change(i,body)
   if(method==='POST'&&match[2]==='refund'){
    if(!createRefund||i.state!=='RESOLVED'||i.kind!=='PAYMENT'||i.platform_snapshot?.status!=='SUCCESS'||i.reconciliation_refund)fail('当前差错不允许发起退款')
    if(!String(body.evidenceRef||'').trim()||!String(body.reason||'').trim())fail('请填写退款原因及证据编号')
    const result=createRefund(i.platform_snapshot.orderNo,{amountFen:Number(body.amountFen),reason:body.reason,merchantRefundNo:'RECON-DEMO-'+i.id}),r=result.refund
    if(!r)fail('未能生成模拟退款')
    i.reconciliation_refund={refund_no:r.refundNo,amount_fen:r.amountFen,status:r.status,evidence_ref:body.evidenceRef}
    i.history.push({action_name:'REFUND',actor_name:'演示运营人员',note:body.reason,evidence_ref:body.evidenceRef,created_at:now()});i.version++;return result
   }
  }
  return fail('离线对账未开放此操作',404)
 }
}
