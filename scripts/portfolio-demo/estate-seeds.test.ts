import {describe,it,expect} from 'vitest';
import {makeEstateCases,statusFor} from './estate-seeds';
import {createHandler} from './crm';
describe('estate portfolio fixtures',()=>{
 it('preserves room, person, document and money invariants across all samples',()=>{
 const rows=makeEstateCases();const seen=new Set<string>(),buyerIds=new Set<number>(),docIds=new Set<number>(),receiptIds=new Set<number>();
 for(const c of rows){const key=[c.project_name,c.building,c.unit,c.room_number].join('/');expect(seen.has(key)).toBe(false);seen.add(key);expect(c.status).toBe(statusFor(c));let paid=0,pending=0;
 expect(c.buyers.filter((x:any)=>x.is_primary).length).toBe(c.buyers.length?1:0);for(const b of c.buyers){expect(buyerIds.has(b.id)).toBe(false);buyerIds.add(b.id)}
 for(const d of c.documents){expect(docIds.has(d.id)).toBe(false);docIds.add(d.id);expect(d.case_id).toBe(c.id);if(d.buyer_id)expect(c.buyers.some((b:any)=>b.id===d.buyer_id)).toBe(true);expect(c.missing_documents).not.toContain(d.document_type_name)}
 for(const r of c.receipts){expect(receiptIds.has(r.id)).toBe(false);receiptIds.add(r.id);expect(c.buyers.some((b:any)=>b.name===r.payer)).toBe(true);if(r.status==='已确认')paid+=r.amount_cents;if(r.status==='待核实')pending+=r.amount_cents}
 expect(c.due_cents).toBe(c.total_price*100);expect(c.paid_cents).toBe(paid);expect(c.pending_cents).toBe(pending);expect(c.remaining_cents).toBe(c.due_cents-paid);
 if(c.signing_status!=='未办理'){expect(c.missing_documents).toEqual([]);expect(paid).toBe(c.due_cents);expect(c.agreement_status).toBe('已签');expect(c.topping_out_status).toBe('已封顶')}
 if(c.owner_collected_at){expect(c.owner_notification_status).toBe('已通知');expect(c.certificate_status).toBe('已领取');expect(c.buyers.some((b:any)=>b.id===c.owner_collector_id&&b.name===c.owner_collector_name)).toBe(true)}
 }expect(seen.size).toBe(104);
 const groups=(vals:any[])=>Object.fromEntries([...new Set(vals)].map(k=>[k,vals.filter(v=>v===k).length]));
 console.log('Fixture coverage:',JSON.stringify({cases:seen.size,projects:new Set(rows.map(x=>x.project_name)).size,buildings:new Set(rows.map(x=>x.project_name+x.building)).size,buyers:buyerIds.size,membership:groups(rows.map(x=>x.buyers.length)),statuses:groups(rows.map(x=>x.status)),payments:groups(rows.map(x=>x.payment_method)),receipts:groups(rows.flatMap(x=>x.receipts.map((r:any)=>r.status))),documents:docIds.size}));
 });
 it('filters before real pagination and exposes the full facets list',()=>{const h=createHandler();const get=(p:string)=>h(new URL(p,'https://example.test'),'GET',{}) as any;
 for(const status of get('/api/cases').filters.status){const page=get('/api/cases?status='+encodeURIComponent(status));expect(page.total).toBe(makeEstateCases().filter(c=>c.status===status).length);expect(page.items.every((c:any)=>c.status===status)).toBe(true)}
 const row=makeEstateCases()[20],page=get('/api/cases?project='+encodeURIComponent(row.project_name)+'&payment='+encodeURIComponent(row.payment_method)+'&keyword='+encodeURIComponent(row.primary_buyer_name));expect(page.items.map((c:any)=>c.id)).toEqual([row.id]);
 });
});