/* Documentos impressos / PDF, todos com o logotipo e a identificação da empresa. */
function docHead(title,number,meta){const c=db.company;return `<div class="doc-head"><div class="doc-co"><img src="${logoSrc()}" alt="Logotipo"><div><h1>${esc(c.name)}</h1>${[c.document&&'CPF/CNPJ: '+c.document,c.address,[c.phone,c.email].filter(Boolean).join(' · ')].filter(Boolean).map(esc).join('<br>')}</div></div><div class="doc-title"><h2>${title}</h2><strong>${esc(number)}</strong><br>${meta}</div></div>`}
function docCustomer(id){const c=byId('customers',id)||{};return `<h3>Cliente</h3><p>${[c.name||'Cliente removido',c.document&&'CPF/CNPJ: '+c.document,c.phone&&'Telefone: '+c.phone,c.email,c.address].filter(Boolean).map(esc).join('\n')}</p>`}
function docEquipment(id){const e=byId('equipment',id);return e?`<h3>Equipamento</h3><p>${esc(equipmentName(id))}${e.serial?' · Série: '+esc(e.serial):''}</p>`:''}
const docBlock=(title,text)=>text?`<h3>${title}</h3><p>${esc(text)}</p>`:'';
function docItems(x){return `<table><thead><tr><th>Descrição</th><th>Qtd.</th><th>Valor unit.</th><th>Total</th></tr></thead><tbody>${x.items.map(i=>`<tr><td>${esc(i.description)}</td><td>${Number(i.qty)}</td><td>${money(i.price)}</td><td>${money(i.qty*i.price)}</td></tr>`).join('')}</tbody></table><div class="doc-totals"><div><span>Subtotal</span><span>${money(x.subtotal)}</span></div><div><span>Desconto</span><span>${money(x.discount)}</span></div><div class="final"><span>Total</span><span>${money(x.total)}</span></div></div>`}
/* boxes: [legenda, assinatura|null] */
function docSigns(boxes){return `<div class="doc-signs">${boxes.map(([label,s])=>`<div><div class="line">${s&&safeImage(s.img)?`<img src="${safeImage(s.img)}" alt="Assinatura">`:''}</div>${esc(label)}${s?`<br>${esc(s.name)} · ${dateTime(s.at)}${s.total!==undefined?' · valor assinado '+money(s.total):''}`:''}</div>`).join('')}</div>`}
const docFoot=(extra='')=>`<div class="doc-foot">${esc(db.company.footer)}${extra?'<br>'+extra:''}</div>`;

function quoteDoc(q){return `<div class="doc">${docHead('ORÇAMENTO',q.number,`Emissão: ${date(q.created)}<br>Validade: ${date(q.validUntil)}`)}${docCustomer(q.customerId)}${docEquipment(q.equipmentId)}${docBlock('Defeito / diagnóstico',q.problem)}<h3>Itens</h3>${docItems(q)}${docBlock('Condições / observações',q.notes)}${docSigns([['Assinatura do cliente',q.signature],[db.company.name,null]])}${docFoot('Este orçamento está sujeito à validade informada acima.')}</div>`}

function orderDoc(o){return `<div class="doc">${docHead('ORDEM DE SERVIÇO',o.number,`Abertura: ${date(o.opened)}${o.due?'<br>Previsão: '+date(o.due):''}<br>Situação: ${esc(o.status)}`)}${docCustomer(o.customerId)}${docEquipment(o.equipmentId)}${docBlock('Técnico responsável',o.technician)}${docBlock('Defeito relatado',o.problem)}${docBlock('Acessórios recebidos',o.accessories)}${docBlock('Diagnóstico técnico',o.diagnosis)}${docBlock('Serviço executado',o.solution)}${o.items.length?'<h3>Serviços e peças</h3>'+docItems(o):''}${docBlock('Observações',o.notes)}${docBlock('Garantia',o.warranty)}${docSigns([['Cliente - autorização do serviço',o.signature],['Cliente - recebimento do equipamento',o.deliverySignature]])}${docFoot()}</div>`}

function movementDoc(m,kind){const d=kind==='out'?m.out:m.in,out=kind==='out';return `<div class="doc">${docHead(out?'COMPROVANTE DE SAÍDA':'COMPROVANTE DE ENTRADA',m.number,dateTime(d.at))}${docCustomer(m.customerId)}${docEquipment(m.equipmentId)}${docBlock('Ordem de serviço',byId('orders',m.orderId)?.number)}${docBlock(out?'Retirado por':'Entregue por',d.person+(d.personDoc?' · Documento: '+d.personDoc:''))}${docBlock(out?'Entregue ao cliente por':'Recebido na loja por',d.staff)}${docBlock(out?'Acessórios devolvidos':'Acessórios recebidos',d.accessories||'Nenhum')}${docBlock('Estado do equipamento',d.condition)}${docBlock(out?'Observações':'Motivo da entrada',d.reason)}${docSigns([[out?'Assinatura de quem retirou':'Assinatura de quem entregou',d.signature],[db.company.name,null]])}${docFoot()}</div>`}

/* valor por extenso (até 999.999.999,99) */
function inWords(v){const U=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'],D=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'],C=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
 const group=n=>{if(n===100)return 'cem';const p=[];if(n>=100)p.push(C[Math.floor(n/100)]);const r=n%100;if(r){if(r<20)p.push(U[r]);else p.push(D[Math.floor(r/10)]+(r%10?' e '+U[r%10]:''))}return p.join(' e ')};
 const total=Math.round(v*100),int=Math.floor(total/100),c=total%100,mi=Math.floor(int/1e6),th=Math.floor(int/1000)%1000,u=int%1000,parts=[];
 if(mi)parts.push([mi,group(mi)+(mi===1?' milhão':' milhões')]);if(th)parts.push([th,th===1?'mil':group(th)+' mil']);if(u)parts.push([u,group(u)]);
 let s=parts.map(([n,t],i)=>(i===0?'':(i===parts.length-1&&(n<100||n%100===0)?' e ':', '))+t).join('');
 if(int)s+=(mi&&!th&&!u?' de':'')+(int===1?' real':' reais');
 if(c)s+=(int?' e ':'')+group(c)+(c===1?' centavo':' centavos');
 return s||'zero reais'}

function receiptDoc(p){const c=byId('customers',p.customerId)||{};return `<div class="doc">${docHead('RECIBO',p.number,'Data: '+date(p.date))}${p.voided?`<div class="doc-void">RECIBO CANCELADO</div><p>Motivo: ${esc(p.voidReason)}</p>`:''}<div class="doc-amount">${money(p.value)}</div><p>Recebemos de <b>${esc(c.name||'Cliente removido')}</b>${c.document?', CPF/CNPJ '+esc(c.document)+',':''} a quantia de <b>${money(p.value)}</b> (${inWords(p.value)}), referente a ${esc(p.description)}.</p><h3>Forma de pagamento</h3><p>${esc(p.method)}</p>${p.balanceAfter>0?`<h3>Saldo restante após este pagamento</h3><p>${money(p.balanceAfter)}</p>`:''}${docSigns([[db.company.name+' - recebedor',p.signature]])}${docFoot('Recibo de pagamento. Não substitui nota fiscal.')}</div>`}

/* imprime na própria página (sem pop-up); o título vira o nome sugerido do PDF */
function printDoc(html,name){const root=$('#print-root'),old=document.title;root.innerHTML=html;document.title=name;
 window.addEventListener('afterprint',()=>{document.title=old;root.innerHTML=''},{once:true});
 Promise.all($$('img',root).map(i=>i.decode().catch(()=>{}))).then(()=>window.print())}
