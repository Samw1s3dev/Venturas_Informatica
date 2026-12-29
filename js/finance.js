/* Financeiro, recebimentos e recibos */
const METHODS=['Pix','Dinheiro','Cartão de débito','Cartão de crédito','Transferência','Boleto','Outro'];
function paidFor(key,id){return cents(db.payments.filter(p=>p[key]===id&&!p.voided).reduce((s,p)=>s+p.value,0))}
/* contas a receber: saldo das OS não canceladas + cobranças avulsas */
function receivables(){return [
 ...db.orders.filter(o=>o.status!=='Cancelada').map(o=>({key:'orderId',id:o.id,customerId:o.customerId,description:'Ordem de serviço '+o.number,total:o.total,due:o.due||'',action:'payOrder'})),
 ...db.charges.filter(c=>!c.canceled).map(c=>({key:'chargeId',id:c.id,customerId:c.customerId,description:c.description,total:c.value,due:c.due,action:'payCharge'}))
].map(r=>({...r,paid:paidFor(r.key,r.id)})).map(r=>({...r,balance:cents(r.total-r.paid)})).filter(r=>r.balance>0)}
const sum=(list,f='value')=>cents(list.reduce((s,x)=>s+x[f],0));
let finMonth=today().slice(0,7);
pages.finance={title:'Financeiro',render(el){const inMonth=x=>x.date.startsWith(finMonth),pays=db.payments.filter(p=>!p.voided&&inMonth(p)),exps=db.expenses.filter(inMonth),open=receivables(),late=open.filter(r=>r.due&&r.due<today());
 const moves=[...db.payments.filter(inMonth).map(p=>({date:p.date,cells:[date(p.date),`${esc(p.description)}<br><span class="muted">${esc(customerName(p.customerId))}</span>`,esc(p.method),p.voided?badge('Estornado','bad'):badge('Entrada','ok'),money(p.value),btn(esc(p.number),'viewReceipt',p.id)]})),
  ...exps.map(x=>({date:x.date,cells:[date(x.date),`${esc(x.description)}<br><span class="muted">${esc(x.category)}</span>`,esc(x.method),badge('Despesa','warn'),'− '+money(x.value),btn('Excluir','delExpense',x.id)]}))].sort((a,b)=>b.date.localeCompare(a.date));
 el.innerHTML=`<div class="toolbar"><input type="month" class="search" id="month" value="${finMonth}">${btn('＋ Recebimento avulso','quickPayment','','primary')}${btn('＋ Conta a receber','newCharge','','secondary')}${btn('＋ Despesa','newExpense','','secondary')}</div>
 <div class="cards">${[['Recebido no mês',money(sum(pays))],['Despesas no mês',money(sum(exps))],['Saldo do mês',money(cents(sum(pays)-sum(exps)))],['A receber (total)',money(sum(open,'balance')),late.length?`Vencido: ${money(sum(late,'balance'))}`:'Nada vencido']].map(([l,v,h])=>`<div class="stat"><label>${l}</label><strong>${v}</strong><div class="hint">${h||''}</div></div>`).join('')}</div>
 <h2 class="section-title">Contas a receber</h2>${table(['Referência','Cliente','Vencimento','Total','Recebido','Saldo',''],open.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')).map(r=>row([esc(r.description),esc(customerName(r.customerId)),r.due?date(r.due):'—',money(r.total),money(r.paid),`<b>${money(r.balance)}</b>`,`<div class="actions">${btn('Receber',r.action,r.id)}${r.key==='chargeId'&&!r.paid?btn('Cancelar','cancelCharge',r.id):''}</div>`],r.due&&r.due<today()?'row-alert':'')),'Nada a receber.')}
 <h2 class="section-title section">Movimentações do mês</h2>${table(['Data','Descrição','Forma','Tipo','Valor',''],moves.map(m=>row(m.cells)),'Sem movimentações neste mês.')}`;
 $('#month').onchange=e=>{if(e.target.value){finMonth=e.target.value;render()}}}};

function addPayment({customerId,orderId='',chargeId='',description,value,method,date:d,balanceAfter=0}){const p={id:uid(),number:nextNumber('REC'),customerId,orderId,chargeId,description,value,method,date:d,balanceAfter,voided:false};db.payments.push(p);const o=byId('orders',orderId);if(o)log(o,`Recebimento de ${money(value)} (${method}) - recibo ${p.number}.`);return p}
function payForm(key,id){const r=receivables().find(x=>x.key===key&&x.id===id);if(!r)return toast('Não há saldo em aberto.');
 modal('Receber pagamento',`<form id="f" class="form-grid"><div class="field full"><div class="note">${esc(r.description)} · ${esc(customerName(r.customerId))}<br>Saldo em aberto: <b>${money(r.balance)}</b>${db.company.pix?'<br>Chave Pix: '+esc(db.company.pix):''}</div></div>${field('Valor recebido (R$)','value',r.balance,'number',{min:.01,required:true})}${select('Forma de pagamento','method',METHODS,'Pix')}${field('Data','date',today(),'date',{required:true})}${field('Referente a','description',r.description,'text',{required:true})}${formButtons('Receber e emitir recibo')}</form>`);
 onSubmit('#f',v=>{const value=cents(v.value),open=cents(r.total-paidFor(key,id));if(value<=0||value>open)return toast(`Informe um valor entre R$ 0,01 e ${money(open)}.`);
  const p=addPayment({customerId:r.customerId,[key]:id,description:v.description,value,method:v.method,date:v.date,balanceAfter:cents(open-value)});save();render();actions.viewReceipt(p.id);toast('Recebimento registrado.')})}
