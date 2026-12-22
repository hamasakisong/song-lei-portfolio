/* Offline UI regression; node verify-aggregate-prototype.cjs <prototype-directory> [more...]. Requires Edge or CHROME_PATH. No payment APIs are used. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),{pathToFileURL}=require('node:url');
function cases(){
const S=(s,root=document)=>root.querySelector(s),A=(s,root=document)=>[...root.querySelectorAll(s)],clk=s=>{let b=S(s);if(!b)throw new Error('Missing '+s);b.click()},choose=(s,v)=>{const b=S(s);b.value=v;b.dispatchEvent(new Event('change',{bubbles:true}))};
const names=[],check=(name,bool)=>{if(!bool)throw Error(name);names.push(name)},nav=v=>clk('.nav[data-view="'+v+'"]'),tr=()=>S('#transactionRows tr'),open=()=>S('#modal').classList.contains('open'),state=()=>tr().cells[6].textContent;
const cell=(i)=>tr().cells[i].textContent, amountTest=v=>{S('#refundAmount').value=v;clk('#confirmRefund')};
try {
nav('transactions');check('4 seeded records',A('#transactionRows tr').length===4);S('#transactions input[placeholder]').value='NO-MATCH';clk('#searchButton');check('missing order gives actual empty state',S('#recordCount').textContent==='共 0 条'&&S('#transactionRows').textContent.includes('没有符合'));
clk('#transactions .filter .plain');check('reset clears input and restores 4',S('#transactions input[placeholder]').value===''&&S('#recordCount').textContent==='共 4 条');
choose('#statusFilter','REFUNDED');clk('#searchButton');check('status filter exact',S('#recordCount').textContent==='共 1 条');
clk('#transactions .filter .plain');S('#transactions input[placeholder]').value='BIZ202608190001，BIZ202608180032';clk('#searchButton');check('multiple order matching',S('#recordCount').textContent==='共 2 条');
clk('#transactions .filter .plain');clk('#transactionRows .refund');
for(const v of ['-1','0','20.00','1.001','1e0','1元','']){amountTest(v);check('reject invalid '+JSON.stringify(v),open()&&!!S('#refundError').textContent&&cell(8)==='¥0.00')}
amountTest('5');check('valid partial ¥5, ¥14.99 remaining, second action exists',!open()&&state()==='部分退款'&&cell(8)==='¥5.00'&&cell(9)==='¥14.99'&&!!tr().querySelector('.refund'));
clk('#transactionRows .refund');amountTest('15');check('over remaining rejected',open()&&cell(8)==='¥5.00');amountTest('14.99');check('final partial fully refunded',!open()&&state()==='已退款'&&cell(9)==='¥0.00'&&!tr().querySelector('.refund'));clk('#transactionRows .ledger');check('two distinct refunds rendered',A('#modalContent li').length===2&&S('#modalContent').textContent.includes('¥14.99'));clk('#modal .close');
nav('merchant');check('merchant ledger reflects full refund',S('#merchantRows tr').cells[6].textContent==='¥19.99'&&S('#merchantRows tr').cells[7].textContent==='¥0.00');
choose('#merchant .filter select','已退款');clk('#merchantSearch');check('scoped merchant query',A('#merchantRows tr').length===1&&S('#merchantRows tr').cells[1].textContent==='BIZ202608190001');clk('#reset-merchant');
nav('checkout');clk('#payButton');let n=S('.checkout-card .muted').textContent;check('new draft is pending',n.includes('待支付'));nav('transactions');check('new tx does not change historical order',S('#recordCount').textContent==='共 5 条'&&state()==='待支付'&&A('#transactionRows tr')[1].cells[6].textContent==='已退款');nav('checkout');clk('.channel[data-channel="ALIPAY"]');clk('#payButton');check('payment terminal disabled',S('#payButton').disabled);nav('transactions');check('new tx paid, original untouched',state()==='成功'&&cell(4)==='支付宝'&&A('#transactionRows tr')[1].cells[6].textContent==='已退款');nav('checkout');clk('#newDemoOrder');check('second draft unique',n!==S('.checkout-card .muted').textContent);
nav('report');let days=A('#summaryRows tr').length;check('day report shown',days>1&&S('#report thead th').textContent==='日期');choose('#granularity','month');clk('#reportSearch');check('monthly report truly grouped',A('#summaryRows tr').length===1&&S('#summaryRows tr').cells[0].textContent==='2026-08'&&S('#report thead th').textContent==='月份');check('report sums paid orders excluding pending',S('#summaryRows tr').cells[1].textContent==='5'&&S('#summaryRows tr').cells[3].textContent==='¥69.99');
nav('reconciliation');const type=S('#reconciliation .table-tools select'), sel=A('#reconciliation .table-tools select')[1];type.selectedIndex=1;type.dispatchEvent(new Event('change'));check('diff type filtering',A('#reconciliation tbody tr').length===1);
clk('#reconciliation .resolve');check('reduction of open-count',S('#reconciliation .stats b').textContent==='1'&&S('#reconciliation tbody').textContent.includes('处理中'));clk('#reconciliation .resolve');check('diff terminal resolved',S('#reconciliation tbody').textContent.includes('已解决')&&!S('#reconciliation tbody .resolve')&&A('#reconciliation .stats b')[2].textContent==='1');sel.value='待处理';sel.dispatchEvent(new Event('change'));check('combined diff filters empty',S('#reconciliation tbody').textContent.includes('没有符合'));
const out=[];const old=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)out.push([this.download,this.href]);else old.call(this)};
nav('transactions');S('#transactions input[placeholder]').value='BIZ202608190001';clk('#searchButton');clk('#transactions [data-export]');nav('report');clk('#report [data-export]');nav('merchant');clk('#merchant [data-export]');nav('reconciliation');clk(S('#exportDiff')?'#exportDiff':'#reconciliation .page-title .secondary');check('4 named xlsx blob downloads',out.length===4&&out.every(([name,u])=>name.endsWith('.xlsx')&&u.startsWith('blob:')));
window.qaCases={ok:names,downloads:out};
} catch(e){window.qaCases={ok:names,error:String(e),stack:e.stack}}
}
const dirs=process.argv.slice(2);if(!dirs.length)dirs.push(path.resolve(__dirname,'../prototype'));
const browser=process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
for(const dirArg of dirs){const dir=path.resolve(dirArg),temp=fs.mkdtempSync(path.join(os.tmpdir(),'offline-aggregate-qa-'));
 const src=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const selfContained=src.replace(/<script\s+src="demo-fixtures\.js"\s*><\/script>/gi,"").replace(/<script src="https:[^>]*><\/script>/g,'').replace(/<link[^>]*>/g,'').replace(/<script src="([\w.-]+\.js)"><\/script>/g,(_,n)=>'<script>'+fs.readFileSync(path.join(dir,n),'utf8')+'<\/script>');
 const policy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; connect-src \'none\'; style-src \'unsafe-inline\'; form-action \'none\'">';
 const setup='<script>window.qaBlobs=[];const origURL=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{window.qaBlobs.push(b);return origURL(b)};<\/script>';
 const finish='<script>('+cases.toString()+')();Promise.all(window.qaBlobs.map(b=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(b)}))).then(v=>{window.qaCases.files=v;document.documentElement.setAttribute("data-qa",encodeURIComponent(JSON.stringify(window.qaCases)))});<\/script>';
 fs.writeFileSync(path.join(temp,'index.html'),selfContained.replace('<head>','<head>'+policy+setup).replace('</body>',()=>finish+'</body>'));
 const r=cp.spawnSync(browser,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--disable-extensions','--virtual-time-budget=2500','--user-data-dir='+path.join(temp,'profile'),'--dump-dom',pathToFileURL(path.join(temp,'index.html')).href],{encoding:'utf8',timeout:35000,windowsHide:true,maxBuffer:16000000});
 const m=(r.stdout||'').match(/data-qa="([^"]+)"/);if(!m)throw Error('Browser returned no result: '+r.error+' '+(r.stderr||'').slice(0,400));const d=JSON.parse(decodeURIComponent(m[1]));
 if(d.error){console.error(d.ok,d.error,d.stack);process.exitCode=1;continue}
 for(let i=0;i<d.files.length;i++){const b=Buffer.from(d.files[i].split(',')[1],'base64');if(b.readUInt32LE(0)!==0x04034b50)throw Error('Not a ZIP workbook');fs.writeFileSync(path.join(temp,'report-'+i+'.xlsx'),b)}
 console.log(dir+': '+d.ok.length+' checks passed; '+d.files.length+' xlsx files verified. XLSX_DIR='+temp);
}

