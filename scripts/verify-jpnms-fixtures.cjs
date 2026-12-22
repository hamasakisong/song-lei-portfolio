// Independent auditing of the published offline fixture, not a copy of its calculation function.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm');
const f=process.argv[2]||path.resolve(__dirname,'../public/prototypes/jpnms-settlement/index.html');
const script=fs.readFileSync(f,'utf8').match(/<script>([\s\S]+?)<\/script>/)[1];
const d=JSON.parse(vm.runInNewContext(script.replace(/\binit\(\);\s*$/,'JSON.stringify(msFixture);'),Object.create(null)));
const uniq=(list,key)=>assert.equal(new Set(list.map(x=>x[key])).size,list.length,key);
for(const list of [d.merchants,d.txs,d.externals,d.results,d.stmts])uniq(list,'id');
const ids=new Set(d.merchants.map(x=>x.id)),used=new Set(), byId=new Map(d.stmts.map(x=>[x.id,x]));
const txIds=new Set(d.txs.map(t=>t.id)),extIds=new Set(d.externals.map(t=>t.id));
for(const r of d.results){assert.ok(ids.has(r.merchant));assert.equal(Boolean(r.sys),r.side!=='EXTERNAL_ONLY');assert.equal(Boolean(r.ext),r.side!=='SYSTEM_ONLY');if(r.sys)assert.ok(txIds.has(r.sys.id));if(r.ext)assert.ok(extIds.has(r.ext.id));
if(r.side==='MATCHED')for(const k of ['merchant','type','approval','date','card','amount'])assert.equal(r.sys[k],r.ext[k]);
if(r.decision==='NOTE_ONLY'||r.decision==='OPEN')assert.equal(r.stmt,'');else assert.ok(byId.has(r.stmt))}
let sumPay=0;const expected=[6730,9676,0,-500,11060,8730,7280,2054,4444];
d.stmts.forEach((s,i)=>{assert.equal(s.amount.net,expected[i],s.id);const source=s.entries.map(r=>{assert.equal(r.stmt,s.id);assert.ok(!used.has(r.id));used.add(r.id);return r.decision==='ACCEPT_EXTERNAL'?r.ext:r.sys});const signed=source.reduce((n,t)=>n+t.amount,0),sf=source.filter(t=>['SALE','REFUND'].includes(t.type)).reduce((n,t)=>n+t.amount,0);assert.equal(s.amount.base,Math.max(0,sf));assert.equal(s.amount.fee,Number((BigInt(Math.max(0,sf))*BigInt(s.bps)+5000n)/10000n));assert.equal(s.amount.net,signed-s.amount.fee+s.amount.carryIn);assert.equal(s.amount.payable,Math.max(0,expected[i]));assert.equal(s.amount.carryOut,Math.min(0,expected[i]));if(s.amount.carryIn){assert.equal(byId.get(s.previous).amount.carryOut,s.amount.carryIn);assert.equal(byId.get(s.previous).merchant,s.merchant)}assert.equal(Boolean(s.receipt),s.status==='PAID');if(s.status==='PAYMENT_PENDING')sumPay+=s.amount.payable;assert.ok(source.every(t=>t.merchant===s.merchant&&t.date<=s.day&&Number.isSafeInteger(t.amount)))});
assert.equal(sumPay,14010);assert.equal(used.size,d.results.filter(r=>r.stmt).length);assert.equal(d.results.filter(r=>r.decision==='OPEN').length,4);
const tally=(xs,k)=>Object.fromEntries([...new Set(xs.map(x=>x[k]))].map(v=>[v,xs.filter(x=>x[k]===v).length]));
console.log(JSON.stringify({verified:f,merchants:d.merchants.length,systemTransactions:d.txs.length,externalRows:d.externals.length,results:tally(d.results,'side'),decisions:tally(d.results,'decision'),statements:tally(d.stmts,'status'),statementsChecked:expected.length,pendingJPY:sumPay},null,2));