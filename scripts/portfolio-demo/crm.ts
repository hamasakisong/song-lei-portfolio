import { now, paginate, reject, type Handler } from './shared';
export function createHandler():Handler {
 const logs:any[]=[];
 const cases:any[]=Array.from({length:14},(_,i)=>({id:i+1,project_name:i%2?'云栖庭（演示）':'青禾里（演示）',building:'01',unit:'1',room_number:String(201+i),room_label:`01栋 ${201+i}`,area:90,total_price:600000,payment_method:'全款',status:'办理中',primary_buyer_name:`样例购房人 ${String(i+1).padStart(2,'0')}`,primary_buyer_gender:'男',primary_buyer_phone:'13800000000',primary_buyer_id_card_masked:'DEMO-****',document_status:'齐全',deposit_status:'已确认',agreement_status:i===0?'未签':'已签',final_payment_status:'已确认',signing_status:'未办理',certificate_status:'未领取',owner_notification_status:'未通知',updated_at:now(),price_confirmed_at:now(),topping_out_status:'已封顶',paid_cents:60000000,pending_cents:0,due_cents:60000000,remaining_cents:0,missing_documents:[],buyers:[{id:i+1,name:`样例购房人 ${String(i+1).padStart(2,'0')}`,gender:'男',phone:'13800000000',id_card:'DEMO-ID-NOT-REAL',marital_status:'未婚',relationship:'本人',is_primary:true,remark:'虚构数据'}],documents:['身份证','户口本','结婚证','购房协议','银行回执','贷款资料','网签合同','房产证领取记录'].map((name,j)=>({id:i*100+j,case_id:i+1,document_type_name:name,buyer_id:i+1,file_path:'',original_filename:'虚构资料记录（无实际文件）',status:'已上传',remark:'离线演示'})),workflow_progress:{},payment_confirmation:null,online_signing:null,receipts:[]}));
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
   let rows=cases.filter(c=>JSON.stringify(c).includes(keyword));if(stage&&q.get('view')!=='all')rows=rows.filter(c=>task(c,stage));if(q.get('project'))rows=rows.filter(c=>c.project_name.includes(q.get('project')));if(q.get('payment'))rows=rows.filter(c=>c.payment_method===q.get('payment'));return paginate(rows,q);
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
    else reject();logs.unshift({id:logs.length+1,actor:'演示管理员',target_id:c.id,summary:`演示记录：${stage}`,created_at:now()});return c;
   }
   if(method==='GET')return c;
  }
  reject();
 };
}
