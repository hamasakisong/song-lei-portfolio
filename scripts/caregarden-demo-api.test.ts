import { beforeEach, expect, it, vi } from 'vitest';

beforeEach(async () => { vi.resetModules(); (await import('./caregarden-demo-api')).installDemo(); });
async function call(path:string, body?:unknown) {
  return fetch(path, body ? {method:'POST',body:JSON.stringify(body)} : undefined);
}
it('keeps refunds bounded and idempotent while updating the remaining amount', async () => {
  const path='/api/operations/payments/PAY-DEMO-0001/refund';
  const input={merchantRefundNo:'test-refund',amountFen:10000,reason:'示例取消服务'};
  expect((await call(path,input)).status).toBe(200);
  expect((await call(path,input)).status).toBe(200);
  expect((await call(path,{...input,merchantRefundNo:'another',amountFen:1})).status).toBe(400);
  const rows=await (await call('/api/refunds/orders/page')).json();
  expect(rows.rows[0].availableFen).toBe(0);
  expect((await (await call('/api/refunds/page')).json()).total).toBe(1);
});
it('notification resend does not change payment or refund amounts', async () => {
  const before=await (await call('/api/refunds/orders/page')).json();
  expect((await call('/api/operations/notifications/EVENT-DEMO-2/resend',{reason:'示例重发'})).status).toBe(200);
  expect(await (await call('/api/refunds/orders/page')).json()).toEqual(before);
});
it('returns paginated reconciliation issues rather than a detail object', async () => {
  const list=await (await call('/api/operations/reconciliation/runs/1/issues/page')).json();
  expect(list.rows).toHaveLength(1);
  expect(list.rows[0].state).toBe('OPEN');
});
it('blocks unsupported requests without falling back to any remote service', async () => {
  expect((await call('/api/auth/password',{newPassword:'not-a-real-password'})).status).toBe(403);
  expect((await call('https://bank.example.invalid/pay')).status).toBe(403);
});
