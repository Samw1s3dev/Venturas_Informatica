/* Backup automático em uma pasta (ex.: dentro do OneDrive), uma cópia por dia. */
const BK='venturas_backup';
const folderSupported='showDirectoryPicker' in window;
let folder=null, folderState='none', backupTimer, backupQueue=Promise.resolve();
const info=()=>{try{return JSON.parse(localStorage.getItem(BK))||{}}catch(e){return {}}};
const setInfo=v=>localStorage.setItem(BK,JSON.stringify({...info(),...v}));
const hasData=()=>['customers','quotes','orders','parts','payments','expenses'].some(k=>db[k].length);
const backupJSON=()=>JSON.stringify(db,null,2);

async function initBackup(){folder=await idbGet('folder').catch(()=>null)||null;await checkPermission();if(folder&&info().rev!==rev)scheduleBackup()}
async function checkPermission(){if(!folder)return folderState='none';try{folderState=await folder.queryPermission({mode:'readwrite'})==='granted'?'ok':'blocked'}catch(e){folderState='blocked'}return folderState}
function scheduleBackup(){if(!folder)return refreshBackup();clearTimeout(backupTimer);backupTimer=setTimeout(()=>writeBackup(),2000)}
async function writeFile(name,text){const file=await folder.getFileHandle(name,{create:true}),w=await file.createWritable();try{await w.write(text);await w.close()}catch(e){await w.abort().catch(()=>{});throw e}}
/* devolve true somente se o arquivo foi gravado */
function writeBackup(name){const run=backupQueue.then(async()=>{if(!folder||await checkPermission()!=='ok'){refreshBackup();return false}
 const saved=rev;
 try{await writeFile(name||`backup-venturas-${today()}.json`,backupJSON());setInfo({at:now(),rev:saved,error:''});refreshBackup();return true}
 catch(e){console.warn(e);setInfo({error:'Não foi possível gravar na pasta. Verifique se ela ainda existe e se há espaço.'});refreshBackup();return false}});
 backupQueue=run;return run}

function backupProblem(){const i=info();
 if(folder&&folderState==='blocked')return ['O backup automático está pausado: o navegador precisa de nova permissão.',btn('Reativar backup','reactivateBackup')];
 if(folder&&i.error)return [i.error,btn('Tentar novamente','backupNow')+' '+btn('Escolher outra pasta','chooseFolder')];
 if(!folder&&hasData()&&(!i.at||Date.now()-new Date(i.at)>86400000))return [i.at?`Último backup em ${dateTime(i.at)}.`:'Você ainda não fez backup dos dados.',folderSupported?btn('Configurar backup automático','chooseFolder'):btn('Exportar backup','exportBackup')];
 return null}
function backupBanner(){const el=$('#backup-banner');if(!el)return;const p=backupProblem(),i=info();
 el.innerHTML=p?`<div class="backup-alert">⚠ <span>${esc(p[0])}</span> ${p[1]}</div>`:page==='dashboard'&&i.at?`<p class="muted backup-ok">✓ Último backup: ${dateTime(i.at)}${folder?' · pasta '+esc(folder.name):''}</p>`:''}
function drawBackupPanel(){const el=$('#backup-panel');if(!el)return;const i=info();
 const status=folder?`Pasta: <b>${esc(folder.name)}</b> · ${folderState==='ok'&&!i.error?'ativo':'<b>com pendência</b>'}<br>Último backup: ${i.at?dateTime(i.at):'ainda não realizado'}`:`Backup automático desligado.${i.at?' Último backup: '+dateTime(i.at):''}`;
 el.innerHTML=`<h2>Backup dos dados</h2><p style="font-size:13px">${status}</p><div class="toolbar">${folderSupported?(folder?btn('Fazer backup agora','backupNow','','primary')+(folderState==='blocked'?btn('Reativar','reactivateBackup','','secondary'):'')+btn('Trocar pasta','chooseFolder','','secondary')+btn('Desligar','stopBackup','','danger'):btn('📁 Escolher pasta de backup','chooseFolder','','primary')):''}${btn('↓ Exportar backup','exportBackup','','secondary')}<label class="secondary" style="cursor:pointer">↑ Importar backup<input type="file" id="backup-file" accept=".json,application/json" hidden></label></div>
 <div class="note">${folderSupported?'Escolha uma pasta dentro do OneDrive. O sistema grava um arquivo por dia e o OneDrive o envia para a nuvem (confira o ícone de sincronização no Windows). O backup só acontece com o sistema aberto.':'Este navegador não permite backup automático em pasta. Use o Chrome ou Edge no computador, ou exporte manualmente.'} Os arquivos contêm dados dos seus clientes e não são criptografados.</div>`;
 $('#backup-file').onchange=importBackup}
function refreshBackup(){backupBanner();drawBackupPanel()}

async function importBackup(e){let data;try{data=JSON.parse(await e.target.files[0].text());if(!Array.isArray(data.customers)||!Array.isArray(data.quotes))throw Error()}catch(err){e.target.value='';return toast('Arquivo de backup inválido.')}
 if(!confirm('Importar este backup substitui TODOS os dados atuais. Continuar?'))return e.target.value='';
 /* guarda o estado atual antes de substituir */
 if(hasData()){const name=`antes-de-importar-${today()}-${Date.now()}.json`;
  if(!(folder&&await writeBackup(name))){download(name);if(!confirm('Uma cópia dos dados atuais foi enviada para Downloads. Confirme que ela foi salva antes de continuar.'))return e.target.value=''}}
 db=normalize(data);save();brand();render();toast('Backup importado.')}
function download(name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([backupJSON()],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
actions.exportBackup=()=>{download(`backup-venturas-${today()}.json`);if(!folder){setInfo({at:now()});refreshBackup()}};
actions.chooseFolder=async()=>{let chosen;try{chosen=await window.showDirectoryPicker({mode:'readwrite',id:'venturas-backup'})}catch(e){if(e.name!=='AbortError')toast('O navegador não permitiu abrir essa pasta.');return}
 folder=chosen;setInfo({error:''});await idbPut('folder',folder).catch(()=>toast('A pasta não pôde ser lembrada; escolha novamente ao reabrir.'));
 if(await writeBackup())toast('Backup gravado na pasta.')};
actions.reactivateBackup=async()=>{try{await folder.requestPermission({mode:'readwrite'})}catch(e){}if(await writeBackup())toast('Backup reativado.');else toast('Permissão não concedida.')};
actions.backupNow=async()=>{if(folderState!=='ok')return actions.reactivateBackup();if(await writeBackup())toast('Backup gravado.')};
actions.stopBackup=async()=>{if(!confirm('Desligar o backup automático? Os arquivos já gravados permanecem na pasta.'))return;clearTimeout(backupTimer);folder=null;folderState='none';setInfo({error:''});await idbPut('folder');refreshBackup()};
