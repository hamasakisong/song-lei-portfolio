/* Dense demonstration data acceptance. Uses shipped production-like fixture script, without replacing its data.
   Run: node verify-demo-dataset.cjs [prototype-directory ...]. Fresh isolated Edge; all external connections denied. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),{pathToFileURL}=require('node:url');
async function cases(){
 const S=(s,r=document)=>r.querySelector(s), A=(s,r=document)=>[...r.querySelectorAll(s)], must=s=>{const e=S(s);if(!e)throw Error('Missing '+s);return e};
 const text=s=>must(s).textContent.trim(), checks=[], check=(name,pass)=>{if(!pass)throw Error(name);checks.push(name)}, click=s=>{const e=typeof s==='string'?must(s):s;if(!e||e.disabled)throw Error('Missing/disabled control '+s);e.click()};
 const set=(s,v)=>{const e=must(s);e.value=v;if(e.value!==v)throw Error('Invalid option '+s+' '+v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
 const nav=v=>{const b=must('.nav[data-view="'+v+'"]'), group=b.closest('details');if(group&&!group.open)group.open=true;click(b);check('view '+v,must('#'+v).classList.contains('visible'))};
 const asCents=s=>Math.round(Number(String(s).replace(/[¥￥,]/g,''))*100);
 const money=n=>'¥'+(n/100).toFixed(2), sum=(a,key)=>a.reduce((n,o)=>n+o[key],0), captured=o=>['PAID','PARTIALLY_REFUNDED','REFUNDED','REVOKED'].includes(o.status);
 const state=window.paymentState, orders=state.orders(), merchants=window.demoMerchants(), batches=window.ledgerOps.batches(), channels=[...new Set(orders.filter(captured).map(o=>o.channel))];
 const counts=()=>({orders:state.orders().map(o=>o.no).sort(),merchants:window.demoMerchants().map(m=>m.id).sort(),batches:window.ledgerOps.batches().map(b=>b.id).sort(),notifications:state.notifications().map(n=>n.id).sort(),callbacks:state.callbacks().map(c=>c.id).sort(),diffs:state.diffs().map(d=>d.fields[0]).sort(),audit:window.merchantOps.auditRows().map(a=>a.trace).sort()});
 try{
 const prior=sessionStorage.getItem('__qaDenseReload');
 if(prior){
   const saved=JSON.parse(prior);checks.push(...saved.checks);
   check('browser actual reload preserves all unique order/merchant/batch/notification/callback/difference/audit IDs exactly',JSON.stringify(counts())===JSON.stringify(saved.counts));
   sessionStorage.removeItem('__qaDenseReload');return {checks,metrics:saved.metrics};
 }
 check('at least 80 real demo orders',orders.length>=80);
 check('at least 12 actual demo merchants',merchants.length>=12);
 check('unique order and merchant IDs',new Set(orders.map(o=>o.no)).size===orders.length&&new Set(merchants.map(m=>m.id)).size===merchants.length);
 check('all three settled channels present in data',channels.length===3&&channels.includes('微信支付')&&channels.includes('支付宝'));
 check('demo includes all seven key states',['PAID','PARTIALLY_REFUNDED','REFUNDED','REVOKED','FAILED','CANCELLED','PENDING'].every(st=>orders.some(o=>o.status===st)));
 check('cross month seed',new Set(orders.map(o=>o.time.slice(0,7))).size>=2);
 check('all seed money integer fen and refunds bounded',orders.every(o=>Number.isSafeInteger(o.amount)&&o.amount>0&&Number.isSafeInteger(o.refund)&&o.refund>=0&&o.refund<=o.amount));
 check('19.99 original first order intact',orders.some(o=>o.no==='P20260819000001'&&o.amount===1999&&o.refund===0&&o.status==='PAID'));
 // Capture actual downloadable XLSX blob and read SpreadsheetML file from stored ZIP entries; never mock export rows.
 const files=[];const original=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{files.push(b);return original(b)};
 HTMLAnchorElement.prototype.click=function(){if(!this.download)throw Error('Unexpected anchor navigation')};
 async function workbook(selector){const before=files.length;click(selector);check('actual workbook blob generated '+selector,files.length===before+1&&files.at(-1).type.includes('spreadsheetml'));
   const u=new Uint8Array(await files.at(-1).arrayBuffer()), dv=new DataView(u.buffer), dec=new TextDecoder();let pos=0,xml;
   while(pos+30<=u.length&&dv.getUint32(pos,true)===0x04034b50){let nameLen=dv.getUint16(pos+26,true),extra=dv.getUint16(pos+28,true),name=dec.decode(u.slice(pos+30,pos+30+nameLen)),size=dv.getUint32(pos+18,true),start=pos+30+nameLen+extra;if(name==='xl/worksheets/sheet1.xml')xml=dec.decode(u.slice(start,start+size));pos=start+size}
   if(!xml)throw Error('XLSX lacks sheet XML');const d=new DOMParser().parseFromString(xml,'application/xml');if(d.querySelector('parsererror'))throw Error('Invalid worksheet XML');
   return [...d.getElementsByTagName('row')].map(r=>[...r.getElementsByTagName('c')].map(c=>c.getAttribute('t')==='n'?Number(c.getElementsByTagName('v')[0].textContent):c.getElementsByTagName('t')[0]?.textContent||''))
 }
 nav('transactions');
 const reset=()=>click('#transactions .filter .plain'), inputs=()=>A('#transactions .filter input[type=date]'), rowNos=()=>A('#transactionRows tr').filter(r=>r.cells.length>2).map(r=>r.cells[3].textContent.trim());
 const count=()=>Number(text('#recordCount').match(/\d+/)?.[0]), search=()=>click('#searchButton');
 const assertList=(name,want)=>{check(name+' count '+want.length,count()===want.length);const shown=rowNos();check(name+' actual displayed identifiers',shown.length===Math.min(10,want.length)&&shown.every(n=>want.some(o=>o.no===n)))};
 reset();assertList('full ledger',orders);const page1=rowNos();click('#transactions .pager [data-step="1"]');
 check('paged list shows next 10 disjoint rows',rowNos().length===10&&rowNos().every(n=>!page1.includes(n)));
 click('#transactions .pager [data-step="-1"]');check('previous page returns original IDs',JSON.stringify(rowNos())===JSON.stringify(page1));
 reset();set('#transactions input[placeholder]','P20260819000001');search();assertList('exact payment number',orders.filter(o=>o.no==='P20260819000001'));check('original seed displayed 19.99',text('#transactionRows').includes('19.99'));
 reset();set('#statusFilter','PARTIALLY_REFUNDED');search();assertList('partially refunded',orders.filter(o=>o.status==='PARTIALLY_REFUNDED'));
 reset();const pr=orders.find(o=>o.province!=='北京')?.province;const prSel=A('#transactions .filter select')[0];check('province appears in dropdown from seed',[...prSel.options].some(o=>o.value===pr));prSel.value=pr;search();assertList('province '+pr,orders.filter(o=>o.province===pr));
 reset();const merchant=merchants.find(m=>m.id!=='M100'&&orders.some(o=>o.merchant===m.name));const ms=must('#txMerchantFilter'), val=[...ms.options].find(o=>o.value===merchant.id||o.value===merchant.name)?.value;if(!val)throw Error('Merchant filter lacks seeded merchant');set('#txMerchantFilter',val);search();assertList('merchant '+merchant.id,orders.filter(o=>o.merchantId===merchant.id||o.merchant===merchant.name));
 reset();const mons=[...new Set(orders.map(o=>o.time.slice(0,7)))].sort(),end=mons.at(-1)+'-'+String(new Date(Number(mons.at(-1).slice(0,4)),Number(mons.at(-1).slice(5,7)),0).getDate()).padStart(2,'0'),from=mons.at(-2)+'-01';
 const [f,t]=inputs();f.value=from;t.value=end;search();const selected=orders.filter(o=>o.time.slice(0,10)>=from&&o.time.slice(0,10)<=end);assertList('cross month query',selected);
 const sheet=await workbook('#transactions [data-export]'), exported=sheet.slice(1);
 check('query export includes all matching rows across pages',exported.length===selected.length&&new Set(exported.map(r=>r[3])).size===selected.length&&exported.every(r=>selected.some(o=>r[3]===o.no&&typeof r[5]==='number'&&Math.round(r[5]*100)===o.amount&&Math.round(r[8]*100)===o.refund)));
 check('query export aggregate gross/refund matches ledger',Math.round(exported.reduce((n,r)=>n+r[5],0)*100)===sum(selected,'amount')&&Math.round(exported.reduce((n,r)=>n+r[8],0)*100)===sum(selected,'refund'));
 nav('desk');const paid=orders.filter(captured),gross=sum(paid,'amount'),refund=sum(paid,'refund'), kpis=A('#desk .stats b').map(x=>asCents(x.textContent));
 check('dashboard totals match entire seed ledger',kpis[0]===gross&&kpis[1]===refund&&kpis[2]===gross-refund);
 const channelRows=A('#desk tbody tr');for(const c of channels){const expected=paid.filter(o=>o.channel===c),r=channelRows.find(e=>e.cells[0]?.textContent===c);check('dashboard channel amount '+c,!!r&&Number(r.cells[1].textContent)===expected.length&&asCents(r.cells[2].textContent)===sum(expected,'amount')&&asCents(r.cells[3].textContent)===sum(expected,'refund'))}
 nav('report');click('#reset-report');set('#granularity','month');click('#reportSearch');const monthly=new Map();for(const o of paid){const m=o.time.slice(0,7),a=monthly.get(m)||[0,0,0];a[0]++;a[1]+=o.amount;a[2]+=o.refund;monthly.set(m,a)}
 const rr=A('#summaryRows tr').map(r=>[...r.cells].map(c=>c.textContent.trim()));
 check('monthly UI row count actual grouping',rr.length===monthly.size&&rr.length>=2);
 check('monthly UI gross/refunds/net/count accurate',rr.every(([m,c,g,r,n])=>monthly.has(m)&&Number(c)===monthly.get(m)[0]&&asCents(g)===monthly.get(m)[1]&&asCents(r)===monthly.get(m)[2]&&asCents(n)===monthly.get(m)[1]-monthly.get(m)[2]));
 const xs=await workbook('#report [data-export]');check('monthly workbook matches all groups and numeric amounts',xs.length===monthly.size+1&&xs.slice(1).every(([m,c,g,r,n])=>monthly.has(m)&&Number(c)===monthly.get(m)[0]&&typeof g==='number'&&Math.round(g*100)===monthly.get(m)[1]&&Math.round(r*100)===monthly.get(m)[2]&&Math.round(n*100)===monthly.get(m)[1]-monthly.get(m)[2]));
 const reportText=text('#report .channel-card');for(const ch of channels){const share=(sum(paid.filter(o=>o.channel===ch),'amount')*100/gross).toFixed(1)+'%';check('report payment share '+ch,reportText.includes(ch+' '+share))}
 nav('callbacks');check('seed callback records visible and attached to valid local orders',state.callbacks().length>0&&state.callbacks().every(c=>orders.some(o=>o.no===c.no))&&S('#callbacks tbody tr').cells.length>2);
 nav('notifications');check('seed notification records visible and attached to valid local orders',state.notifications().length>0&&state.notifications().every(n=>orders.some(o=>o.no===n.no))&&S('#notifications tbody tr').cells.length>2);
 nav('batches');check('seed reconciliation batches visible',batches.length>0&&S('#ledgerRows tbody tr').cells.length>2);nav('reconciliation');check('seed differences visible',state.diffs().length>2&&S('#reconciliation tbody tr').cells.length>2);
 nav('audits');check('historical audit records visible',window.merchantOps.auditRows().length>0&&S('#auditRows tr').cells.length>2);
 const metrics={orders:orders.length,merchants:merchants.length,channels,months:mons.length,callbacks:state.callbacks().length,notifications:state.notifications().length,batches:batches.length,diffs:state.diffs().length,audits:window.merchantOps.auditRows().length,gross,refund,net:gross-refund};
 set('#roleSelector','merchant');nav('merchant');click('#reset-merchant');const own=orders.filter(o=>o.merchantId==='M100'||o.merchant===merchants.find(m=>m.id==='M100').name);
 check('merchant model excludes all other merchants',state.orders().length===own.length&&state.orders().every(o=>own.some(x=>x.no===o.no)));
 const mSheet=await workbook('#merchant [data-export]');check('merchant XLSX data isolation including all pages',mSheet.length===own.length+1&&mSheet.slice(1).every(r=>own.some(o=>o.no===r[2])));
 nav('report');click('#reset-report');set('#granularity','month');click('#reportSearch');
 check('merchant report totals match own captured amount only',A('#summaryRows tr').reduce((n,r)=>n+asCents(r.cells[2].textContent),0)===sum(own.filter(captured),'amount'));
 set('#roleSelector','ops');state.save();
 sessionStorage.setItem('__qaDenseReload',JSON.stringify({checks,metrics,counts:counts()}));
 location.reload();return null;
 }catch(e){return {checks,error:String(e),stack:e.stack}}
}
const dirs=process.argv.slice(2);if(!dirs.length)dirs.push(path.resolve(__dirname,'../prototype'));
const browser=process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
for(const arg of dirs){
 const dir=path.resolve(arg),temp=fs.mkdtempSync(path.join(os.tmpdir(),'offline-dense-qa-')),source=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 if(!source.includes('demo-fixtures.js'))throw Error('Dataset script absent: '+dir);
 const inline=source.replace(/<script\b[^>]*src=["']https?:[^>]*>[\s\S]*?<\/script>/gi,'')
 .replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi,(tag,n)=>{const f=path.resolve(dir,n);return /\.css$/i.test(n)&&fs.existsSync(f)?'<style>'+fs.readFileSync(f,'utf8')+'</style>':'';})
 .replace(/<script\b[^>]*src=["']([\w.-]+\.js)["'][^>]*>[\s\S]*?<\/script>/gi,(_,n)=>'<script>'+fs.readFileSync(path.join(dir,n),'utf8').replace(/<\/script/gi,'<\\/script')+'</script>');
 const policy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; connect-src \'none\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'">';
 const footer='<script>('+cases.toString()+')().then(r=>{if(r)document.documentElement.setAttribute("data-qa-dense",encodeURIComponent(JSON.stringify(r)))}).catch(e=>document.documentElement.setAttribute("data-qa-dense",encodeURIComponent(JSON.stringify({checks:[],error:String(e),stack:e.stack}))));</script>';
 fs.writeFileSync(path.join(temp,'index.html'),inline.replace('<head>','<head>'+policy).replace('</body>',()=>footer+'</body>'));
 const p=cp.spawnSync(browser,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--disable-extensions','--window-size=1440,1000','--virtual-time-budget=15000','--user-data-dir='+path.join(temp,'profile'),'--dump-dom',pathToFileURL(path.join(temp,'index.html')).href],{encoding:'utf8',timeout:60000,windowsHide:true,maxBuffer:16000000});
 const m=(p.stdout||'').match(/data-qa-dense="([^"]+)"/);
 if(!m){console.error(dir+' No result (actual reload may not have completed). '+p.error+' '+(p.stderr||'').slice(0,500));process.exitCode=1;continue}
 const d=JSON.parse(decodeURIComponent(m[1]));
 if(d.error){console.error(dir+': '+d.checks.length+' PASS, '+d.error+'\n'+d.stack);console.error(d.checks);process.exitCode=1;}
 else console.log(dir+': '+d.checks.length+' dense dataset UI checks passed.\n'+JSON.stringify(d.metrics)+'\n'+d.checks.join('; '));
}

