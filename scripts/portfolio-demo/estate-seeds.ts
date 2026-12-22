// Deterministic offline fixtures only. All people, references, projects and ledger evidence are invented.
const stages = ['agreement','missing','unpriced','pending','ready','submitted','certificate','notify','collect','complete','intake','topping','rejected'] as const;
const projects = ['青禾里（演示）','云栖庭（演示）','汀兰苑（演示）','松风居（演示）'];
const plans = [{label:'一室一厅',area:62.4},{label:'两室一厅',area:85.2},{label:'三室两厅',area:109.8},{label:'四室两厅',area:138.6}];
export function statusFor(c:any) {
 if(!c.buyers.length)return '待补购房人';
 if(c.missing_documents.length)return '资料待补齐';
 if(c.agreement_status!=='已签')return '待签购房协议';
 if(c.topping_out_status!=='已封顶')return '等待封顶';
 if(!c.price_confirmed_at)return '待确认购房总价';
 if(c.paid_cents<c.due_cents)return '待交齐房款';
 if(c.signing_status!=='已办结')return '待网签办理';
 if(c.certificate_status!=='已领取')return '待领取房产证';
 if(c.owner_notification_status!=='已通知')return '待通知业主';
 if(!c.owner_collected_at)return '待业主领证';
 return '已完成';
}
export function makeEstateCases():any[]{return Array.from({length:104},(_,i)=>{
 const id=i+1,s=stages[i%13],serial=String(id).padStart(3,'0'),projectIndex=i%4,block=Math.floor(i/4),building=String(1+Math.floor(block/8)).padStart(2,'0'),unit=String(1+block%2),floor=2+Math.floor((block%8)/2)*3+(i%3),room_number=String(floor*100+1+block%4),project_name=projects[projectIndex],plan=plans[(block+projectIndex)%4];
 const date=(offset:number)=>new Date(Date.UTC(2026,2,1+i%92+offset,8)).toISOString(),price=Math.round(plan.area*(6300+projectIndex*450+floor*28)),due=price*100,loan=(i%5<2)&&s!=='agreement',payment_method=loan?'贷款':'全款';
 const count=s==='intake'?0:(i%7===3?3:i%3===1?2:1),married=count>=2||i%6===5;
 const buyers=Array.from({length:count},(_,j)=>({id:id*10+j+1,name:'演示家庭'+serial+'·'+['甲','乙','丙'][j],gender:(i+j)%2?'女':'男',phone:'',id_card:'',marital_status:j===2?'未婚':married?'已婚':'未婚',relationship:['本人','配偶','子女'][j],is_primary:j===0,remark:'虚构购房人，无真实证件或联系方式'}));
 const priced=!['intake','unpriced','topping'].includes(s),full=['agreement','missing','ready','submitted','certificate','notify','collect','complete'].includes(s),portion=Math.floor(due*0.3/100)*100;
 const isSigned=s!=='agreement'&&s!=='intake',topped=s!=='intake'&&s!=='topping',signing=['certificate','notify','collect','complete'].includes(s)?'已办结':s==='submitted'?'已提交':'未办理',cert=['notify','collect','complete'].includes(s),notified=s==='collect'||s==='complete',collected=s==='complete',collector=collected?buyers[buyers.length-1]:null;
 const receipts:any[]=[];
 function receipt(amount:number,status:string,j:number,method:string){receipts.push({id:id*10+j,case_id:id,payer:buyers[(j-1)%buyers.length].name,amount_cents:amount,received_date:date(4+j).slice(0,10),method,reference:'SIM-'+serial+'-'+j,evidence:'模拟凭证：'+(j===1?'购房款首笔入账':'购房款后续到账'),status,review_note:status==='已确认'?'演示：已核对付款方与金额':status==='核实不通过'?'演示：凭证与本房号不符，未计入到账':'',created_by:'演示业务岗',reviewed_by:status==='待核实'?'':'演示财务岗'});}
 if(full||s==='pending'||s==='rejected'){receipt(portion,'已确认',1,'银行转账');receipt(due-portion,full?'已确认':s==='pending'?'待核实':'核实不通过',2,loan?'贷款放款':'银行转账');}
 const paid=receipts.filter(r=>r.status==='已确认').reduce((a,r)=>a+r.amount_cents,0),pending=receipts.filter(r=>r.status==='待核实').reduce((a,r)=>a+r.amount_cents,0);
 const required=['身份证','户口本',...(married?['结婚证']:[]),...(loan?['贷款资料']:[])],missing=s==='intake'?required:s==='missing'?[loan?'贷款资料':'户口本']:[],documents:any[]=[];
 function doc(name:string,buyer:number|null){documents.push({id:id*100+documents.length+1,case_id:id,buyer_id:buyer,document_type_name:name,file_path:'',original_filename:'演示资料记录（不含原件）',status:'已上传',remark:'虚构资料，仅元数据'});}
 if(buyers.length){for(const n of required.filter(x=>!missing.includes(x))){if(n==='身份证')buyers.forEach(b=>doc(n,b.id));else doc(n,buyers[0].id)}
 if(isSigned)doc('购房协议',null);if(paid)doc('银行回执',null);if(signing==='已办结')doc('网签合同',null);if(collected)doc('房产证领取记录',collector.id);}
 const w={id,purchase_case_id:id,deposit_status:paid?'已确认':'未确认',deposit_confirmed_at:paid?date(5):null,agreement_status:isSigned?'已签':'未签',agreement_signed_at:isSigned?date(2):null,topping_out_status:topped?'已封顶':'未封顶',topping_out_at:topped?date(3):null,final_payment_status:full?'已确认':'未确认',final_payment_confirmed_at:full?date(7):null,online_signing_status:signing,online_signing_submitted_at:signing!=='未办理'?date(10):null,online_signing_completed_at:signing==='已办结'?date(12):null,certificate_status:cert?'已领取':'未领取',certificate_received_at:cert?date(14):null,owner_notification_status:notified?'已通知':'未通知',owner_notified_at:notified?date(16):null,owner_collected_at:collected?date(18):null,owner_collector_id:collector?.id||null,owner_collector_name:collector?.name||''};
 const c:any={id,project_name,building,unit,room_number,room_label:building+'栋 '+unit+'单元 '+room_number,area:plan.area,remark:plan.label+' · 虚构档案',total_price:price,payment_method,primary_buyer_name:buyers[0]?.name||'',primary_buyer_gender:buyers[0]?.gender||'',primary_buyer_phone:'',primary_buyer_id_card_masked:'',document_status:missing.length?'资料待补齐':'资料已满足',deposit_status:w.deposit_status,agreement_status:w.agreement_status,final_payment_status:w.final_payment_status,signing_status:signing,certificate_status:w.certificate_status,owner_notification_status:w.owner_notification_status,owner_collected_at:w.owner_collected_at,owner_collector_id:w.owner_collector_id,owner_collector_name:w.owner_collector_name,updated_at:date(20),price_confirmed_at:priced?date(4):null,topping_out_status:w.topping_out_status,paid_cents:paid,pending_cents:pending,due_cents:due,remaining_cents:due-paid,missing_documents:missing,buyers,documents,workflow_progress:w,payment_confirmation:null,online_signing:null,receipts};c.status=statusFor(c);return c;
});}