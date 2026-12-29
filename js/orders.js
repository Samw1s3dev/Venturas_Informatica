/* Ordens de serviço e acompanhamento técnico */
const OS_STATUS={'Aberta':'info','Em diagnóstico':'info','Aguardando aprovação':'warn','Aguardando peça':'warn','Em execução':'info','Pronta para retirada':'ok','Entregue':'ok','Cancelada':'bad'};
const isOpen=o=>!['Entregue','Cancelada'].includes(o.status);
const log=(o,text,by='')=>o.history.push({at:now(),text,by});
function orderTable(list){return table(['Nº','Cliente / equipamento','Abertura','Previsão','Total','Situação',''],list.slice().sort((a,b)=>b.number.localeCompare(a.number)).map(o=>row([esc(o.number),`${esc(customerName(o.customerId))}<br><span class="muted">${esc(equipmentName(o.equipmentId))}</span>`,date(o.opened),date(o.due),money(o.total),badge(o.status,OS_STATUS[o.status]),btn('Abrir','viewOrder',o.id)],isOpen(o)&&o.due&&o.due<today()?'row-alert':'')),'Nenhuma ordem de serviço.')}
let orderFilter='abertas';
pages.orders={title:'Ordens de serviço',render(el){searchable(el,'Buscar número, cliente, equipamento...',`<select id="os-filter" class="search" style="min-width:170px">${[['abertas','Em andamento'],['todas','Todas'],...Object.keys(OS_STATUS).map(s=>[s,s])].map(([v,t])=>`<option value="${v}" ${orderFilter===v?'selected':''}>${t}</option>`).join('')}</select>${btn('＋ Nova OS','newOrder','','primary')}`,s=>orderTable(db.orders.filter(o=>(orderFilter==='todas'||(orderFilter==='abertas'?isOpen(o):o.status===orderFilter))&&[o.number,customerName(o.customerId),equipmentName(o.equipmentId),o.technician].join(' ').toLowerCase().includes(s))));
 $('#os-filter').onchange=e=>{orderFilter=e.target.value;render()}}};
actions.newOrder=()=>{if(!needCustomer())orderForm({})};
actions.editOrder=id=>orderForm(byId('orders',id));

function orderForm(o){const editing=!!o.id;modal(editing?'Editar '+o.number:'Nova ordem de serviço',`<form id="f"><div class="form-grid">
${select('Cliente','customerId',customerOptions(),o.customerId,{blank:'Selecione...',required:true})}${select('Equipamento','equipmentId',equipmentOptions(o.customerId),o.equipmentId,{blank:'Não informado'})}
${field('Data de abertura','opened',o.opened||today(),'date',{required:true})}${field('Previsão de entrega','due',o.due||'','date')}${field('Técnico responsável','technician',o.technician)}${select('Prioridade','priority',['Normal','Alta','Urgente','Baixa'],o.priority)}
${area('Defeito relatado','problem',o.problem)}${area('Acessórios recebidos','accessories',o.accessories)}${area('Diagnóstico técnico','diagnosis',o.diagnosis)}${area('Serviço executado','solution',o.solution)}${area('Observações','notes',o.notes)}${area('Garantia','warranty',o.warranty??db.company.warranty)}</div>
${itemsEditor(o.items||[],o.discount||0)}<p class="note">Peças escolhidas na lista "Peças (estoque)" são baixadas do estoque ao salvar.</p><div class="form-grid">${formButtons('Salvar ordem de serviço')}</div></form>`);
 const f=onSubmit('#f',(d,form)=>{const items=readItems(form),t=totals(items,d.discount),paid=editing?paidFor('orderId',o.id):0;
  if(t.total<paid)return toast(`Total menor que o já recebido (${money(paid)}). Estorne o recibo antes.`);
  const number=editing?o.number:`OS-${String((db.counters.OS||0)+1).padStart(5,'0')}`;
  if(!(editing&&o.status==='Cancelada')&&!moveStock(editing?o.items:[],items,number))return;
  const data={...d,items,...t};for(const k of ['catalog','description','qty','price'])delete data[k];
  if(editing){Object.assign(o,data);log(o,'Dados da ordem atualizados.')}
  else{o={id:uid(),quoteId:o.quoteId||'',...data,number:nextNumber('OS'),status:'Aberta',history:[]};log(o,o.quoteId?`Ordem aberta a partir do orçamento ${byId('quotes',o.quoteId).number}.`:'Ordem de serviço aberta.');db.orders.push(o);if(o.quoteId)byId('quotes',o.quoteId).status='Aprovado'}
  save();render();actions.viewOrder(o.id);toast('Ordem de serviço salva.')});
 linkEquipment(f);bindItems(f)}

