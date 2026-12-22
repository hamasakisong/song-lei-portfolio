(function(root){
  function refreshBatch(db,id){
    const batch=db.batches.find(b=>b.id===id);if(!batch)return;
    const children=db.statements.filter(s=>s.batch===id);if(!children.length){batch.status='待核验';batch.count=0;batch.amount=0;return;}
    batch.count=children.reduce((n,s)=>n+Number(s.count||0),0);
    batch.amount=Math.round(children.reduce((n,s)=>n+Math.round(Number(s.amount)*100),0))/100;
    for(const s of children)if(s.feedbackVersion&&s.feedbackVersion!==s.version)s.status='待重新核验';
    batch.status=children.some(s=>s.status==='渠道结算失败')?'存在异常':children.some(s=>s.status==='渠道结果未知')?'结果未知':children.every(s=>['渠道结算成功','无应结金额'].includes(s.status)&&s.feedbackVersion===s.version)?(batch.amount?'已完成':'无应结金额'):'处理中';
  }
  function settlement(db,page,id,result,time){
    if(!['success','pending','failed','unknown'].includes(result))throw Error('请选择模拟反馈');
    const rows=page==='statements'?db.statements.filter(s=>s.id===id):db.statements.filter(s=>s.batch===id);
    if(!rows.length)throw Error('没有可核验的结算单');
    for(const s of rows){s.feedbackVersion=s.version;s.status=!s.amount?'无应结金额':({success:'渠道结算成功',pending:'渠道处理中',failed:'渠道结算失败',unknown:'渠道结果未知'})[result];s.feedbackAt=time;}
    for(const batch of new Set(rows.map(s=>s.batch)))refreshBatch(db,batch);
  }
  function refund(db,id,result,time){
    const r=db.refunds.find(r=>r.id===id);if(!r)throw Error('原退款不存在');
    if(r.status!=='结果未知')return r;
    if(!['success','pending','failed'].includes(result))throw Error('请选择原退款查询结果');
    r.history||=[];r.history.push({time,text:'查询原退款 '+id+'：'+result});
    if(result==='pending')return r;
    r.status=result==='success'?'已成功':'已失败';r.completedAt=time;
    if(result==='success'){const o=db.orders.find(o=>o.id===r.order);if(o)o.status='已退款';for(const s of db.sharing||[])if(s.order===r.order)s.status='已回退';}
    return r;
  }
  root.SaasFeedbackRules={settlement,refund,refreshBatch};
})(typeof window==='undefined'?globalThis:window);