actions.payOrder=id=>payForm('orderId',id);
actions.payCharge=id=>payForm('chargeId',id);
function chargeFields(){return select('Cliente','customerId',customerOptions(),'',{blank:'Selecione...',required:true})+field('Descrição','description','','text',{required:true})+field('Valor (R$)','value','','number',{min:.01,required:true})}
actions.newCharge=()=>{if(needCustomer())return;modal('Nova conta a receber',`<form id="f" class="form-grid">${chargeFields()}${field('Vencimento','due',addDays(30),'date',{required:true})}${formButtons('Salvar')}</form>`);
 onSubmit('#f',v=>{db.charges.push({id:uid(),...v,value:cents(v.value)});save();closeModal();render();toast('Conta registrada.')})};
actions.cancelCharge=id=>{if(!confirm('Cancelar esta conta a receber?'))return;byId('charges',id).canceled=true;save();render()};
actions.quickPayment=()=>{if(needCustomer())return;modal('Recebimento avulso',`<form id="f" class="form-grid">${chargeFields()}${select('Forma de pagamento','method',METHODS,'Pix')}${field('Data','date',today(),'date',{required:true})}<div class="field full muted">Para receber uma ordem de serviço, use "Receber" na própria OS ou na lista de contas.</div>${formButtons('Receber e emitir recibo')}</form>`);
 onSubmit('#f',v=>{const value=cents(v.value);if(value<=0)return toast('Informe o valor.');const c={id:uid(),customerId:v.customerId,description:v.description,value,due:v.date};db.charges.push(c);const p=addPayment({...v,value,chargeId:c.id});save();render();actions.viewReceipt(p.id);toast('Recebimento registrado.')})};
actions.newExpense=()=>{modal('Nova despesa',`<form id="f" class="form-grid">${field('Descrição','description','','text',{required:true})}${select('Categoria','category',['Peças','Aluguel','Energia / internet','Salários','Impostos','Ferramentas','Outros'],'Outros')}${field('Valor (R$)','value','','number',{min:.01,required:true})}${select('Forma de pagamento','method',METHODS,'Pix')}${field('Data','date',today(),'date',{required:true})}${formButtons('Salvar despesa')}</form>`);
 onSubmit('#f',v=>{const value=cents(v.value);if(value<=0)return toast('Informe o valor.');db.expenses.push({id:uid(),...v,value});save();closeModal();finMonth=v.date.slice(0,7);render();toast('Despesa registrada.')})};
actions.delExpense=id=>remove('expenses',id,false);

pages.receipts={title:'Recibos',render(el){searchable(el,'Buscar número, cliente, descrição...',btn('＋ Emitir recibo avulso','quickPayment','','primary'),s=>table(['Recibo','Data','Cliente','Referente a','Valor','Situação',''],
 db.payments.filter(p=>[p.number,customerName(p.customerId),p.description].join(' ').toLowerCase().includes(s)).slice().reverse().map(p=>row([esc(p.number),date(p.date),esc(customerName(p.customerId)),esc(p.description),money(p.value),p.voided?badge('Cancelado','bad'):badge('Válido','ok'),btn('Abrir','viewReceipt',p.id)])),'Nenhum recibo emitido. Os recibos são gerados ao registrar um recebimento.'))}};
actions.viewReceipt=id=>{const p=byId('payments',id);if(!p)return;modal('Recibo '+p.number,`<div class="toolbar">${btn('▤ PDF / Imprimir','printReceipt',id,'primary')}${p.voided?'':btn('✍ Assinar recibo','signReceipt',id,'secondary')+btn('WhatsApp','shareReceipt',id,'secondary')+btn('Estornar','voidReceipt',id,'danger')}</div><div class="doc-preview">${receiptDoc(p)}</div>`)};
actions.printReceipt=id=>{const p=byId('payments',id);printDoc(receiptDoc(p),p.number)};
actions.signReceipt=id=>{const p=byId('payments',id);askSignature('Assinatura do recebedor · '+p.number,db.company.name,`Confirmo o recebimento de ${money(p.value)}.`,s=>{p.signature=s;save();actions.viewReceipt(id)})};
actions.shareReceipt=id=>{const p=byId('payments',id),c=byId('customers',p.customerId)||{};whatsapp(c.phone,`Olá, ${c.name||''}! Confirmamos o recebimento de ${money(p.value)} em ${date(p.date)}, referente a ${p.description}. Recibo ${p.number} - ${db.company.name}.`)};
actions.voidReceipt=id=>{const p=byId('payments',id),reason=prompt('Motivo do estorno (o recibo ficará marcado como cancelado):');if(!reason?.trim())return;p.voided=true;p.voidReason=reason.trim();
 /* recebimento avulso estornado não deve virar dívida */
 const c=byId('charges',p.chargeId);if(c&&!c.canceled&&c.due===p.date&&c.value===p.value&&confirm('Cancelar também a cobrança deste recebimento? (OK = não há mais nada a receber)'))c.canceled=true;
 const o=byId('orders',p.orderId);if(o)log(o,`Recibo ${p.number} estornado: ${p.voidReason}`);save();render();actions.viewReceipt(id);toast('Recebimento estornado.')};
