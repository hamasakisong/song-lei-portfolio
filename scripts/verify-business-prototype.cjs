/* Business UI acceptance: node scripts/verify-business-prototype.cjs [prototype-directory ...].
   Builds an isolated copy, disables network/form submission via CSP and uses a fresh browser profile.
   Tests the rendered application only, not payment APIs or live transactions. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),{pathToFileURL}=require('node:url');
async function cases(){
 const S=(s,root=document)=>root.querySelector(s), A=(s,root=document)=>[...root.querySelectorAll(s)];
 const must=s=>{const e=S(s);if(!e)throw Error('Missing '+s);return e};
 const visible=e=>!!e&&e.getClientRects().length>0&&!e.hidden&&getComputedStyle(e).visibility!=='hidden';
 const click=s=>{const e=typeof s==='string'?must(s):s;if(!visible(e)||e.disabled)throw Error('Not available '+(typeof s==='string'?s:e.outerHTML));e.click()};
 const set=(s,v)=>{let e=must(s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));};
 const navBtn=v=>S('.nav[data-view="'+v+'"]'), nav=v=>{const el=navBtn(v);const details=el?.closest('details');if(details&&!details.open)click(details.querySelector('summary'));click(el);check('navigate '+v,visible(S('#'+v)))};
 const role=v=>set('#roleSelector',v), has=v=>!!navBtn(v), modal=()=>S('#modal').classList.contains('open');
 const text=(s)=>must(s).textContent.trim(), is=(s,t)=>text(s).includes(t), check=(name,pass)=>{if(!pass)throw Error(name);checks.push(name)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));const checks=[];
 const state=()=>window.paymentState, records=()=>state().orders(); const seedMerchant=records()[0].merchant, defaultChannel=S('#channels .channel span').textContent.trim();
 try{
 role('admin');
 check('admin activated',window.demoRole()==='admin');
 check('8 nonempty visible navigation groups',A('.nav-group[data-group]').filter(visible).length===8);
 for(const v of ['desk','orders','checkout','results','transactions','after-sales','callbacks','notifications','batches','reconciliation','merchant-admin','payment-config','report','merchant','audits','credential-config'])check('admin sees '+v,has(v));
 nav('transactions');click('#transactionRows .ledger');check('transaction detail opens modal',modal());
 role('merchant');check('merchant activated and stale modal closed',window.demoRole()==='merchant'&&!modal()&&!text('#modalContent'));
 check('merchant sees own portal and report',has('merchant')&&has('report'));for(const v of ['orders','checkout','transactions','after-sales','notifications','batches','reconciliation','merchant-admin','payment-config','audits','credential-config'])check('merchant cannot access '+v,!has(v));
 check('merchant data model scoped',records().length===3&&records().every(x=>x.merchant===seedMerchant));
 nav('merchant');
 check('merchant visible table excludes other merchants',!text('#merchantRows').includes('BIZ202608180118')&&text('#merchantRows').includes('BIZ202608190001'));
 nav('report');check('merchant report excludes Shanghai seeded payment',A('#summaryRows tr').reduce((n,tr)=>n+Math.round(100*Number((tr.cells[2]?.textContent||'0').replace('¥',''))),0)===13899);
 window.demoNavigate('merchant-admin');check('blocked deep navigation fails closed',!visible(S('#merchant-admin')));
 role('ops');check('ops activated and full order list permitted',window.demoRole()==='ops'&&records().length===4&&has('transactions'));
 for(const v of ['merchant-admin','payment-config','credential-config'])check('ops cannot configure '+v,!has(v));

 // Merchant setting affects actual cashier, not just the settings screen.
 role('admin');nav('merchant-admin');click('#createMerchant');set('#moId','MQA01');set('#moName','离线验收商户');click('#moSave');check('merchant creation reflected in list and state',!modal()&&text('#merchantAdminRows').includes('MQA01')&&window.demoMerchants().some(m=>m.id==='MQA01'));click('#merchantAdminRows [data-op="edit"][data-merchant="MQA01"]');set('#moName','离线验收维护商户');click('#moSave');check('merchant maintenance saved',window.demoMerchants().find(m=>m.id==='MQA01').name==='离线验收维护商户');click('#merchantAdminRows [data-op="toggle"][data-merchant="MQA01"]');click('#moSave');check('merchant disable makes cashier channels unavailable',window.merchantChannels('MQA01').length===0);click('#merchantAdminRows [data-op="toggle"][data-merchant="MQA01"]');click('#moSave');check('merchant reenable restores default channel',window.merchantChannels('MQA01').includes(defaultChannel)); nav('payment-config');set('#configMerchant','M100');const alipay=must('#payment-config input[data-channel="支付宝"]');if(alipay.checked)click(alipay);click('#saveChannelConfig');
 check('Alipay disabled in merchant configuration ledger',!window.merchantChannels('M100').includes('支付宝'));
 role('ops');
 function create(code, fen=10000, id='M100'){
   nav('orders');
   set('#opsMerchant',id);set('#opsOrder',code);set('#opsProduct','离线验收商品');set('#opsAmount',String(fen));
   click('[data-pay-action="create"]');return state().current();
 }
 const first=create('BUSINESS-QA-01');
 check('create local pending payment',first?.order==='BUSINESS-QA-01'&&first.amount===10000&&first.status==='PENDING'&&records().length===5);
 check('configured Alipay unavailable at actual cashier',!visible(S('#channels .channel[data-channel="ALIPAY"]'))||must('#channels .channel[data-channel="ALIPAY"]').disabled);
 check('WoPay remains available',A('#channels .channel').some(x=>visible(x)&&!x.disabled&&x.textContent.includes(defaultChannel)));
 nav('callbacks');set('#callbackOrder',first.no);set('#callbackMode','invalid');click('#submitCallback');
 check('invalid signature rejected without capture',first.status==='PENDING'&&state().callbacks().some(c=>c.no===first.no&&c.state==='拒绝')&&!state().notifications().some(n=>n.no===first.no));
 set('#callbackOrder',first.no);set('#callbackMode','amount');click('#submitCallback');check('callback amount mismatch rejected',first.status==='PENDING'&&state().callbacks().filter(c=>c.no===first.no&&c.state==='拒绝').length===2);
 nav('checkout');const wopay=A('#channels .channel').find(x=>visible(x)&&!x.disabled&&x.textContent.includes(defaultChannel));click(wopay);click('#payButton');
 check('payment captured once with amount and selected channel',first.status==='PAID'&&first.channel===defaultChannel&&first.amount===10000);
 check('successful capture creates merchant notification',state().notifications().filter(n=>n.no===first.no).length===1);
 click('#viewPayResult');check('payment result page reflects actual amount',visible(S('#results'))&&text('#results').includes('100.00'));
 nav('callbacks');set('#callbackOrder',first.no);set('#callbackMode','valid');click('#submitCallback');
 check('duplicate callback ignored without another notification',state().callbacks().some(c=>c.no===first.no&&c.state==='重复已忽略')&&state().notifications().filter(n=>n.no===first.no).length===1&&first.status==='PAID'&&first.refund===0);
 nav('notifications');const notice=state().notifications().find(n=>n.no===first.no), attempt=action=>click(A('[data-pay-action="notify-'+action+'"]').find(b=>b.dataset.id===notice.id));
 attempt('fail');check('notification failure enters retry',notice.state==='待重试'&&notice.attempt===1);attempt('success');
 check('notification retry sends once and terminal',notice.state==='已送达'&&notice.attempt===2&&!A('[data-pay-action="notify-fail"]').some(b=>b.dataset.id===notice.id&&visible(b)));
 nav('after-sales');
 const as=(action,o)=>A('[data-pay-action="'+action+'"]').find(b=>b.dataset.no===o.no);
 click(as('refund',first));set('#refundAmount','60');click('#confirmRefund');
 check('partial refund preserves remaining 40 and history',first.refund===6000&&first.history.length===1&&first.status==='PARTIALLY_REFUNDED');
 nav('after-sales');check('partial refund removes revoke entitlement',!as('revoke',first)||as('revoke',first).disabled);
 click(as('refund',first));set('#refundAmount','50');click('#confirmRefund');
 check('cumulative over-refund blocked',first.refund===6000&&modal()&&!!text('#refundError'));
 set('#refundAmount','40');click('#confirmRefund');check('second partial completes 100 full refund',first.refund===10000&&first.history.length===2&&first.status==='REFUNDED');
 const second=create('BUSINESS-QA-02',1200);click('#payButton');
 check('second order captures successfully',second.status==='PAID'&&second.amount===1200&&second.order==='BUSINESS-QA-02');
 nav('after-sales');click(as('revoke',second));check('revoke amount read-only and full',must('#refundAmount').readOnly&&must('#refundAmount').value==='12.00');click('#confirmRefund');
 check('successful same-day full revoke',second.status==='REVOKED'&&second.refund===1200&&second.history.length===1);
 nav('notifications');const failure=state().notifications().find(n=>n.no===second.no&&n.kind==='支付成功');for(let i=1;i<=4;i++){click(A('[data-pay-action="notify-fail"]').find(b=>b.dataset.id===failure.id));check('notification timeout attempt '+i,failure.attempt===i&&failure.state===(i===4?'已失败':'待重试'));}
 check('retry limit is terminal',!A('[data-pay-action="notify-fail"]').some(b=>b.dataset.id===failure.id));
 check('previous-day paid order not revocable',!state().canRevoke(records().find(o=>o.no==='P20260818000032')));
 const third=create('BUSINESS-QA-03',1900);click('#failPayment');check('failed payment does not capture',third.status==='FAILED'&&third.refund===0);
 const fourth=create('BUSINESS-QA-04',1900);click('#cancelPayment');check('cancelled payment does not capture',fourth.status==='CANCELLED'&&fourth.refund===0);
 nav('desk');
 const captured=records().filter(o=>['PAID','PARTIALLY_REFUNDED','REFUNDED','REVOKED'].includes(o.status));
 const gross=captured.reduce((n,o)=>n+o.amount,0), refunds=captured.reduce((n,o)=>n+o.refund,0), money=n=>'¥'+(n/100).toFixed(2);
 const kpis=A('#desk .stats b').map(e=>e.textContent.trim());
 check('dashboard gross/refund/net reflect ledger and exclude failed/cancelled',kpis[0]===money(gross)&&kpis[1]===money(refunds)&&kpis[2]===money(gross-refunds));
 nav('batches');const csv=window.ledgerOps.makeSample('微信支付',window.paymentState.day), dt=new DataTransfer();dt.items.add(new File([csv],'qa-synthetic.csv',{type:'text/csv'}));must('#ledgerFile').files=dt.files;click('#ledgerImport');
 for(let i=0;i<40&&!window.ledgerOps.batches().length;i++)await wait(50);
 const batch=window.ledgerOps.batches()[0];
 check('CSV UI creates genuine batch',!!batch&&batch.name==='qa-synthetic.csv'&&is('#ledgerResult','已导入')&&text('#ledgerRows').includes(batch.id));
 click(S('#ledgerRows [data-batch="'+batch.id+'"]'));check('batch modal shows actual bill and pending review',modal()&&is('#modalContent',batch.id)&&is('#modalContent','待复核'));click('#ledgerGoDiff');
 const imported=state().diffs().filter(d=>d.batchId===batch.id);check('new bill created actual differences',imported.length>0&&imported.every(d=>d.state==='待处理'));
 for(const d of imported){click(S('#reconciliation [data-diff="'+d.fields[0]+'"]'));check('difference in processing '+d.fields[0],d.state==='处理中');click(S('#reconciliation [data-diff="'+d.fields[0]+'"]'));check('difference resolved '+d.fields[0],d.state==='已解决');}
 nav('batches');check('batch completion reflects resolved items',text('#ledgerRows').includes('已完成'));
 const dt2=new DataTransfer();dt2.items.add(new File([csv],'duplicate.csv',{type:'text/csv'}));must('#ledgerFile').files=dt2.files;click('#ledgerImport');for(let i=0;i<40&&!is('#ledgerResult','重复');i++)await wait(50);
 check('duplicate bill rejected',window.ledgerOps.batches().length===1&&is('#ledgerResult','重复'));
 role('admin');nav('audits');set('#audTarget','退款');click('#auditSearch');check('audit query includes refund records',text('#auditRows').includes('退款'));set('#audTarget','撤销');click('#auditSearch');check('audit query includes revoke record',text('#auditRows').includes('撤销'));
 nav('credential-config');check('credential view is synthetic / masked',/脱敏|模拟|••••|[*]{3,}/.test(text('#credential-config')));
 role('merchant');check('merchant read-only state cannot create or refund other merchant order',!state().create({order:'DENIED-QA'})&&state().orders().every(o=>o.merchant===seedMerchant));

 window.qaBusiness={checks};
 }catch(e){window.qaBusiness={checks,error:String(e),stack:e.stack};}
}
const dirs=process.argv.slice(2);if(!dirs.length)dirs.push(path.resolve(__dirname,'../prototype'));
const browser=process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
for(const arg of dirs){
 const dir=path.resolve(arg),temp=fs.mkdtempSync(path.join(os.tmpdir(),'offline-business-qa-'));
 const source=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const inline=source.replace(/<script\s+src="demo-fixtures\.js"\s*><\/script>/gi,"").replace(/<script\b[^>]*src=["']https?:[^>]*>[\s\S]*?<\/script>/gi,'')
 .replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi,(tag,n)=>{const f=path.resolve(dir,n);return /\.css$/i.test(n)&&fs.existsSync(f)?'<style>'+fs.readFileSync(f,'utf8')+'</style>':'';})
 .replace(/<script\b[^>]*src=["']([\w.-]+\.js)["'][^>]*>[\s\S]*?<\/script>/gi,(_,n)=>'<script>'+fs.readFileSync(path.join(dir,n),'utf8').replace(/<\/script/gi,'<\\/script')+'</script>');
 // Keep rendered CSS enabled: clickability tests must respect actual role visibility.
 const policy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; connect-src \'none\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'">';
 const footer='<script>('+cases.toString()+')().then(()=>document.documentElement.setAttribute("data-qa-business",encodeURIComponent(JSON.stringify(window.qaBusiness))));</script>';
 fs.writeFileSync(path.join(temp,'index.html'),inline.replace('<head>','<head>'+policy).replace('</body>',()=>footer+'</body>'));
 const args=['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--disable-extensions','--window-size=1440,1000','--virtual-time-budget=8000','--user-data-dir='+path.join(temp,'profile'),'--dump-dom',pathToFileURL(path.join(temp,'index.html')).href];
 const p=cp.spawnSync(browser,args,{encoding:'utf8',timeout:45000,windowsHide:true,maxBuffer:16000000});
 const m=(p.stdout||'').match(/data-qa-business="([^"]+)"/);
 if(!m){console.error(dir+' No browser result. '+p.error+' '+(p.stderr||'').slice(0,500));process.exitCode=1;continue}
 const d=JSON.parse(decodeURIComponent(m[1]));
 if(d.error){console.error(dir+': '+d.checks.length+' PASS, '+d.error+'\n'+d.stack);console.error(d.checks);process.exitCode=1;}
 else console.log(dir+': '+d.checks.length+' business UI checks passed. '+d.checks.join('; '));
}


