import { cp, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

function replaceRequired(text, pattern, replacement) {
  if (!text.includes(pattern)) throw new Error('Portfolio UI injection target missing: ' + pattern);
  return text.replace(pattern, replacement);
}

export async function installOfflineOverlay(work) {
  for (const name of ['caregarden-scenario-seeds.ts','caregarden-reconciliation.ts','caregarden-demo-checkout.vue']) {
    await cp('scripts/' + name, path.join(work, 'src', name === 'caregarden-demo-checkout.vue' ? 'DemoCheckout.vue' : name));
  }
  const workspace = path.join(work, 'src/modules/identity/AccountWorkspace.vue');
  let ws = await readFile(workspace, 'utf8');
  ws = replaceRequired(ws, "import WorkspaceIcon", "import DemoCheckout from '../../DemoCheckout.vue'\nimport WorkspaceIcon");
  ws = replaceRequired(ws, "type View = 'home'", "type View = 'checkout' | 'home'");
  ws = replaceRequired(ws, "const views = computed(() => [", "const views = computed(() => [\n  { id: 'checkout' as View, label: '模拟收银', allowed: true },");
  ws = replaceRequired(ws, "views.value[0]?.id", "views.value.find(v=>v.id==='home')?.id");
  ws = replaceRequired(ws, "ids: ['transactions'", "ids: ['checkout','transactions'");
  ws = replaceRequired(ws, "['home','business','channels'", "['checkout','home','business','channels'");
  ws = replaceRequired(ws, '<WorkspaceIcon :name="view.id"', '<WorkspaceIcon :name="view.id===\'checkout\'?\'card\':view.id"');
  ws = replaceRequired(ws, '<WorkspaceRecords v-if="active===\'home\'', '<DemoCheckout v-if="active===\'checkout\'" :key="navKey" @detail="id=>go(\'business\',id)" />\n    <WorkspaceRecords v-if="active===\'home\'');
  await writeFile(workspace, ws);

  const records = path.join(work, 'src/modules/operations/WorkspaceRecords.vue');
  let rec = await readFile(records, 'utf8');
  rec = replaceRequired(rec, '成功支付金额</dt>', '成功支付金额（支付日）</dt>');
  rec = replaceRequired(rec, '笔成功，<strong>{{ overview.orders.orderCount }}</strong> 笔下单', '笔支付成功（支付日），<strong>{{ overview.orders.orderCount }}</strong> 笔下单');
  rec = replaceRequired(rec, ':value="overview.orders.successfulOrders"', ':value="overview.orders.createdSuccessfulOrders"');
  rec = replaceRequired(rec, 'aria-label="成功订单占下单总数"', 'aria-label="本期下单中已成功的订单比例"');
  rec = replaceRequired(rec, '订单成功率</dt>', '本期下单成功率</dt>');
  rec = replaceRequired(rec, '100*overview.orders.successfulOrders/overview.orders.orderCount', '100*overview.orders.createdSuccessfulOrders/overview.orders.orderCount');
  rec = replaceRequired(rec, '成功退款金额</dt>', '成功退款金额（完成日）</dt>');
  rec = replaceRequired(rec, '成功退款</dt>', '成功退款（完成日）</dt>');
  rec = replaceRequired(rec, '按订单创建日和退款申请日统计，使用当前状态，不代替日终对账。', '下单按创建日期；成功支付按支付日期；退款申请按申请日期；成功退款按完成日期。本期下单成功率按该期订单当前状态计算。均使用北京时间，不代替日终对账。');
  await writeFile(records,rec);

  const reconciliation = path.join(work, 'src/modules/reconciliation/ReconciliationWorkspace.vue');
  let re = await readFile(reconciliation, 'utf8');
  re = replaceRequired(re, 'const date = ref(today)', "const date = ref(today)\nconst channel = ref('ALL')\nconst channelNames:Record<string,string>={ALL:'全部方式',CARD:'银行卡',ALIPAY:'支付宝',WECHAT:'微信支付'}\nconst statementQuery=()=>new URLSearchParams({date:date.value,channel:channel.value}).toString()");
  re = replaceRequired(re,'interface Batch { id:', 'interface Batch { channel?: string; id:');
  re = replaceRequired(re,'async function upload() {',`async function generateStatement() {
    await perform(async () => {
      if(!date.value)return
      const data=await jsonMutation<{batch:Batch;duplicate:boolean}>('POST',base+'/batches?'+statementQuery(),{})
      batchPage.value=1;await listBatches();await selectBatch(data.batch)
      message.value=data.duplicate?'已打开相同账单批次。':'已生成模拟通道账单，可以开始对账。'
    })
  }
async function upload() {`);
  re = re.replaceAll("base + '/batches?date=' + encodeURIComponent(date.value)", "base + '/batches?' + statementQuery()");
  re = re.replaceAll("base + '/channel-statement?date=' + encodeURIComponent(date.value)", "base + '/channel-statement?' + statementQuery()");
  re = replaceRequired(re,'<p v-if="date === today">',`<div style="display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin:12px 0">
      <label v-if="ops">支付方式<select v-model="channel" :disabled="busy"><option v-for="(label,value) in channelNames" :key="value" :value="value">{{label}}</option></select></label>
      <button v-if="ops" type="button" :disabled="busy || !date" @click="generateStatement">生成模拟账单</button>
    </div>
    <p v-if="date === today">`);
  re = replaceRequired(re,'{{ b.statement_day }} · {{ b.row_count }}', "{{ b.statement_day }} · {{ channelNames[b.channel || 'ALL'] || b.channel }} · {{ b.row_count }}");
  await writeFile(reconciliation, re);
}