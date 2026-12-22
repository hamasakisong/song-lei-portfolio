/* Actual rendered offline HTML acceptance. Run from any directory:
   node scripts/verify-caregarden-prototype.cjs [prototype dir].
   The original artifact is never modified. A loopback server serves the original assets and appends
   a test-only same-origin module while preserving the app CSP. Fresh hidden Edge profile. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http');
async function smoke(){
 const checks=[];
 const visible=e=>e?.getClientRects().length>0&&!e.hidden&&getComputedStyle(e).visibility!=='hidden';
 const all=(s,root=document)=>Array.from(root.querySelectorAll(s)).filter(visible);
 const str=e=>e?.innerText?.replace(/\s+/g,' ').trim()||'';
 const text=()=>document.body.innerText;
 const check=(n,v)=>{if(!v)throw Error(n);checks.push(n)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 async function until(predicate,n){for(let i=0;i<40;i++){const value=predicate();if(value)return value;await wait(40)}throw Error(n+'; page: '+text().slice(-800))}
 const button=(title,root=document)=>all('button',root).find(e=>str(e)===title&&!e.disabled);
 const click=async(title,root=document)=>{(await until(()=>button(title,root),'button '+title)).click();await wait(150)};
 const input=async(prefix,selector='input',root=document)=>await until(()=>all('label',root).find(e=>str(e).startsWith(prefix))?.querySelector(selector),'input '+prefix);
 const fill=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
 const nav=async(title)=>{await click(title);await wait(100);};
 const orderRow=(num)=>all('tbody tr').find(e=>str(e).includes(num));
 const td=(row,n)=>str(row.querySelectorAll('td')[n]);
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 try {
   await until(()=>document.querySelector('.hm-ledger'),'initial home');
   const start=await input('开始日期','input[type=date]'),end=await input('结束日期','input[type=date]');
   check('home contains synthetic baseline',/离线演示/.test(text())&&document.querySelector('.hm-ledger').innerText.includes(today));
   fill(start,'2000-01-01');fill(end,'2000-01-02');await click('查询概览');
   await until(()=>str(document.querySelector('.hm-ledger')).includes('2000-01-01'),'past date result');
   check('empty historical range displays zero down/paid orders',/0\s*笔支付成功[（(]支付日[）)]，\s*0\s*笔下单/.test(str(document.querySelector('.hm-ledger'))));
   check('empty historical range displays zero payment and refund',all('.hm-ledger dd').filter(e=>str(e).includes('0.00')).length>=2);
   fill(start,today);fill(end,today);await click('查询概览');
   await until(()=>str(document.querySelector('.hm-ledger')).includes(today),'restore today');
   check('today has real nonzero rows',!/0\s*笔下单/.test(str(document.querySelector('.hm-ledger')))||/[1-9]\d*\s*笔下单/.test(str(document.querySelector('.hm-ledger'))));

   await nav('模拟收银');
   const checkout=await until(()=>document.querySelector('.demo-checkout'),'checkout render');
   const merchantOrder='QA-BROWSER-'+Date.now().toString(36).toUpperCase();
   fill(await input('商户订单号','input',checkout),merchantOrder);
   fill(await input('支付金额（元）','input',checkout),'123.45');
   await click('创建模拟订单',checkout);
   const actualOrder=await until(()=>/PAY-SIM-[A-Z0-9]+-\d+/.exec(str(checkout))?.[0],'created order ID');
   check('new order created with waiting status',str(checkout).includes('123.45 元')&&str(checkout).includes('待支付'));
   await click('模拟支付失败',checkout);
   check('simulated failure lets cashier retry',str(checkout).includes('本次支付尝试失败')&&str(checkout).includes('待支付'));
   await click('模拟支付成功',checkout);
   check('cashier succeeds without real payment',str(checkout).includes('模拟支付成功')&&str(checkout).includes('支付成功'));

   await nav('交易管理');
   fill(await input('商户订单号'),merchantOrder);await click('查询交易');
   let row=await until(()=>orderRow(merchantOrder),'find created payment');
   check('transaction management shows actual amount and available balance',td(row,2)==='123.45'&&td(row,5)==='123.45'&&str(row).includes('支付成功'));
   for(const [amount,remaining] of [['20.00','103.45'],['10.00','93.45']]){
     await click('申请退款',row);fill(await input('退款金额（元）'),amount);fill(await input('退款原因','textarea'),'浏览器验收（虚构）');await click('核对退款信息');await click('确认提交退款');
     row=await until(()=>orderRow(merchantOrder),'refund returns to transaction rows');
     check('partial refund '+amount+' reduces available to '+remaining,td(row,5)===remaining);
   }
   check('multiple refunds total 30.00',td(row,3)==='30.00');
   await nav('退款管理');fill(await input('原商户订单号'),merchantOrder);await click('查询退款');
   await until(()=>all('.refund-table tbody tr').length===2,'exactly two refund rows');
   check('refund list includes both new partial amounts',all('.refund-table tbody tr').map(r=>td(r,2)).sort().join(',')==='10.00,20.00');
   await click('查看退款详情',all('.refund-table tbody tr')[0]);await until(()=>text().includes('商户结果通知'),'refund detail opens');
   check('single refund detail has only its own success notification',(text().match(/退款成功通知：已送达/g)||[]).length===1);
   await click('返回退款记录');

   await nav('商户通知');fill(await input('平台订单号'),actualOrder);await click('查询通知');
   await until(()=>all('tbody tr').length===3,'three events on new order');
   check('one payment and two refund events visible',all('tbody tr').filter(r=>str(r).includes('付款成功')||str(r).includes('支付成功')).length===1&&all('tbody tr').filter(r=>str(r).includes('退款成功')).length===2);
   fill(await input('平台订单号'),'PAY-DEMO-0003');await click('查询通知');
   const failed=await until(()=>all('tbody tr').find(r=>str(r).includes('自动重试已耗尽')),'exhausted notification');
   await click('查看投递详情',failed);
   const dialog=await until(()=>document.querySelector('dialog[open]'),'notification dialog');
   const before=all('tbody tr',dialog).length;check('notification dialog includes all initial attempts',before>=3);
   await click('安排重新发送',dialog);fill(await input('重发原因','textarea',dialog),'浏览器验收重试');
   await click('确认重发通知',dialog);
   await until(()=>all('tbody tr',dialog).length===before+1,'redelivery append');
   check('notification redelivery shows appended success and clears error',str(dialog).includes('已送达')&&all('tbody tr',dialog).length===before+1);
   await click('关闭',dialog);

   await nav('对账');await click('生成模拟账单');
   await until(()=>all('button').some(b=>str(b).startsWith('批次 ')&&b.getAttribute('aria-pressed')==='true'),'generated selected batch');
   if(button('开始对账'))await click('开始对账');else await click('重新对账（保留历史）');
   await until(()=>/平台成功\s*\d+\s*笔，平账\s*\d+\s*笔，差错\s*\d+\s*笔/.test(text()),'actual reconciliation result');
   check('generated batch has computed counts and at least one difference',/平台成功\s*[1-9]\d*\s*笔/.test(text())&&/差错\s*[1-9]\d*\s*笔/.test(text()));
   const prior=all('button[aria-pressed]').filter(b=>str(b).startsWith('对账 ')).length;
   await click('重新对账（保留历史）');
   await until(()=>all('button[aria-pressed]').filter(b=>str(b).startsWith('对账 ')).length===prior+1,'reconciliation historical run appended');
   check('rerun records new run while retaining old history',true);
 }catch(error){return {checks,error:String(error),page:text().slice(-2200)}}
 return {checks};
}
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../public/prototypes/lifecaregarden-payment'));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'caregarden-qa-profile-'));
const original=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const moduleText='('+smoke.toString()+')().then(result=>document.documentElement.setAttribute("data-caregarden-qa",encodeURIComponent(JSON.stringify(result))))';
const server=http.createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    if(url.pathname==='/qa-check.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});return res.end(moduleText)}
    if(url.pathname==='/'||url.pathname==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(original.replace('</body>','<script type="module" src="/qa-check.js"></script></body>'))}
    const local=path.resolve(dir,'.'+decodeURIComponent(url.pathname));
    if(!local.startsWith(dir+path.sep)||!fs.statSync(local).isFile())throw Error('not found');
    const mime={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg'};
    res.writeHead(200,{'Content-Type':mime[path.extname(local)]||'application/octet-stream'});fs.createReadStream(local).pipe(res);
  }catch(_){res.writeHead(404).end()}
});
server.listen(0,'127.0.0.1',()=>{
 const browser=process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
 const args=['--headless=new','--disable-gpu','--no-first-run','--disable-default-apps','--disable-extensions','--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size=1440,1000','--virtual-time-budget=20000','--user-data-dir='+profile,'--dump-dom','http://127.0.0.1:'+server.address().port+'/index.html'];
 const p=cp.execFile(browser,args,{encoding:'utf8',timeout:45000,windowsHide:true,maxBuffer:16000000},(error,stdout,stderr)=>{
   server.close();
   const result=stdout?.match(/data-caregarden-qa="([^"]+)"/);
   if(!result){console.error('No UI result: '+String(error)+' '+stderr.slice(-1500)+' OUTPUT '+stdout?.slice(0,1400)+' END '+stdout?.slice(-1000));process.exitCode=1;return}
   const report=JSON.parse(decodeURIComponent(result[1]));console.log(JSON.stringify(report,null,2));
   if(report.error)process.exitCode=1;
 });
});
