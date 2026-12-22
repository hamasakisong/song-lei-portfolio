window.initCouponPlan = () => {
    const el = (parent, tag, text, css) => {
        const node = document.createElement(tag);
        if (css) node.className = css;
        node.textContent = text || '';
        parent.append(node);
        return node;
    };
    const unlimited = n => n || '不限';
    const date = value => value?.replace('T',' ').slice(0,16);
    const targets = [...(document.querySelector('#merchantOptions')?.content.querySelectorAll('option') || [])];
    const scopeLabel = code => targets.find(o=>o.value===code)?.textContent || code+'（已不可用）';
    const summary = document.querySelector('#planSummary');
    if (summary) {
        const plan = JSON.parse(summary.dataset.plan);
        el(summary,'h2',plan.category+' · 每个手机号累计限领 '+unlimited(plan.perMobile)+(plan.perMobile?' 张':''));
        for (const i of plan.issuers) {
            el(summary,'h3',i.name+'（'+i.code+'） · '+i.type+' · 额度 '+i.budget+' 元');
            el(summary,'p','发放期　'+(date(i.start)||'复核通过')+' 至 '+(date(i.end)||'活动结束'),'muted');
            const table = el(el(summary,'div','','table-wrap'),'table');
            const head = table.createTHead().insertRow();
            for (const title of ['券别 / 编号','面额（元）','总张数','每日限发','每人限领','生效','有效期','订单金额（元）','适用商户 / 组']) el(head,'th',title);
            const body = table.createTBody();
            for (const t of i.tiers) {
                const row = body.insertRow();
                for (const value of [t.name+' / '+t.code,t.amount,t.quantity,unlimited(t.daily),unlimited(t.perUser),
                        t.delay?t.delay+' 天后':'当日',t.days?t.days+' 天':'至活动结束',
                        Math.max(t.minimum,t.amount)+' 至 '+unlimited(t.maximum), t.scope?.length?t.scope.map(scopeLabel).join('、'):'全部有效消费商户']) el(row,'td',String(value));
            }
        }
    }

    for (const activity of document.querySelectorAll('select[name=activityCode]')) {
        const tier = activity.form.elements.tierCode;
        function refresh() {
            const data = activity.selectedOptions[0].dataset;
            tier.disabled = !data.plan;
            tier.required = !!data.plan;
            tier.replaceChildren();
            if (!data.plan) {
                tier.add(new Option(data.amount?'默认券别 · '+data.amount+' 元':'请先选择活动',''));
                return;
            }
            for (const i of JSON.parse(data.plan).issuers) {
                for (const t of i.tiers) tier.add(new Option(i.name+' / '+t.name+' · '+t.amount+' 元（'+t.code+'）',t.code));
            }
            if (tier.length>1) {
                tier.add(new Option('请选择券别',''),0);
                tier.selectedIndex = 0;
            }
        }
        activity.onchange = refresh;
        refresh();
    }

    const form = document.querySelector('.plan-form');
    if (!form) return;
    const root = form.querySelector('#issuers'), data = root.dataset;
    const fields = form.elements;
    const input = (parent,key,title,type,value) => {
        const label = el(parent,'label',title);
        const node = el(label,Array.isArray(type)?'select':'input');
        node.dataset.key = key;
        if (Array.isArray(type)) {
            type.forEach(item=>node.add(new Option(item,item)));
        } else if (type==='money'||type==='count') {
            node.type='number';
            node.step=type==='money'?'0.01':'1';
            node.min=['amount','budget'].includes(key)?'0.01':key==='quantity'?'1':'0';
        } else if (type==='datetime-local') {
            node.type=type;
            node.step='1';
        } else {
            node.maxLength=key==='code'?32:64;
            if (key==='code') node.pattern='[A-Za-z0-9_\\-]+';
        }
        node.required=type!=='datetime-local';
        if (value!=null) node.value=value;
    };
    const addButton = (parent,text,action) => {
        const b=el(parent,'button',text);
        b.type='button';
        b.onclick=action;
        return b;
    };
    function section(parent,type,title) {
        const block=el(parent,'section','',type);
        const head=el(block,'div','','row');
        el(head,'b',title);
        addButton(head,'移除',()=>{
            if (parent.children.length===1) return;
            block.remove();
            update();
        });
        return el(block,'div','', 'plan-fields');
    }
    function addTier(parent,t={}) {
        const f=section(parent,'tier','券别');
        input(f,'code','券别编号','text',t.code);
        input(f,'name','券别名称','text',t.name);
        input(f,'amount','面额（元）','money',t.amount);
        input(f,'quantity','发券总数（张）','count',t.quantity);
        input(f,'daily','每日限发（张）','count',t.daily??0);
        input(f,'perUser','每人限领（张）','count',t.perUser??0);
        input(f,'delay','领用后几天生效','count',t.delay??0);
        input(f,'days','有效天数','count',t.days??0);
        input(f,'minimum','订单下限 / 满减门槛（元）','money',t.minimum??0);
        input(f,'maximum','订单上限（元）','money',t.maximum??0);
        const box=el(f,'details','','full scope');
        const title=el(box,'summary');
        const list=el(box,'div');
        const values = new Set([...targets.map(o=>o.value),...(t.scope||[])]);
        for (const code of values) {
            const label=el(list,'label');
            const check=el(label,'input');
            check.type='checkbox';
            check.value=code;
            check.checked=t.scope?.includes(code)||false;
            label.append(scopeLabel(code));
        }
        function describe() {
            const count=list.querySelectorAll(':checked').length;
            title.textContent='适用范围 · '+(count?'已选 '+count+' 项':'全部有效消费商户')+'（M 商户 / G 商户组）';
        }
        list.onchange=describe;
        describe();
    }
    function addIssuer(i={}) {
        const f=section(root,'issuer','发行方');
        input(f,'code','发行方编号','text',i.code);
        input(f,'name','发行方名称','text',i.name);
        input(f,'type','发行方类型',['省分公司','商户','支付公司'],i.type);
        input(f,'budget','发行额度（元）','money',i.budget);
        input(f,'start','开始发放（选填）','datetime-local',i.start);
        input(f,'end','停止发放（选填）','datetime-local',i.end);
        const tiers=el(f.parentElement,'div','','tier-list');
        (i.tiers||[{}]).forEach(t=>addTier(tiers,t));
        addButton(f.parentElement,'＋ 添加券别',()=>{addTier(tiers);update();});
    }
    const read = block => Object.fromEntries([...block.querySelectorAll(':scope > .plan-fields [data-key]')]
        .map(n=>[n.dataset.key,n.type==='number'?Number(n.value):n.value.trim()||null]));
    function update() {
        const issuers=[...root.children].map(i=>({...read(i),tiers:[...i.querySelectorAll('.tier')].map(t=>({...read(t),scope:[...t.querySelectorAll('.scope :checked')].map(c=>c.value)}))}));
        const tiers=issuers.flatMap(i=>i.tiers);
        const cents=tiers.reduce((sum,t)=>sum+Math.round(t.amount*100)*t.quantity,0);
        form.querySelector('output').textContent=issuers.length+' 个发行方 · '+tiers.length+' 个券别 · '+tiers.reduce((n,t)=>n+t.quantity,0)+' 张 · 合计 '+(cents/100).toFixed(2)+' 元';
        fields.planJson.value=JSON.stringify({category:fields.category.value,perMobile:Number(fields.perMobile.value),issuers});
        const error=form.querySelector('#planError');
        error.textContent='';
        if (issuers.some(i=>i.tiers.reduce((n,t)=>n+Math.round(t.amount*100)*t.quantity,0)>Math.round(i.budget*100)))
            error.textContent='券别金额合计超过对应发行方额度';
        if (issuers.reduce((n,i)=>n+Math.round(i.budget*100),0)>Math.round(fields.budget.value*100))
            error.textContent='发行额度合计超过总预算';
    }
    if (fields.planJson.value) {
        const plan=JSON.parse(fields.planJson.value);
        fields.category.value=plan.category;
        fields.perMobile.value=plan.perMobile;
        plan.issuers.forEach(addIssuer);
    } else if (data.issuer) {
        addIssuer({code:'I01',name:data.issuer,budget:fields.budget.value,tiers:[{code:'T01',name:'默认券别',amount:data.amount,quantity:data.quantity,minimum:data.min||0}]});
    } else addIssuer();
    form.querySelector('#addIssuer').onclick=()=>{addIssuer();update();};
    form.addEventListener('input',update);
    form.addEventListener('submit',e=>{
        update();
        if (form.querySelector('#planError').textContent) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    },true);
    update();
};