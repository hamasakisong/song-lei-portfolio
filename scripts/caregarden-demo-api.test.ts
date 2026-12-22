import { afterEach, beforeEach, expect, it, vi } from 'vitest';

beforeEach(async () => {
  vi.resetModules();
  vi.setSystemTime(new Date('2026-12-22T11:00:00Z'));
  (await import('./caregarden-demo-api')).installDemo();
});
afterEach(()=>vi.useRealTimers());
async function call(path:string, body?:unknown) {
  return fetch(path, body !== undefined ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : undefined);
}
async function json(path:string,body?:unknown){const r=await call(path,body);expect(r.status).toBe(200);return r.json();}
const getAll=async(path:string)=>{
  const sep=path.includes('?')?'&':'?', first=await json(path+sep+'page=1&pageSize=100'), rows=[...first.rows];
  for(let i=2;rows.length<first.total;i++)rows.push(...(await json(path+sep+'page='+i+'&pageSize=100')).rows);
  return rows;
};
const date=(d:any)=>d?new Date(Date.parse(d)+8*3600000).toISOString().slice(0,10):'';
const sum=(rows:any[])=>rows.reduce((n,r)=>n+r.amountFen,0);
const overview='/api/workspace/overview';
const trade='/api/workspace/query/payments';
const notification='/api/notifications/page';
const payPath=(order:string)=>'/api/operations/payments/'+order;
const today='2026-12-22';

