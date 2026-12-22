const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http');
async function smoke(){
const checks=[],seen={},wait=ms=>new Promise(r=>setTimeout(r,ms)),txt=()=>document.body.innerText,go=async p=>{location.hash='/'+p;await wait(300)},button=s=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===s),api=async(p,m='GET',b)=>{const r=await fetch('/api/'+p,{method:m,body:b&&JSON.stringify(b)});return [r.status,await r.json()]};
function check(t,v){if(!v)throw Error(t);checks.push(t)}
try{await wait(450);await go('query');let n=(await api('cases'))[1].total;seen.total=n;let text1=document.querySelector('tbody')?.innerText;check('query visible and first 10 shown',text1&&txt().includes('1–10'));button('下一页').click();await wait(250);check('second page changes rows and range',document.querySelector('tbody').innerText!==text1&&txt().includes('11–'+Math.min(n,20)));const r=(await api('cases?page_size=100'))[1].items;let c=r[0];await go('cases/'+c.id);check('room detail with stages',txt().includes(c.room_label)&&txt().includes('办理入口'));await go('cases/'+c.id+'?stage=finance');check('ledger mounted',txt().includes('购房款台账'));seen.finance=(await api('cases/'+c.id+'/ledger/receipts','POST',{payer:'模拟甲',amount:'100',reference:'QA',method:'银行转账',received_date:'2026-12-01',evidence:'模拟'}))[0];check('offline ledger write explicitly rejected',seen.finance===403);const review=r.find(x=>x.pending_cents>0);if(review){await go('cases/'+review.id+'?stage=finance');check('review sample and payment lines visible',txt().includes('确认到账')&&txt().includes('待核实'));const note=[...document.querySelectorAll('label')].find(l=>l.innerText.includes('核实说明'))?.querySelector('input');
Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(note,'回归：核对样例凭证');note.dispatchEvent(new Event('input',{bubbles:true}));await wait(100);const approve=button('确认到账');check('review button enabled after note',approve&&!approve.disabled);approve.click();await wait(200);check('review UI shows unsupported message; pending preserved',txt().includes('离线演示暂不支持购房款登记与核实')&&(await api('cases/'+review.id))[1].pending_cents===review.pending_cents);
check('offline receipt confirmation rejected',(await api('cases/'+review.id+'/ledger/receipts/'+review.receipts.find(x=>x.status==='待核实').id+'/review','POST',{status:'已确认',note:'回归'}))[0]===403)}
await go('settings');seen.backup=txt().slice(-750);check('backup page exists but unavailable',txt().includes('备份')&&/离线演示|未纳入/.test(txt())&&(await api('admin/backups'))[0]===403);
button('立即备份')?.click();await wait(200);check('backup button reports unsupported, no false success',txt().includes('此操作未纳入离线演示')&&!txt().includes('已创建备份：'));
if(n>14){const d=r.find(x=>x.status==='资料待补齐'&&x.agreement_status==='已签'),co=r.find(x=>x.buyers.length>1),done=r.find(x=>x.owner_collected_at);await go('cases/'+d.id+'?stage=signing');check('missing specific document blocks displayed',txt().includes(d.missing_documents[0])&&!!document.querySelector('fieldset:disabled, button[type=submit]:disabled'));check('missing document blocks signing in adapter',(await api('cases/'+d.id+'/stages/signing','POST',{status:'已办结'}))[0]===409);await go('cases/'+co.id+'?stage=intake');check('joint buyers names rendered',co.buyers.every(x=>txt().includes(x.name)));await go('cases/'+done.id);check('completed collector displayed',txt().includes(done.owner_collector_name));await go('cases/'+done.id+'?stage=signing');check('completed signing UI offers no rollback or cancellation action',!Array.from(document.querySelectorAll('button')).some(x=>/回退|撤回|回滚|取消办理/.test(x.innerText))&&!button('记录网签办理'));await go('cases/'+done.id+'?stage=collection');check('completed collection has no rollback action',!Array.from(document.querySelectorAll('button')).some(x=>/回退|撤回|回滚|取消办理/.test(x.innerText)));
const blocked=(await api('cases/'+d.id+'/stages/certificate','POST',{at:'2026-12-01T08:00:00Z'}))[0];check('certificate before signing blocked',blocked===409);
const q=r.find(x=>x.status==='待业主领证');await go('cases/'+q.id+'?stage=collection');const candidates=[...document.querySelectorAll('select[name=buyer_id] option')].filter(o=>o.value);check('collection can select only actual buyers',candidates.length===q.buyers.length&&candidates.every(o=>q.buyers.some(b=>b.name===o.textContent&&String(b.id)===o.value)));await go('query');const s=document.querySelectorAll('.work-filters select')[2];s.value='资料待补齐';s.dispatchEvent(new Event('change',{bubbles:true}));await wait(250);check('stage filter returns matching rows only',document.querySelector('tbody').innerText.includes('资料待补齐')&&!document.querySelector('tbody').innerText.includes('已完成')&&!txt().includes('共 '+n+' 条'))}
return {checks,seen}}catch(e){return {error:String(e),checks,seen,page:txt().slice(-2200)}}}
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../public/prototypes/home-information-management'));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'estate-qa-profile-'));
const original=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const moduleText='('+smoke.toString()+')().then(result=>document.documentElement.setAttribute("data-estate-qa",encodeURIComponent(JSON.stringify(result))))';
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
   const result=stdout?.match(/data-estate-qa="([^"]+)"/);
   if(!result){console.error('No UI result: '+String(error)+' '+stderr.slice(-1500)+' OUTPUT '+stdout?.slice(0,1400)+' END '+stdout?.slice(-1000));process.exitCode=1;return}
   const report=JSON.parse(decodeURIComponent(result[1]));console.log(JSON.stringify(report,null,2));
   if(report.error)process.exitCode=1;
 });
});
