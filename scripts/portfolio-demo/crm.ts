import { makeEstateCases, statusFor } from './estate-seeds';
import { now, paginate, reject, type Handler } from './shared';
export function createHandler():Handler {
 const logs:any[]=[];
 const cases:any[]=makeEstateCases();
 function task(c:any,s:string){return s==='documents'?c.agreement_status!=='已签':s==='signing'?c.signing_status!=='已办结':s==='topping'?c.topping_out_status!=='已封顶':s==='collection'?!c.owner_collected_at:s==='finance'?c.pending_cents>0:!c.buyers.length;}
 function ledger(c:any){return {configured:true,suggested_due:c.total_price,due_cents:c.due_cents,threshold_cents:c.due_cents,price_confirmed_at:c.price_confirmed_at,paid_cents:c.paid_cents,pending_cents:c.pending_cents,remaining_cents:c.remaining_cents,excess_cents:0,ready:c.remaining_cents<=0,receipts:c.receipts};}
 return (url,method,b)=>{
  const p=url.pathname,q=url.searchParams;
  if(p==='/api/auth/me')return {id:1,username:'演示管理员',role:'admin',active:true};
  if(p==='/api/auth/login')return {access_token:'portfolio-offline',token_type:'bearer'};
  if(p==='/api/admin/logs')return paginate(logs,q);
  if(p==='/api/admin/users'&&method==='GET')return paginate([{id:1,username:'演示管理员',role:'admin',active:true}],q);
  if(p.startsWith('/api/tasks/')||p==='/api/cases'){
   if(method==='POST'){const id=cases.length+1;if(!b.project_name||!b.room_number)reject('请填写项目和房号',400);if(cases.some(c=>c.project_name===b.project_name&&c.building===b.building&&c.room_number===b.room_number))reject('同一项目房号不能重复建档',409);const record={...structuredClone(cases[0]),...b,id,room_label:`${b.building}栋 ${b.room_number}`,buyers:(b.buyers||[]).map((x:any,j:number)=>({...x,id:id*100+j})),primary_buyer_name:b.buyers?.[0]?.name||'',agreement_status:'未签',signing_status:'未办理',price_confirmed_at:null,paid_cents:0,due_cents:Math.round(Number(b.total_price||0)*100),pending_cents:0,remaining_cents:Math.round(Number(b.total_price||0)*100),receipts:[]};cases.push(record);return record;}
   const stage=p.startsWith('/api/tasks/')?p.split('/').pop():null;
   const keyword=q.get('q')||q.get('keyword')||'';
   let rows=cases.filter(c=>JSON.stringify(c).includes(keyword));if(stage&&q.get('view')!=='all')rows=rows.filter(c=>task(c,stage));if(q.get('project'))rows=rows.filter(c=>c.project_name.includes(q.get('project')));if(q.get('payment'))rows=rows.filter(c=>c.payment_method===q.get('payment'));if(q.get('status'))rows=rows.filter(c=>c.status===q.get('status'));return {...paginate(rows,q),filters:{project:[...new Set(cases.map(c=>c.project_name))],payment:[...new Set(cases.map(c=>c.payment_method))],status:[...new Set(cases.map(c=>c.status))]}};
  }
  const c=cases.find(c=>c.id===Number(p.split('/')[3]));if(p.startsWith('/api/cases/')&&!c)reject('未找到演示档案',404);
  if(c){
   if(p.endsWith('/ledger')&&method==='GET')return ledger(c);
   if(p.includes('/ledger'))reject('离线演示暂不支持购房款登记与核实，请使用资料协议和网签办理路径。');
   if(p.includes('/stages/')){
    const stage=p.split('/').pop();
    if(stage==='agreement'){if(!c.buyers.length)reject('须先登记购房人',409);c.agreement_status='已签';}
    else if(stage==='topping')c.topping_out_status='已封顶';
    else if(stage==='signing'){if(c.agreement_status!=='已签'||c.topping_out_status!=='已封顶'||!c.price_confirmed_at||c.paid_cents<c.due_cents||c.missing_documents.length)reject('协议、资料、封顶与全款条件尚未满足',409);c.signing_status=b.status;}
    else if(stage==='certificate'){if(c.signing_status!=='已办结')reject('须先办结网签',409);c.certificate_status='已领取';}
    else if(stage==='notify'){if(c.certificate_status!=='已领取')reject('须先完成公司取证',409);c.owner_notification_status='已通知';}
    else if(stage==='collect'){if(c.owner_notification_status!=='已通知'||!c.buyers.some((x:any)=>x.id===b.buyer_id))reject('须先通知业主，并由档案中的购房人领取',409);c.owner_collected_at=b.at;c.owner_collector_name=c.buyers.find((x:any)=>x.id===b.buyer_id).name;}
    else reject();c.status=statusFor(c);logs.unshift({id:logs.length+1,actor:'演示管理员',target_id:c.id,summary:`演示记录：${stage}`,created_at:now()});return c;
   }
   if(method==='GET')return c;
  }
  reject();
 };
}
