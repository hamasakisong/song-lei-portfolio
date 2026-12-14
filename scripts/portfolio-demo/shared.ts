export type Handler=(url:URL,method:string,body:any)=>unknown;
export function reject(message='此操作未纳入离线演示，不会连接真实系统。',status=403):never{throw {status,message,detail:message,code:'DEMO_UNSUPPORTED'};}
export const now=()=>new Date().toISOString();
export const day=()=>now().slice(0,10);
export function paginate(items:any[],q:URLSearchParams){const size=Math.max(1,Math.min(100,Number(q.get('pageSize')||q.get('page_size')||10))),page=Math.max(1,Number(q.get('page')||1));return {items:items.slice((page-1)*size,page*size),page,pageSize:size,page_size:size,total:items.length,totalPages:Math.ceil(items.length/size),total_pages:Math.ceil(items.length/size)};}
export function install(handler:Handler,system?:string){
 window.fetch=async(input:RequestInfo|URL,init:RequestInit={})=>{
  const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.origin);
  try{if(!url.pathname.startsWith('/api/'))reject();let body:any={};if(typeof init.body==='string'){try{body=JSON.parse(init.body)}catch{body=Object.fromEntries(new URLSearchParams(init.body))}}else if(init.body instanceof FormData)body=Object.fromEntries(init.body);
   const data=await handler(url,init.method||'GET',body);return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
  }catch(error:any){return new Response(JSON.stringify({message:error.message||'演示操作失败',detail:error.detail||error.message||'演示操作失败',error:error.message||'演示操作失败',code:error.code||'DEMO_UNSUPPORTED'}),{status:error.status||400,headers:{'Content-Type':'application/json'}});}
 };
 const banner=document.createElement('div');banner.setAttribute('aria-label','离线演示说明');banner.style.cssText='position:fixed;bottom:10px;right:16px;z-index:9999;background:#eef8fb;color:#17485b;padding:8px 12px;border:1px solid #bed8e2;border-radius:10px;font:12px/1.5 sans-serif;box-shadow:0 2px 10px #19392f14';
 banner.append('离线演示 · 虚构数据 · ');
 if(system==='saas'){const select=document.createElement('select');select.setAttribute('aria-label','切换演示岗位');for(const [value,label] of [['ADMIN','管理员'],['OPERATIONS','运营'],['REVIEWER','审核'],['FINANCE','财务']]){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}select.value=sessionStorage.getItem('portfolio-demo-role-saas')||'ADMIN';select.onchange=()=>{sessionStorage.setItem('portfolio-demo-role-saas',select.value);location.reload();};banner.append(select);}
 const reset=document.createElement('button');reset.textContent='重置';reset.type='button';reset.style.cssText='background:transparent;color:inherit;border:0;padding:2px;text-decoration:underline;cursor:pointer;font:inherit';reset.onclick=()=>location.reload();banner.append(reset);document.body.append(banner);
}