it('seeds many linked, varied synthetic records without creating or reserving excess money',async()=>{
  const payments=await getAll(trade),refunds=await getAll('/api/workspace/query/refunds'),tasks=await getAll(notification);
  expect(payments.length).toBeGreaterThanOrEqual(110);expect((await json('/api/operations/merchants/page')).total).toBeGreaterThanOrEqual(10);
  expect(new Set(payments.map(p=>p.status))).toEqual(new Set(['WAITING_PAYMENT','PROCESSING','CLOSE_PENDING','SUCCESS','CLOSED','EXPIRED']));
  expect(new Set(refunds.map(p=>p.status))).toEqual(new Set(['PREPARED','PROCESSING','UNKNOWN','SUCCESS','FAILED']));
  expect(new Set(tasks.map(p=>p.status))).toEqual(new Set(['PENDING','IN_FLIGHT','RETRY_WAIT','SUCCEEDED','EXHAUSTED']));
  expect(new Set(payments.map(p=>date(p.createdAt).slice(0,7))).size).toBeGreaterThanOrEqual(3);
  expect(refunds.every(r=>payments.some(p=>p.orderNo===r.orderNo&&p.merchantNo===r.merchantNo))).toBe(true);
  expect(payments.every(p=>Number.isSafeInteger(p.amountFen)&&sum(refunds.filter(r=>r.orderNo===p.orderNo&&r.status!=='FAILED'))<=p.amountFen)).toBe(true);
  expect(tasks.filter(t=>t.eventType==='REFUND_SUCCESS'||t.eventType==='REFUND_FAILED').every(t=>refunds.some(r=>r.refundNo===t.refundNo&&r.orderNo===t.orderNo))).toBe(true);
});
it('applies actual merchant/method/status/date/amount filters, pages 10 rows and exports every matched CSV row', async()=>{
  const all=await getAll(trade), query='merchant=M-DEMO-01&method=CARD&status=SUCCESS&from=2026-10-01&to='+today;
  const filtered=all.filter(p=>p.merchantNo==='M-DEMO-01'&&p.paymentMethod==='CARD'&&p.status==='SUCCESS');
  expect(filtered.length).toBeGreaterThan(0);
  expect((await getAll(trade+'?'+query)).map(r=>r.orderNo)).toEqual(filtered.map(r=>r.orderNo));
  const first=await json(trade),second=await json(trade+'?page=2');
  expect(first.rows).toHaveLength(10);expect(second.rows).toHaveLength(10);expect(first.rows.every((r:any)=>!second.rows.some((s:any)=>s.orderNo===r.orderNo))).toBe(true);
  expect((await json(trade+'?number=PAY-DEMO-0001&amountYuan=100.00')).total).toBe(1);
  expect((await json(trade+'?number=PAY-DEMO-0001&amountYuan=100.01')).total).toBe(0);
  expect((await json(trade+'?from=2000-01-01&to=2000-01-02')).total).toBe(0);
  const exported=await call('/api/workspace/export/payments?'+query+'&page=1&pageSize=1');
  expect(exported.status).toBe(200); expect(exported.headers.get('content-type')).toContain('text/csv');
  const csv=(await exported.text()).trim().split(/\r?\n/);expect(csv).toHaveLength(filtered.length+1);expect(csv.slice(1).every(row=>row.includes('M-DEMO-01')&&row.includes('CARD')&&row.includes('SUCCESS'))).toBe(true);
  for(const row of filtered) expect(csv.slice(1).some(line=>line.includes('"'+row.orderNo+'"'))).toBe(true);
});
it('uses Beijing date and order/refund event time for real overview totals', async()=>{
 const payments=await getAll(trade), refunds=await getAll('/api/workspace/query/refunds'),created=payments.filter(p=>date(p.createdAt)===today),paid=payments.filter(p=>p.status==='SUCCESS'&&date(p.paidAt)===today),requested=refunds.filter(r=>date(r.createdAt)===today),complete=refunds.filter(r=>r.status==='SUCCESS'&&date(r.finishedAt)===today);
 const result=await json(overview+'?from='+today+'&to='+today);
 expect(result.orders.orderCount).toBe(created.length);expect(result.orders.successfulOrders).toBe(paid.length);expect(result.orders.successfulFen).toBe(sum(paid));expect(result.refunds.refundCount).toBe(requested.length);expect(result.refunds.successfulRefunds).toBe(complete.length);expect(result.refunds.refundedFen).toBe(sum(complete));
 expect(result.orders.orderCount).toBeGreaterThan(0);
 const empty=await json(overview+'?from=2000-01-01&to=2000-01-02');
 expect(Object.values(empty.orders).every(v=>v===0)).toBe(true);expect(Object.values(empty.refunds).every(v=>v===0)).toBe(true);
 expect((await call(overview+'?from=2026-12-22&to=2026-12-21')).status).toBe(400);
});
it('creates a uniquely identifiable demo order, tracks failed and successful attempts and emits one payment event',async()=>{
 const body={merchantNo:'M-DEMO-01',merchantOrderNo:'QA-CHECKOUT-001',amountFen:12345,subject:'虚构服务费用',paymentMethod:'WECHAT'};
 const d=await json('/api/demo/payments',body);expect(d.status).toBe('WAITING_PAYMENT');expect((await json('/api/demo/payments',body)).orderNo).toBe(d.orderNo);
 expect((await call('/api/demo/payments',{...body,amountFen:999})).status).toBe(400);expect((await call('/api/demo/payments',{...body,merchantOrderNo:'BAD1',amountFen:-1})).status).toBe(400);
 const action='/api/demo/payments/'+d.orderNo+'/pay';
 expect((await json(action,{outcome:'FAILED'})).status).toBe('WAITING_PAYMENT');expect((await json(action,{outcome:'PROCESSING'})).status).toBe('PROCESSING');
 expect((await json(action,{outcome:'SUCCESS'})).availableFen).toBe(12345);expect((await json(action,{outcome:'SUCCESS'})).status).toBe('SUCCESS');
 const detail=await json(payPath(d.orderNo));expect(detail.attempts.map((o:any)=>o.status)).toEqual(['FAILED','PROCESSING','SUCCESS']);
 expect(detail.notifications.filter((t:any)=>t.eventType==='PAYMENT_SUCCESS')).toHaveLength(1);
 expect((await json(trade+'?number='+d.orderNo)).total).toBe(1);
});
it('keeps multiple refunds bounded and idempotent while preserving one notification per refund', async () => {
  const path=payPath('PAY-DEMO-0001')+'/refund', count=(await json('/api/refunds/page')).total;
  const first={merchantRefundNo:'test-refund-a',amountFen:3000,reason:'示例取消部分服务'},second={...first,merchantRefundNo:'test-refund-b',amountFen:2000};
  const a=await json(path,first),b=await json(path,second);
  expect(a.order.availableFen).toBe(7000);expect(b.order.availableFen).toBe(5000);
  expect((await json(path,first)).refund.refundNo).toBe(a.refund.refundNo);
  for(const input of [{...first,amountFen:2},{...first,merchantRefundNo:'over',amountFen:5001},{...first,merchantRefundNo:'negative',amountFen:-1}]) expect((await call(path,input)).status).toBe(400);
  expect((await json('/api/refunds/page')).total).toBe(count+2);
  for(const result of [a,b]){
    const ref=await json('/api/refunds/'+result.refund.refundNo);
    expect(ref.notifications).toHaveLength(1);expect(ref.notifications[0].refundNo).toBe(result.refund.refundNo);
  }
  const c=await json(path,{...first,merchantRefundNo:'test-refund-c',amountFen:5000});
  expect(c.order.availableFen).toBe(0);
  expect((await json(payPath('PAY-DEMO-0001'))).order.refundedFen).toBe(10000);
});
it('payment recovery creates one payment success notification exactly once',async()=>{
 const p=payPath('PAY-DEMO-0002'),before=await json(p),count=(await json(notification)).total;
 expect(before.order.status).toBe('PROCESSING');const body={reason:'示例可信通道核对',operationId:'QA-RECOVER-2'};
 const r=await json(p+'/recover',body);expect(r.before_status).toBe('PROCESSING');expect(r.after_status).toBe('SUCCESS');
 expect(await json(p+'/recover',body)).toEqual(r);
 expect((await json(p+'/recover',{...body,operationId:'QA-RECOVER-3'})).outcome).toBe('NO_CHANGE');
 expect((await json(notification)).total).toBe(count+1);expect((await json(p)).notifications.filter((t:any)=>t.eventType==='PAYMENT_SUCCESS')).toHaveLength(1);
});
it('redelivery appends to full history without changing balances and records current success', async () => {
  const before=await json('/api/refunds/orders/page'), path='/api/operations/notifications/EVENT-DEMO-2';
  const prior=await json(path);expect(prior.task.status).toBe('EXHAUSTED');expect(prior.deliveries.length).toBeGreaterThanOrEqual(2);
  const updated=await json(path+'/resend',{reason:'示例重发',version:prior.task.version});
  expect(updated.task.status).toBe('SUCCEEDED');expect(updated.task.lastError).toBeNull();expect(updated.task.totalAttempts).toBe(prior.task.totalAttempts+1);
  expect(updated.deliveries.slice(0,-1)).toEqual(prior.deliveries);expect(updated.deliveries.at(-1).status).toBe('SUCCESS');
  expect(await json('/api/refunds/orders/page')).toEqual(before);
  expect((await call(path+'/resend',{reason:'使用旧版本重发',version:prior.task.version})).status).toBe(400); const replay=await json(path+'/resend',{reason:'商户要求再次发送',version:updated.task.version}); expect(replay.deliveries).toHaveLength(updated.deliveries.length+1); expect(replay.task.totalAttempts).toBe(updated.task.totalAttempts+1);
});
it('blocks unsupported requests without falling back to any remote service', async () => {
  expect((await call('/api/auth/password',{newPassword:'not-a-real-password'})).status).toBe(403);
  expect((await call('https://bank.example.invalid/pay')).status).toBe(403);
  expect((await call('https://bank.example.invalid/api/workspace/overview')).status).toBe(403);
});
it('builds real per-day/channel reconciliation batches, recomputes differences and preserves immutable original runs',async()=>{
 const base='/api/operations/reconciliation',query='?date='+today+'&channel=ALL';
 const raw=await call(base+'/channel-statement'+query);expect(raw.headers.get('content-type')).toContain('text/csv'); const statement=await raw.text();
 const imported=await json(base+'/batches'+query,{}),batch=imported.batch;
 expect(batch.statement_day).toBe(today);expect(batch.row_count).toBe(statement.trim().split(/\r?\n/).length-1);
 const duplicate=await json(base+'/batches'+query,{});expect(duplicate.duplicate).toBe(true);expect(duplicate.batch.id).toBe(batch.id);
 const run=await json(base+'/batches/'+batch.id+'/runs',{}), issueList=await json(base+'/runs/'+run.id+'/issues/page');
 expect(run.issue_count).toBe(issueList.total); const mismatch=issueList.rows.find((r:any)=>r.transaction_id==='PAY-DEMO-0002');expect(mismatch.discrepancy).toBe('STATUS_MISMATCH');
 const selected=await json(base+'/issues/'+mismatch.id);
 const reviewed=await json(base+'/issues/'+mismatch.id+'/decision',{action:'SUBMIT',version:selected.version,note:'示例状态差错核对',evidenceRef:'DEMO-A'});
 expect(reviewed.state).toBe('PENDING_REVIEW');const resolved=await json(base+'/issues/'+mismatch.id+'/decision',{action:'RESOLVE',version:reviewed.version,note:'示例复核完成',evidenceRef:'DEMO-A'});
 expect(resolved.state).toBe('RESOLVED');expect(resolved.history).toHaveLength(2);
 await json(payPath('PAY-DEMO-0002')+'/recover',{reason:'示例核对补单',operationId:'TEST-RECON-2'});
 const rerun=await json(base+'/batches/'+batch.id+'/runs',{});expect(rerun.id).not.toBe(run.id);expect(rerun.matched_success_count).toBeGreaterThan(run.matched_success_count);
 expect((await json(base+'/runs/'+rerun.id+'/issues/page')).rows.some((r:any)=>r.transaction_id==='PAY-DEMO-0002')).toBe(false);
 const payment=await json('/api/demo/payments',{merchantNo:'M-DEMO-01',merchantOrderNo:'QA-RECON-NEW-001',amountFen:6300,subject:'演示',paymentMethod:'CARD'});
 await json('/api/demo/payments/'+payment.orderNo+'/pay',{outcome:'SUCCESS'});
 const newer=await json(base+'/batches/'+batch.id+'/runs',{});
 expect((await json(base+'/runs/'+newer.id+'/issues/page')).rows.some((r:any)=>r.transaction_id===payment.orderNo&&r.discrepancy==='PLATFORM_ONLY')).toBe(true);
 expect(await (await call(base+'/batches/'+batch.id+'/original')).text()).toBe(statement);
 const card=await json(base+'/batches?date='+today+'&channel=CARD',{});expect(card.batch.channel).toBe('CARD');
 expect(card.batch.id).not.toBe(batch.id);
 const cardCsv=await (await call(base+'/batches/'+card.batch.id+'/original')).text();expect(cardCsv).toContain(payment.orderNo);
 expect(cardCsv).not.toContain('PAY-DEMO-0002');
 expect((await call(base+'/batches?date=2026-13-45',{})).status).toBe(400);
});
