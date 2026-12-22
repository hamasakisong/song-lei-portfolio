const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http');
async function smoke(){
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),btn=s=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===s);
 const navigate=async(label)=>{const el=[...document.querySelectorAll('.menu-page')].find(b=>b.textContent.trim()===label);if(!el)return false;const h=el.closest('.menu-group').querySelector('button');if(h.getAttribute('aria-expanded')==='false')h.click();el.click();await wait(150);return true};
 await wait(450);
 const pages=[...new Set([...document.querySelectorAll('.menu-page')].map(b=>b.textContent.trim()))];
 const out={pages:[],evidence:{},errors:[]},orig=console.error;
 console.error=(...args)=>{out.errors.push([args.map(String).join(' ').slice(0,200),out.current]);orig.apply(console,args)};
 window.addEventListener('unhandledrejection',e=>out.errors.push([String(e.reason),out.current]));
 window.addEventListener('error',e=>out.errors.push([e.message,out.current]));
 for(const name of [...pages.filter(x=>!x.includes('月度入账')),...pages.filter(x=>x.includes('月度入账'))]){out.current=name;await navigate(name);const main=document.querySelector('main')||document.querySelector('#app');const line=(main?.innerText||'').replace(/\n+/g,' ').trim();out.pages.push([name,line.length,!!document.querySelector('.menu-nav')]);if(/首页|工作台|收银|欠费|月度入账|退款|日结|标准|房屋档案|收缴分析/.test(name))out.evidence[name]=line.slice(0,750);
 if(name.includes('房号')||name.includes('房屋信息查询')){const n=btn('下一页');if(n&&!n.disabled){const old=document.querySelector('tbody')?.innerText;n.click();await wait(120);out.pagination=!!old&&old!==document.querySelector('tbody')?.innerText}}
 }
 const req=async(p,method='GET',b)=>{const r=await fetch('/api/'+p,{method,body:b?JSON.stringify(b):undefined});return [r.status,await r.json()]};const check=(ok,label)=>{if(!ok)throw Error(label);out.checks.push(label)};out.checks=[];
 try{
 check(out.pages.length===30&&out.pages.every(x=>x[1]>35&&x[2])&&out.errors.length===0,'全部菜单打开且无运行异常');
 const before=(await req('dashboard?projectId=P-DEMO'))[1],a=(await req('reports/arrears?projectId=P-DEMO'))[1];
 check(a.total===before.arrearsBills&&a.totalArrears===before.arrears,'同小区首页与欠费清单一致');
 await navigate('欠费清单');let select=[...document.querySelectorAll('main select')].find(s=>[...s.options].some(o=>o.text==='水费'));select.value='WATER';select.dispatchEvent(new Event('change',{bubbles:true}));btn('查询').click();await wait(150);check(document.querySelector('tbody').innerText.includes('水费')&&!document.querySelector('tbody').innerText.includes('物业费'),'欠费清单按收费项目筛选');
 await navigate('财务月度入账表');btn('流水明细').click();await wait(150);check(document.querySelector('main').innerText.includes('资金单号')&&document.querySelector('main').innerText.includes('RCPT-DEMO'),'月报下钻到收款凭据');
 await navigate('综合缴费管理');document.querySelector('.cashier-room-item').click();await wait(150);const choices=[...document.querySelectorAll('.cashier-bill-item')];check(choices.length===2,'101房两张待缴账单');choices[0].click();await wait(50);choices[1].click();await wait(50);btn('确认收款').click();await wait(150);btn('现金').click();await wait(50);const amount=document.querySelector('.pay-body input');function enter(el,v){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}enter(amount,400);btn('确认现金收款').click();await wait(150);check(document.body.innerText.includes('实收不足')&&(await req('dashboard?projectId=P-DEMO'))[1].arrears===before.arrears,'不足额拒绝且余额不变');enter(amount,500);btn('确认现金收款').click();await wait(150);check(document.body.innerText.includes('41.80')&&document.querySelector('.cashier-due-note')?.innerText.includes('0.00'),'收500找41.80且两账单清零');await navigate('欠费清单');const after=(await req('reports/arrears?projectId=P-DEMO'))[1];check(Math.round((before.arrears-after.totalArrears)*100)===45820&&after.total===a.total-2,'收款后欠费少两张，共减少458.20元');
 const po=(await req('orders?projectId=P-DEMO&limit=1'))[1][0];await navigate('退款与账单纠错');enter(document.querySelector('[placeholder="输入完整订单号"]'),po.order_no);btn('查询原订单').click();await wait(100);check(document.querySelector('.refund-selection')?.innerText.includes('458.20'),'可反查新合并订单和可退物业费');const x=await req('refunds','POST',{orderId:po.id,billId:po.items[0].bill_id,amount:5,reason:'离线测试',reasonType:'MISTAKE'});check(x[0]===403,'原型暂不支持提交退款，未假报成功');check((await req('readings/preview?projectId=P-DEMO'))[0]===403,'新账期计费未开放');
 }catch(e){out.error=String(e);out.lastPage=document.querySelector('main')?.innerText.slice(-1100)}
 
delete out.current;
 return out;
}
/* runner follows */
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../public/prototypes/property-collection'));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'property-qa-profile-'));
const original=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const moduleText='('+smoke.toString()+')().then(result=>document.documentElement.setAttribute("data-property-qa",encodeURIComponent(JSON.stringify(result))))';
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
   const result=stdout?.match(/data-property-qa="([^"]+)"/);
   if(!result){console.error('No UI result: '+String(error)+' '+stderr.slice(-1500)+' OUTPUT '+stdout?.slice(0,1400)+' END '+stdout?.slice(-1000));process.exitCode=1;return}
   const report=JSON.parse(decodeURIComponent(result[1]));console.log(JSON.stringify(report,null,2));
   if(report.error)process.exitCode=1;
 });
});



