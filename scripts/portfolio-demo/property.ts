import { day, now, reject, type Handler } from './shared';
export function createHandler():Handler{
 const projects=[{id:'P-DEMO',name:'演示苑'}],buildings=[{id:'B-DEMO',name:'01栋',building_no:'01',project_id:'P-DEMO'}];
 const rooms=Array.from({length:12},(_,i)=>({id:`ROOM-${i+1}`,project_id:'P-DEMO',project_name:'演示苑',building_id:'B-DEMO',building_name:'01栋',building_no:'01',unit:'1',unit_no:'1',number:String(101+i),contract_area:100,room_number:String(101+i),owner_name:`演示业主${i+1}`,owner_phone:'13800000000',area:100,property_area:100}));
 const bills:any[]=rooms.flatMap(r=>[{id:`BILL-${r.id}-P`,room_id:r.id,fee_code:'PROPERTY',fee_name:'物业费',period:day().slice(0,7),amount:420,effective_amount:420,net_paid:0,status:'ACTIVE',description:'演示物业费',project_id:'P-DEMO',room_number:r.room_number},{id:`BILL-${r.id}-W`,room_id:r.id,fee_code:'WATER',fee_name:'水费',period:day().slice(0,7),amount:38.2,effective_amount:38.2,net_paid:0,status:'ACTIVE',description:'演示水费',project_id:'P-DEMO',room_number:r.room_number}]);
 const orders:any[]=[],payments:any[]=[];
 function list(rows:any[],q:URLSearchParams){const matched=rows.filter(r=>(!q.get('keyword')||JSON.stringify(r).includes(q.get('keyword')))&&(!q.get('roomId')||r.room_id===q.get('roomId'))&&(!q.get('status')||r.status===q.get('status')));return matched.slice(Number(q.get('offset')||0),Number(q.get('offset')||0)+Number(q.get('limit')||100)).map(r=>({...r,page_total:matched.length}));}
 return(url,method,b)=>{const p=url.pathname,q=url.searchParams;
  if(p==='/api/health')return {demoMode:true,status:'UP'};
  if(p==='/api/me')return {id:'OP-DEMO',username:'demo',display_name:'演示管理员',roles:['ADMIN'],all_projects:true,projectIds:['P-DEMO'],pageKeys:[],actionKeys:[]};
  if(p==='/api/projects')return projects;if(p==='/api/buildings')return buildings;
  if(p==='/api/rooms')return list(rooms,q);
  if(p.startsWith('/api/rooms/')){const room=rooms.find(r=>r.id===p.split('/')[3]);return room?{...room,bills:bills.filter(x=>x.room_id===room.id)}:reject('无此演示房号',404);}
  if(p==='/api/bills')return list(bills,q);
  if(p==='/api/dashboard'){const total=bills.reduce((n,r)=>n+Math.round(r.effective_amount*100),0)/100,paid=bills.reduce((n,r)=>n+Math.round(r.net_paid*100),0)/100;return {currentRate:total?paid/total*100:0,cumulativeRate:total?paid/total*100:0,currentAppliedPaid:paid,currentReceivable:total,cumulativeAppliedPaid:paid,cumulativeReceivable:total,monthlyReceipts:paid,arrears:total-paid,arrearsBills:bills.filter(b=>b.net_paid<b.effective_amount).length,byFee:['PROPERTY','WATER'].map(f=>({fee_code:f,current_applied_paid:bills.filter(b=>b.fee_code===f).reduce((n,b)=>n+b.net_paid,0),current_receivable:bills.filter(b=>b.fee_code===f).reduce((n,b)=>n+b.effective_amount,0)})),monthlyChannels:[],pendingDiscountRefunds:0,monthlyRefunds:0,monthlyOrdinaryRefunds:0,monthlyUtilityCashRefunds:0};}
  if(p==='/api/orders'&&method==='POST'){
   if(!Array.isArray(b.billIds)||!b.billIds.length||new Set(b.billIds).size!==b.billIds.length)reject('请选择账单，且不可重复',400);
   const selected=b.billIds.map((id:string)=>bills.find(x=>x.id===id));if(selected.some((x:any)=>!x||x.net_paid>=x.effective_amount)||new Set(selected.map((x:any)=>x.room_id)).size!==1)reject('仅可合并同一房号的待缴账单',409);
   if(orders.some(o=>o.status==='PENDING'&&o.items.some((i:any)=>b.billIds.includes(i.bill_id))))reject('账单已有待支付订单，请先处理原单',409);
   const room=rooms.find(r=>r.id===selected[0].room_id)!;const order={id:'ORDER-'+(orders.length+1),order_no:'WO-DEMO-'+(orders.length+1),room_id:room.id,room_number:room.room_number,owner_name:room.owner_name,project_id:'P-DEMO',amount:selected.reduce((n:number,r:any)=>n+Math.round((r.effective_amount-r.net_paid)*100),0)/100,status:'PENDING',created_at:now(),items:selected.map((x:any)=>({bill_id:x.id,fee_code:x.fee_code,fee_name:x.fee_name,period:x.period,amount:x.effective_amount-x.net_paid})),payments:[],refunds:[]};orders.push(order);return order;
  }
  if(p==='/api/orders')return list(orders,q);
  if(p.startsWith('/api/orders/')){const order=orders.find(r=>r.id===p.split('/')[3]);if(!order)reject('无此演示订单',404);
   if(p.endsWith('/cash-payment')){const received=Math.round(Number(b.received)*100),due=Math.round(order.amount*100);if(!Number.isSafeInteger(received)||received<due)reject('实收不足应收金额',400);if(order.status!=='PENDING')reject('此订单已处理，不能重复收款',409);order.status='PAID';order.channel='CASH';order.paid_at=now();for(const i of order.items){const bill=bills.find(x=>x.id===i.bill_id);bill.net_paid=Number(bill.net_paid)+i.amount;}const payment={id:'PAY-'+order.id,receipt_no:'RCPT-DEMO-'+payments.length,order_id:order.id,order_no:order.order_no,room_number:order.room_number,amount:order.amount,channel:'CASH',paid_at:now()};payments.push(payment);order.payments.push(payment);return {change:(received-due)/100};}
   if(p.endsWith('/close')){if(order.status==='PAID')reject('已支付订单不能取消',409);order.status='CLOSED';return order;}
   if(p.endsWith('/query'))return {status:order.status};if(method==='GET')return order;reject('离线演示请使用现金收款；扫码支付不连接通道。');
  }
  if(p==='/api/payments')return list(payments,q);
  if(p==='/api/roles/catalog')return {pages:[],actions:[]};
  if(p.startsWith('/api/reports/'))return {items:[],rows:[],summary:{},total:0};
  if(p==='/api/reconciliation')return {status:'NOT_RUN',summary:[],differences:[],suspects:[]};
  if(p==='/api/payment-metrics')return {};
  if(method==='GET')return [];
  reject();
 };
}
