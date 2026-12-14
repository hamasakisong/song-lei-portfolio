import { now, paginate, reject, type Handler } from './shared';
export function createHandler():Handler {
 const permissions=['access.manage','audit.read','user.read','bank-binding.read','merchant.read','product.read','card.read','order.read','ledger.read','settlement.read','reconciliation.read','recovery.execute'];
 const merchants=[{merchantId:'M-DEMO-1',name:'演示社区商户',state:'ACTIVE',version:1}];
 const users=[1,2].map(i=>({userId:`U-DEMO-${i}`,maskedPhone:`+1******000${i}`,state:'ACTIVE',createdAt:now(),version:1}));
 const binding={bindingId:'BIND-DEMO-1',brand:'VISA',last4:'0420',state:'ACTIVE',lastAction:'BIND',usable:true,createdAt:now(),lastFailureCode:null,manualRequired:false};
 const orders:any[]=[1,2,3].map((i)=>({orderId:`ORDER-DEMO-${i}`,type:'PURCHASE',userId:`U-DEMO-${i===1?1:2}`,merchantId:'M-DEMO-1',productId:'PRODUCT-DEMO',...(i===1?{cardId:'CARD-DEMO-1'}:{}),amountMinor:i===1?10000:5000,currency:'CAD',refundReservedMinor:0,refundedMinor:0,createdAt:now(),payment:{paymentId:`PAY-DEMO-${i}`,bindingId:binding.bindingId,state:i===3?'UNKNOWN':'SUCCEEDED',brand:'VISA',last4:'0420',channelReference:i===3?undefined:`CH-DEMO-${i}`,manualRequired:i===3},fulfillment:{state:i===1?'SUCCEEDED':i===2?'RECOVERY_REQUIRED':'WAITING'}}));
 const cards:any[]=[{cardId:'CARD-DEMO-1',userId:'U-DEMO-1',merchantId:'M-DEMO-1',productId:'PRODUCT-DEMO',currency:'CAD',state:'ACTIVE',version:1,balanceMinor:10000,reservedMinor:0,availableMinor:10000}];
 const ledger:any[]=[{entryId:'ENTRY-DEMO-1',cardId:'CARD-DEMO-1',orderId:'ORDER-DEMO-1',userId:'U-DEMO-1',merchantId:'M-DEMO-1',event:'PURCHASE_CREDIT',amountMinor:10000,balanceAfterMinor:10000,createdAt:now()}];
 function filtered(rows:any[],q:URLSearchParams){return rows.filter(r=>['merchantId','userId','cardId','type','state'].every(k=>!q.get(k)||r[k]===q.get(k))&&(!q.get('keyword')||JSON.stringify(r).includes(q.get('keyword'))));}
 return(url,method,b)=>{const p=url.pathname.replace('/api/v1/admin',''),q=url.searchParams;
  if(p==='/me')return {operatorId:'OP-DEMO',account:'演示运营人员',scopeType:'PLATFORM',merchantIds:[],permissions};
  if(p==='/merchants'||p==='/merchant-scope-options')return paginate(filtered(merchants,q),q);
  if(p==='/products')return paginate([{productId:'PRODUCT-DEMO',merchantId:'M-DEMO-1',name:'演示预付卡',currency:'CAD',saleEnabled:true,topupEnabled:true,version:1}],q);
  if(p==='/users')return paginate(filtered(users,q),q);
  if(p.startsWith('/users/')){if(p.endsWith('/bank-bindings'))return paginate([binding],q);return users.find(u=>u.userId===p.split('/')[2])||reject('未找到示例用户',404);}
  if(p==='/bank-bindings')return paginate([{userId:users[0].userId,maskedPhone:users[0].maskedPhone,userState:'ACTIVE',binding}],q);
  if(p==='/orders'||p==='/cards'||p==='/ledger-entries')return paginate(filtered(p==='/orders'?orders:p==='/cards'?cards:ledger,q),q);
  if(p.startsWith('/orders/')){const order=orders.find(o=>o.orderId===p.split('/')[2]);if(!order)reject('未找到示例订单',404);
   if(method==='POST'){
    if(!b.reason?.trim())reject('请输入核对原因',400);
    if(p.endsWith('/payment-queries')){if(order.payment.state==='UNKNOWN'){order.payment.state='SUCCEEDED';order.payment.manualRequired=false;order.fulfillment.state='RECOVERY_REQUIRED';}return {operationId:'DEMO-PAY-'+order.orderId,state:'SUCCEEDED'};}
    if(p.endsWith('/fulfillment-recoveries')){if(order.payment.state!=='SUCCEEDED')reject('须先确认原支付结果',409);if(order.fulfillment.state!=='SUCCEEDED'){const id='CARD-'+order.orderId;order.cardId=id;cards.push({cardId:id,userId:order.userId,merchantId:order.merchantId,productId:order.productId,currency:'CAD',state:'ACTIVE',version:1,balanceMinor:order.amountMinor,reservedMinor:0,availableMinor:order.amountMinor});ledger.push({entryId:'ENTRY-'+order.orderId,cardId:id,orderId:order.orderId,userId:order.userId,merchantId:order.merchantId,event:'PURCHASE_CREDIT',amountMinor:order.amountMinor,balanceAfterMinor:order.amountMinor,createdAt:now()});order.fulfillment.state='SUCCEEDED';}return {operationId:'DEMO-RECOVER-'+order.orderId,state:'SUCCEEDED'};}
    reject();
   }return order;
  }
  if(p.startsWith('/cards/'))return cards.find(c=>c.cardId===p.split('/')[2])||reject('未找到示例卡',404);
  // Keep secondary lists empty rather than inventing financial journal or settlement data.
  if(method==='GET')return paginate([],q);
  reject();
 };
}
