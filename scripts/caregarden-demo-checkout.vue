<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { apiRequest, errorMessage, jsonMutation } from './api/client'
type Merchant = {merchantNo:string;merchantName:string;reviewStatus:string;status:string}
type Order = {orderNo:string;merchantOrderNo:string;amountFen:number;status:string;merchantNo:string;paymentMethod:string}
const emit=defineEmits<{ detail:[string] }>()
const merchants=ref<Merchant[]>([]),merchantNo=ref(''),merchantOrderNo=ref(makeNo()),subject=ref('长者服务费'),amount=ref('120.00'),paymentMethod=ref('WECHAT')
const order=ref<Order|null>(null),busy=ref(false),error=ref(''),message=ref('')
const statusText:Record<string,string>={WAITING_PAYMENT:'待支付',PROCESSING:'处理中',CLOSE_PENDING:'关闭处理中',SUCCESS:'支付成功',FAILED:'支付失败',CLOSED:'已关闭',EXPIRED:'已过期'}
const available=computed(()=>merchants.value.filter(m=>(!m.reviewStatus||m.reviewStatus==='APPROVED')&&(!m.status||m.status==='NORMAL')))
function makeNo(){return 'ORDER-SIM-'+Date.now().toString(36).toUpperCase()}
function reset(){order.value=null;merchantOrderNo.value=makeNo();error.value='';message.value=''}
async function perform(task:()=>Promise<void>){if(busy.value)return;busy.value=true;error.value='';message.value='';try{await task()}catch(cause){error.value=errorMessage(cause)}finally{busy.value=false}}
onMounted(()=>perform(async()=>{merchants.value=await apiRequest<Merchant[]>('/api/merchant/names');merchantNo.value=available.value[0]?.merchantNo||''}))
async function create(){
  await perform(async()=>{
    if(!/^\d{1,9}(\.\d{1,2})?$/.test(amount.value.trim()))throw new Error('请输入精确到分的正金额')
    const amountFen=Math.round(Number(amount.value)*100)
    if(!Number.isSafeInteger(amountFen)||amountFen<=0)throw new Error('支付金额必须大于零')
    order.value=await jsonMutation<Order>('POST','/api/demo/payments',{merchantNo:merchantNo.value,merchantOrderNo:merchantOrderNo.value.trim(),amountFen,subject:subject.value.trim(),paymentMethod:paymentMethod.value})
    message.value='已创建模拟订单。请选择模拟支付结果。'
  })
}
async function pay(outcome:'SUCCESS'|'PROCESSING'|'FAILED'){
  if(!order.value)return
  const no=order.value.orderNo
  await perform(async()=>{
    order.value=await jsonMutation<Order>('POST','/api/demo/payments/'+encodeURIComponent(no)+'/pay',{outcome})
    message.value=outcome==='SUCCESS'?'模拟支付成功。可查看交易及关联商户通知。':outcome==='PROCESSING'?'模拟支付处理中，可进入交易补单核对。':'本次支付尝试失败，订单仍待支付，可重新尝试。'
  })
}
const payable=computed(()=>order.value&&!['SUCCESS','CLOSED','EXPIRED','CLOSE_PENDING'].includes(order.value.status))
</script>
<template>
<section class="demo-checkout">
  <h2>模拟收银</h2>
  <p class="demo-caption">仅操作虚构订单和金额，所有结果在本页内模拟，不连接支付服务或发起扣款。重置演示后清除本次操作。</p>
  <form class="demo-fields" @submit.prevent="create">
    <label>商户
      <select v-model="merchantNo" :disabled="busy||!!order" required><option disabled value="">请选择商户</option><option v-for="m in available" :key="m.merchantNo" :value="m.merchantNo">{{m.merchantName}}（{{m.merchantNo}}）</option></select>
    </label>
    <label>商户订单号<input v-model="merchantOrderNo" :disabled="busy||!!order" required maxlength="64"></label>
    <label>商品或服务<input v-model="subject" :disabled="busy||!!order" required maxlength="100"></label>
    <label>支付金额（元）<input v-model="amount" inputmode="decimal" :disabled="busy||!!order" required></label>
    <label>支付方式<select v-model="paymentMethod" :disabled="busy||!!order"><option value="WECHAT">微信支付</option><option value="ALIPAY">支付宝</option><option value="CARD">银行卡</option></select></label>
    <div class="demo-actions"><button type="submit" :disabled="busy||!!order||!merchantNo">创建模拟订单</button><button v-if="order" type="button" class="secondary" :disabled="busy" @click="reset">新建另一单</button></div>
  </form>
  <div v-if="error" class="error" role="alert">{{error}}</div>
  <div v-if="order" class="demo-order">
    <h3>订单 {{order.orderNo}}</h3>
    <p>金额 {{(order.amountFen/100).toFixed(2)}} 元 · {{statusText[order.status]||order.status}}</p>
    <p v-if="payable" class="demo-caption">选择一个虚构的通道返回结果：</p>
    <div class="demo-actions">
      <template v-if="payable"><button type="button" :disabled="busy||order.status==='PROCESSING'" @click="pay('SUCCESS')">模拟支付成功</button><button type="button" class="secondary" :disabled="busy||order.status==='PROCESSING'" @click="pay('PROCESSING')">模拟处理中</button><button type="button" class="secondary" :disabled="busy||order.status==='PROCESSING'" @click="pay('FAILED')">模拟支付失败</button></template>
      <button type="button" class="secondary" @click="emit('detail',order.orderNo)">查看交易详情</button>
    </div>
  </div>
  <p v-if="message" role="status">{{message}}</p>
</section>
</template>
<style scoped>
.demo-caption{color:#506579;margin:.5rem 0 1.25rem;line-height:1.55}.demo-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem 1.25rem;max-width:900px;margin-bottom:1.25rem}.demo-fields label{display:grid;gap:.5rem;align-content:start}.demo-actions{display:flex;gap:.65rem;flex-wrap:wrap;align-items:end}.demo-order{border:1px solid #d2e0e9;padding:1rem 1.25rem;border-radius:8px;margin-top:1.25rem}.demo-order h3{overflow-wrap:anywhere;margin-top:0}.demo-order p{margin:.7rem 0}@media(max-width:640px){.demo-fields{grid-template-columns:1fr}}
</style>