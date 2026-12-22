// Fictional portfolio scenarios. No actual merchants, transactions, identifiers or network endpoints.
// Business dates use China Standard Time. A supplied anchor reproduces exactly the same scenario rows.
export function makeScenarioSeeds(anchor = new Date()) {
  const nowMs = anchor.getTime();
  const bjToday = new Date(nowMs + 8 * 3600000).toISOString().slice(0,10);
  const base = Date.parse(bjToday + 'T00:00:00+08:00');
  const iso = (ms:number) => new Date(ms).toISOString();
  const dateAt = (daysAgo:number, minute = 600) => iso(Math.min(nowMs - 60000, base - daysAgo*86400000 + minute*60000));
  const plus = (t:string, minutes:number) => iso(Math.min(nowMs, Date.parse(t)+minutes*60000));
  const serial = (i:number) => String(i).padStart(4,'0');
  const names = ['演示康养中心','演示社区食堂','演示长者服务站','演示日间照料站','演示康复护理中心','演示健康管理站','演示生活服务中心','演示文化活动馆','演示助餐配送点','演示居家照护站','演示便民服务点','演示社区活动站'];
  const merchants:any[] = names.map((merchantName,i)=>({
    merchantNo:'M-DEMO-'+String(i+1).padStart(2,'0'),merchantName,
    contactName:'演示联系人'+(i+1),contactPhone:'',reviewStatus:i===10?'PENDING':i===11?'REJECTED':'APPROVED',
    status:i===9?'FROZEN':'NORMAL',version:1,createdAt:dateAt(100-i),
    profile:{shortName:merchantName,merchantType:'企业',industryCategory:'养老服务',industryDetail:['康养服务','社区助餐','社区照护','便民服务'][i%4],province:'山西省',city:['太原市','大同市','晋中市','运城市'][i%4],businessAddress:'示例地址（虚构）',contacts:[],legacy:{}}
  }));
  const methods = ['CARD','WECHAT','ALIPAY'];
  const statuses = ['SUCCESS','SUCCESS','SUCCESS','SUCCESS','SUCCESS','SUCCESS','PROCESSING','WAITING_PAYMENT','CLOSE_PENDING','CLOSED','EXPIRED','SUCCESS'];
  const subjects = ['康养服务费','社区餐费','照护服务费','活动报名费','健康管理服务费','居家服务费','康复训练费','日间照料费'];
  const amounts = [10000,6800,18800,3600,12800,9900,25800,5600,4200,50000,8600,15000,32600,7800,19800,12500];
  const payments:any[] = Array.from({length:144},(_,i)=>{
    // First two rows are stable acceptance scenarios (fully refundable and payment processing).
    const daysAgo=i<2?0:(i-2)%78, createdAt=dateAt(daysAgo, 490+((i*43)%740));
    const status=i===0?'SUCCESS':i===1?'PROCESSING':statuses[(i+Math.floor(i/12)*3)%statuses.length];
    return {orderNo:'PAY-DEMO-'+serial(i+1),merchantNo:merchants[i%10].merchantNo,merchantOrderNo:'ORDER-DEMO-'+serial(i+1),
      amountFen:i===0?10000:i===1?10500:amounts[i%amounts.length]+((i%5)*25),currency:'CNY',subject:subjects[i%subjects.length],status,
      paymentMethod:methods[(i+Math.floor(i/10))%3],createdAt,paidAt:status==='SUCCESS'?plus(createdAt,2+(i%7)):null,
      channelTradeNo:status==='SUCCESS'?'CH-DEMO-'+serial(i+1):null,expiresAt:iso(Date.parse(createdAt)+30*60000),
      closeReason:status==='CLOSED'?'示例商户主动关闭订单':status==='EXPIRED'?'订单支付期限届满':null};
  });
  const refunds:any[] = [];
  const tasks:any[] = [];
  const deliveries:Record<string,any[]> = {};
  const deliveryPattern = ['SUCCEEDED','EXHAUSTED','SUCCEEDED','PENDING','RETRY_WAIT','IN_FLIGHT','SUCCEEDED','SUCCEEDED','EXHAUSTED'];
  function notification(p:any,eventType:string,createdAt:string,refundNo?:string) {
    const i=tasks.length;
    const status=deliveryPattern[i%deliveryPattern.length];
    const outcome=status==='SUCCEEDED'?['SUCCESS']:status==='PENDING'?[]:status==='IN_FLIGHT'?['STARTED']:status==='RETRY_WAIT'?['FAILED','FAILED']:['FAILED','FAILED','FAILED'];
    // Some successful deliveries follow one or more failed attempts, to support complete retry-history demos.
    const history=status==='SUCCEEDED'&&i%4===2?['FAILED','FAILED','SUCCESS']:outcome;
    const eventId='EVENT-DEMO-'+(i+1);
    let lastError:string|null=null;
    const rows=history.map((state,j)=>{
      const errorCode=state==='FAILED'?['TIMEOUT','HTTP_NOT_200','ACK_INVALID'][j%3]:null;
      if(errorCode)lastError=errorCode;
      if(state==='SUCCESS')lastError=null;
      return {id:(i+1)*100+j+1,generation:1,attemptNo:j+1,status:state,httpStatus:state==='SUCCESS'?200:errorCode==='HTTP_NOT_200'?503:null,errorCode,
        startedAt:plus(createdAt,j*5),finishedAt:state==='STARTED'?null:plus(createdAt,j*5+1)};
    });
    deliveries[eventId]=rows;
    tasks.push({eventId,orderNo:p.orderNo,merchantNo:p.merchantNo,eventType,refundNo:refundNo||null,status,generation:1,cycleAttempts:rows.length,totalAttempts:rows.length,
      version:1,nextAt:iso(Date.parse(createdAt)+(rows.length*5+15)*60000),lastError,notifyUrl:'https://merchant.example.invalid/notify',
      createdAt,updatedAt:rows.at(-1)?.finishedAt||createdAt,payload:JSON.stringify({eventId,eventType,orderNo:p.orderNo,refundNo:refundNo||null,synthetic:true})});
  }
  for(const p of payments) {
    if(p.status==='SUCCESS')notification(p,'PAYMENT_SUCCESS',p.paidAt);
    if(p.status==='CLOSED')notification(p,'ORDER_CLOSED',plus(p.createdAt,10));
    if(p.status==='EXPIRED')notification(p,'ORDER_EXPIRED',plus(p.createdAt,30));
  }
  function refund(p:any,amountFen:number,status:string,serialOffset:number) {
    const i=refunds.length+1,refundNo='REF-DEMO-SEED-'+serial(i);
    const createdAt=plus(p.paidAt, (serialOffset+1)*17);
    const finishedAt=(status==='SUCCESS'||status==='FAILED')?plus(createdAt,4):null;
    refunds.push({refundNo,orderNo:p.orderNo,merchantNo:p.merchantNo,merchantOrderNo:p.merchantOrderNo,merchantRefundNo:'MR-DEMO-'+serial(i),
      amountFen,status,reason:['示例服务金额调整','示例取消部分服务','示例服务取消'][i%3],reviewRequired:false,
      channelRefundNo:status==='SUCCESS'?'CH-REF-DEMO-'+serial(i):null,controlUrl:null,lastError:status==='FAILED'?'CHANNEL_REJECTED':status==='UNKNOWN'?'TIMEOUT':null,createdAt,finishedAt});
    if(status==='SUCCESS'||status==='FAILED')notification(p,status==='SUCCESS'?'REFUND_SUCCESS':'REFUND_FAILED',finishedAt!,refundNo);
  }
  const eligible=payments.filter(p=>p.status==='SUCCESS'&&p.orderNo!=='PAY-DEMO-0001');
  eligible.forEach((p,i)=>{
    if(i%10===0){refund(p,Math.trunc(p.amountFen/4),'SUCCESS',0);refund(p,Math.trunc(p.amountFen/3),'SUCCESS',1);}
    else if(i%10===1)refund(p,p.amountFen,'SUCCESS',0);
    else if(i%10===2){refund(p,Math.trunc(p.amountFen/4),'SUCCESS',0);refund(p,Math.trunc(p.amountFen/3),'PROCESSING',1);}
    else if(i%10===3)refund(p,Math.trunc(p.amountFen/2),'FAILED',0);
    else if(i%10===4)refund(p,Math.trunc(p.amountFen/3),'PREPARED',0);
    else if(i%10===5)refund(p,Math.trunc(p.amountFen/2),'UNKNOWN',0);
  });
  return {merchants,payments,refunds,tasks,deliveries};
}
