const orders=[
  {time:'2026-08-19 10:31:18',province:'北京',order:'BIZ202608190001',no:'P20260819000001',channel:'微信支付',amount:1999,status:'PAID',merchant:'北京示例商户',refund:0},
  {time:'2026-08-18 15:22:09',province:'北京',order:'BIZ202608180032',no:'P20260818000032',channel:'支付宝',amount:9900,status:'PAID',merchant:'北京示例商户',refund:0},
  {time:'2026-08-18 09:08:51',province:'上海',order:'BIZ202608180118',no:'P20260818000118',channel:'平台支付',amount:5000,status:'REFUNDED',merchant:'上海示例商户',refund:5000},
  {time:'2026-08-17 18:38:42',province:'北京',order:'BIZ202608170201',no:'P20260817000201',channel:'微信支付',amount:2000,status:'PAID',merchant:'北京示例商户',refund:0}
];
const $=s=>document.querySelector(s);
function toast(message){const t=$('#toast');t.textContent=message;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200)}
