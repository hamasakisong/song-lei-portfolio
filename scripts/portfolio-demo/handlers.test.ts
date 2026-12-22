import { describe, expect, it } from 'vitest';
import { createHandler as crm } from './crm';
import { createHandler as property } from './property';
import { createHandler as snappay } from './snappay';
import { createHandler as saas } from './saas';
const url=(p:string)=>new URL(p,'https://portfolio.example');
describe('offline portfolio workflows',()=>{
 it('CRM blocks signing before agreement, then records both signing stages',()=>{
  const h=crm();expect(()=>h(url('/api/cases/1/stages/signing'),'POST',{status:'已办结'})).toThrow();
  h(url('/api/cases/1/stages/agreement'),'POST',{at:new Date().toISOString()});
  h(url('/api/cases/1/stages/signing'),'POST',{status:'已提交',handler:'演示经办人'});
  const c:any=h(url('/api/cases/1/stages/signing'),'POST',{status:'已办结',handler:'演示经办人'});expect(c.signing_status).toBe('已办结');
 });
 it('CRM filters and paginates diversified synthetic cases',()=>{const h=crm();const list:any=h(url('/api/cases?page=2&page_size=10'),'GET',{});expect(list.items).toHaveLength(10);expect(list.total).toBe(104);const tail:any=h(url('/api/cases?page=11&page_size=10'),'GET',{});expect(tail.items).toHaveLength(4);});
 it('property cash collection writes off each selected bill once and retains change',()=>{
  const h=property();const order:any=h(url('/api/orders'),'POST',{billIds:['BILL-ROOM-1-P','BILL-ROOM-1-W']});expect(order.amount).toBe(458.2);
  expect(()=>h(url(`/api/orders/${order.id}/cash-payment`),'POST',{received:400})).toThrow();
  const result:any=h(url(`/api/orders/${order.id}/cash-payment`),'POST',{received:500});expect(result.change).toBe(41.8);
  expect(()=>h(url(`/api/orders/${order.id}/cash-payment`),'POST',{received:500})).toThrow();
  const room:any=h(url('/api/rooms/ROOM-1'),'GET',{});expect(room.bills.every((b:any)=>b.net_paid===b.effective_amount)).toBe(true);
 });
 it('property rejects mixed rooms and duplicate bills',()=>{const h=property();expect(()=>h(url('/api/orders'),'POST',{billIds:['BILL-ROOM-1-P','BILL-ROOM-2-P']})).toThrow();expect(()=>h(url('/api/orders'),'POST',{billIds:['BILL-ROOM-1-P','BILL-ROOM-1-P']})).toThrow();});
 it('SnapPay recovers fulfillment exactly once without changing the payment amount',()=>{
  const h=snappay(),p='/api/v1/admin/orders/ORDER-DEMO-2';
  h(url(p+'/fulfillment-recoveries'),'POST',{reason:'核查原付款'});h(url(p+'/fulfillment-recoveries'),'POST',{reason:'重复核查'});
  const entries:any=h(url('/api/v1/admin/ledger-entries?page=1&pageSize=20'),'GET',{});expect(entries.items.filter((x:any)=>x.orderId==='ORDER-DEMO-2')).toHaveLength(1);
  const order:any=h(url(p),'GET',{});expect(order.payment.state).toBe('SUCCEEDED');expect(order.amountMinor).toBe(5000);expect(order.fulfillment.state).toBe('SUCCEEDED');
 });
 it('SnapPay cannot credit an unknown payment until the original result is confirmed',()=>{const h=snappay(),p='/api/v1/admin/orders/ORDER-DEMO-3';expect(()=>h(url(p+'/fulfillment-recoveries'),'POST',{reason:'核查'})).toThrow();h(url(p+'/payment-queries'),'POST',{reason:'核查'});expect(()=>h(url(p+'/fulfillment-recoveries'),'POST',{reason:'核查'})).not.toThrow();});
 it('SaaS requires payment before a single full refund',()=>{
  const h=saas();expect(()=>h(url('/api/merchant-orders/1/refunds'),'POST',{amount:'100',reason:'演示取消'})).toThrow();
  h(url('/api/merchant-orders/1/payment'),'POST',{scenario:'SUCCESS'});
  const order:any=h(url('/api/merchant-orders/1/refunds'),'POST',{amount:'100',reason:'演示取消'});expect(order.REFUNDED_CENTS).toBe(10000);
  expect(()=>h(url('/api/merchant-orders/1/refunds'),'POST',{amount:'100',reason:'重复退款'})).toThrow();
 });
 it('unimplemented operations never report successful writes',()=>{for(const factory of [crm,property,snappay,saas])expect(()=>factory()(url('/api/not-a-demo-operation'),'POST',{})).toThrow();});
});
