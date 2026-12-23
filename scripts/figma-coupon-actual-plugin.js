// Desktop Figma command. Imports only DOM snapshots explicitly pasted in its UI.
// It does not fetch localhost, log in, or connect to a production system.
async function importActualCouponScreens(screens) {
  if (!Array.isArray(screens) || !screens.length || screens.length > 60) throw Error('请粘贴 1–60 个实际页面的采集数据');
  for (const s of screens) {
    if (!s.key || !s.title || !Array.isArray(s.items) || !s.width || !s.height || s.height > 12000 || !s.url.startsWith('http://127.0.0.1:18773/')) throw Error('采集数据不完整或不是本次指定的本地系统');
  }
  const page = await figma.getNodeByIdAsync('6:2');
  if (!page || page.type !== 'PAGE' || !page.name.includes('电子券')) throw Error('未找到本文件中已确认的电子券同步页，未修改文件');
  const first = await figma.getNodeByIdAsync('6:3');
  if (!first || first.type !== 'FRAME' || first.parent?.id !== page.id) throw Error('原入口画板不匹配，未修改文件');
  const fonts = await fontsFor(false);
  const oldNames = {dashboard:'运营概览',activities:'营销活动',create:'创建营销活动 · 多发行方与券别',reviews:'活动复核 · 独立审核',issue:'申请批量发券',tasks:'发券任务与审核结果',coupons:'券查询',groups:'商户组管理',transactions:'核销流水',refunds:'退券申请与复核',settlement:'商户月度结算'};
  const archiveName = '电子券 · 旧示意稿备份（非实际界面）';
  const original = [...page.children].filter(n => n.type === 'FRAME');
  if (!figma.root.children.some(p => p.name === archiveName)) {
    const archive = figma.createPage(); archive.name = archiveName;
    for (const frame of original) archive.appendChild(frame.clone());
  }
  await figma.setCurrentPageAsync(page);
  page.name = '电子券 · 实际系统界面（本地版）';
  const frames = new Map(), errors = [], created = [], mutated = [page.id];
  let top = 0, rowHeight = 0;
  for (let i = 0; i < screens.length; i++) {
    const s = screens[i];
    let f = s.key === 'dashboard' ? first : original.find(n => n.name === oldNames[s.key] || n.name === s.title);
    if (!f) { f = figma.createFrame(); page.appendChild(f); created.push(f.id); }
    else mutated.push(f.id);
    for (const child of [...f.children]) child.remove();
    const footerHeight = Math.ceil(screens.length / Math.floor((s.width-36)/168))*27+48;
    f.name = s.title; f.fills = paints([243,246,250,1]); f.clipsContent = true;
    if (i % 3 === 0 && i) { top += rowHeight + 100; rowHeight = 0; }
    pos(f, [(i % 3) * (s.width + 90), top, s.width, s.height + footerHeight]);
    rowHeight = Math.max(rowHeight, f.height);
    const content = frame(f, '实际页面 · DOM采集', [0,0,s.width,s.height], [243,246,250,1]);
    for (const item of s.items) {
      try {
        if (item.type === 'rect') rect(content, '实际界面表面', item.box, item.bg, item.border, item.bw || 0, item.r || 0);
        else if (item.type === 'text') {const n=normalText(content,item,fonts);n.textAlignHorizontal=item.align==='center'?'CENTER':['right','end'].includes(item.align)?'RIGHT':'LEFT';}
        else if (item.type === 'svg') { const n=figma.createNodeFromSvg(item.svg); content.appendChild(n); n.name='原界面图标';pos(n,item.box); }
      } catch (e) { errors.push({screen:s.key,type:item.type,message:String(e?.message||e)}); }
    }
    const footer=frame(f,'原型导航 · 非业务界面',[0,s.height,s.width,footerHeight],[245,248,252,1]);
    label(footer, '实际系统界面采集 · '+(s.role||'运营人员')+' · Figma 不执行后台业务',18,8,s.width-36,12,fonts,true,palette.muted);
    screens.forEach((dest,j)=>{const cols=Math.floor((s.width-36)/168),x=18+(j%cols)*168,y=34+Math.floor(j/cols)*27;
      if (y+25>footerHeight) return;
      const b=frame(footer,'转到 · '+dest.key,[x,y,160,24],[255,255,255,1]);label(b,dest.title.slice(0,12),6,4,150,10,fonts);});
    frames.set(s.key,{frame:f,content,footer,screen:s});
  }
  if (errors.some(e => e.type !== 'svg')) throw Error('存在核心图层错误，请保留备份并检查：'+JSON.stringify(errors.slice(0,5)));
  let links=0;
  const path=u=>{try{return new URL(u).pathname}catch{return u.split('?')[0]}};
  // The plugin sandbox has no URL global on some versions; resolve paths explicitly.
  const route=u=>u.replace(/^https?:\/\/[^/]+/,'').split(/[?#]/)[0]||'/';
  for (const entry of frames.values()) {
    for (const link of entry.screen.links || []) {
      const dest=screens.find(s=>s.role===entry.screen.role && route(s.url)===route(link.href)) || screens.find(s=>route(s.url)===route(link.href));
      const target=dest?frames.get(dest.key):null;
      if (!target || target.frame.id===entry.frame.id) continue;
      const n=rect(entry.content,'导航 · '+link.name,link.box,[0,0,0,0.001]);
      await n.setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',destinationId:target.frame.id,navigation:'NAVIGATE',transition:null,preserveScrollPosition:false}]}]);links++;
    }
    for (const n of entry.footer.children.filter(n=>n.type==='FRAME'&&n.name.startsWith('转到 · '))) {
      const target=frames.get(n.name.slice(5));if(!target||target.frame.id===entry.frame.id)continue;
      await n.setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',destinationId:target.frame.id,navigation:'NAVIGATE',transition:null,preserveScrollPosition:false}]}]);links++;
    }
  }
  page.selection=[first];figma.viewport.scrollAndZoomIntoView([first]);
  return {pageId:page.id,startId:first.id,frames:frames.size,links,optionalSvgErrors:errors.length,createdNodeIds:created,mutatedNodeIds:mutated};
}
function showActualCouponImport() {
  figma.showUI(`<!doctype html><meta charset="utf-8"><style>body{font:14px system-ui;padding:18px;color:#17243b}textarea{width:100%;height:220px;box-sizing:border-box}button{background:#225ee5;color:white;border:0;border-radius:6px;padding:10px 18px;margin-top:12px}pre{white-space:pre-wrap}</style><h2>导入实际电子券界面</h2><p>指定来源：127.0.0.1:18773。保留页面真实位置和字段，不手工重新排版。</p><label for="snapshots">实际页面采集 JSON</label><textarea id="snapshots" spellcheck="false"></textarea><p id="status">等待采集数据</p><button id="go" disabled>导入并修正当前电子券页</button><pre id="result"></pre><script>const input=document.getElementById('snapshots'),status=document.getElementById('status'),go=document.getElementById('go');input.addEventListener('input',()=>{try{const s=JSON.parse(input.value);if(!Array.isArray(s)||!s.length)throw Error('没有页面');status.textContent='已识别 '+s.length+' 个页面，首屏：'+s[0].title+'；来源 '+s[0].url;go.disabled=false}catch(e){status.textContent='采集数据待补全';go.disabled=true}});go.onclick=()=>{go.disabled=true;status.textContent='正在导入实际界面…';parent.postMessage({pluginMessage:{type:'import-actual-coupon',screens:JSON.parse(input.value)}},'*')};onmessage=e=>{if(e.data.pluginMessage){document.getElementById('result').textContent=JSON.stringify(e.data.pluginMessage,null,2);status.textContent=e.data.pluginMessage.error?'导入未完成，请检查错误':'导入完成';go.disabled=false}};</script>`,{width:720,height:650});
  figma.ui.onmessage=async msg=>{if(msg.type!=='import-actual-coupon')return;try{figma.ui.postMessage(await importActualCouponScreens(msg.screens))}catch(e){figma.ui.postMessage({error:String(e?.stack||e?.message||e)})}};
}