actions.viewOrder=id=>{const o=byId('orders',id);if(!o)return;const paid=paidFor('orderId',id),balance=o.status==='Cancelada'?0:cents(o.total-paid),stay=db.movements.find(m=>m.orderId===id);
 modal(`${o.number} · ${o.status}`,`<div class="toolbar">${btn('▤ PDF / Imprimir','printOrder',id,'primary')}${btn('Editar','editOrder',id,'secondary')}${btn('✍ Assinar autorização','signOrder',id,'secondary')}${btn('✍ Assinar recebimento','signDelivery',id,'secondary')}${btn('WhatsApp','shareOrder',id,'secondary')}${balance>0?btn('$ Receber','payOrder',id,'secondary'):''}${!stay&&o.equipmentId&&isOpen(o)?btn('⇥ Registrar entrada','entryForOrder',id,'secondary'):''}${stay&&!stay.out?btn('⇤ Registrar saída','exitForm',stay.id,'secondary'):''}</div>
 <p style="font-size:13px">Total <b>${money(o.total)}</b> · Recebido <b>${money(paid)}</b> · Saldo <b>${money(balance)}</b>${o.signature&&o.signature.total!==o.total?' '+badge('Valor mudou após a assinatura','warn'):''}</p>
 <div class="section"><h3>Acompanhamento técnico</h3><form id="track" class="form-grid">${select('Situação','status',Object.keys(OS_STATUS),o.status)}${field('Técnico','by',o.technician)}${area('Anotação do andamento','text')}<div class="field full"><button class="primary">Registrar andamento</button></div></form>
 <ul class="timeline section">${o.history.slice().reverse().map(h=>`<li>${esc(h.text)}<small>${dateTime(h.at)}${h.by?' · '+esc(h.by):''}</small></li>`).join('')}</ul></div>
 <div class="section doc-preview">${orderDoc(o)}</div>`);
 onSubmit('#track',d=>{const changed=d.status!==o.status,note=d.text.trim();if(!changed&&!note)return toast('Mude a situação ou escreva uma anotação.');
  if(changed){if(d.status==='Cancelada'){if(paid>0)return toast('Há recebimentos nesta OS. Estorne os recibos antes de cancelar.');if(!confirm('Cancelar a OS? As peças voltam ao estoque.'))return;moveStock(o.items,[],o.number)}
   else if(o.status==='Cancelada'&&!moveStock([],o.items,o.number))return}
  if(changed)log(o,`Situação: ${o.status} → ${d.status}`,d.by);if(note)log(o,note,d.by);o.status=d.status;save();render();actions.viewOrder(id);toast('Andamento registrado.')})};
actions.printOrder=id=>{const o=byId('orders',id);printDoc(orderDoc(o),o.number)};
actions.shareOrder=id=>{const o=byId('orders',id),c=byId('customers',o.customerId)||{};whatsapp(c.phone,`Olá, ${c.name||''}! Atualização da sua ordem de serviço ${o.number} na ${db.company.name}:\n\nEquipamento: ${equipmentName(o.equipmentId)}\nSituação: ${o.status}${o.total?'\nValor: '+money(o.total):''}\n\n${db.company.phone||''}`)};
function signOrderField(id,key,title,text){const o=byId('orders',id);askSignature(`${title} · ${o.number}`,customerName(o.customerId),text(o),s=>{o[key]={...s,...(key==='signature'?{total:o.total}:{})};log(o,`${title} assinada por ${s.name}.`);save();render();actions.viewOrder(id);toast('Assinatura salva.')})}
actions.signOrder=id=>signOrderField(id,'signature','Autorização do serviço',o=>`Autorizo a execução dos serviços da ${o.number} no valor atual de ${money(o.total)}.`);
actions.signDelivery=id=>signOrderField(id,'deliverySignature','Confirmação de recebimento',o=>`Declaro que recebi o equipamento referente à ${o.number}.`);
