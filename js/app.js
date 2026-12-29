/* Menu principal, painel e inicialização */
const MENU=[['','dashboard','▦','Painel'],['Atendimento','quotes','▤','Orçamentos'],['','orders','⚒','Ordens de serviço'],['','movements','⇄','Entrada e saída'],['Cadastros','customers','♙','Clientes'],['','equipment','▣','Equipamentos'],['','services','⚙','Serviços'],['','stock','▥','Peças e estoque'],['Gestão','finance','$','Financeiro'],['','receipts','✓','Recibos'],['','settings','⚑','Minha empresa']];
$('#nav').innerHTML=MENU.map(([g,id,icon,label])=>`${g?`<div class="nav-group">${g}</div>`:''}<button class="nav-btn" data-action="go" data-id="${id}">${icon} <span>${label}</span></button>`).join('');
pages.dashboard={title:'Painel',render(el){const open=db.orders.filter(isOpen),low=lowStock(),month=today().slice(0,7);
 const stats=[['OS em andamento',open.length,`${open.filter(o=>o.due&&o.due<today()).length} atrasada(s)`,'orders'],['Equipamentos na loja',db.movements.filter(m=>!m.out).length,'Aguardando saída','movements'],['Recebido no mês',money(sum(db.payments.filter(p=>!p.voided&&p.date.startsWith(month)))),`A receber: ${money(sum(receivables(),'balance'))}`,'finance'],['Peças com estoque baixo',low.length,low.slice(0,2).map(p=>p.name).join(', ')||'Tudo em ordem','stock']];
 el.innerHTML=`<div class="cards">${stats.map(([l,v,h,p])=>`<div class="stat" data-action="go" data-id="${p}" style="cursor:pointer"><label>${l}</label><strong>${v}</strong><div class="hint">${esc(h)}</div></div>`).join('')}</div>
 <div class="panel-head"><h2 class="section-title">Ordens em andamento</h2>${btn('Ver todas','go','orders')}</div>${orderTable(open.slice(-6))}
 <div class="panel-head section"><h2 class="section-title">Orçamentos recentes</h2>${btn('Ver todos','go','quotes')}</div>${quoteTable(db.quotes.slice(-5))}`}};
$('#today').textContent=new Date().toLocaleDateString('pt-BR');
document.body.inert=true;
loadData().then(async()=>{await initBackup();brand();render();document.body.inert=false;navigator.storage?.persist?.()})
 .catch(e=>{console.error(e);document.body.inert=false;$('#app-content').innerHTML='<div class="panel">Não foi possível abrir o armazenamento do navegador. Feche outras abas, use o Chrome ou Edge fora do modo anônimo e abra novamente. Seus dados não foram alterados.</div>';$('#nav').innerHTML=''});
