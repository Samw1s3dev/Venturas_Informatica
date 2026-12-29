/* Assinatura desenhada na tela (mouse, dedo ou caneta). */
const signatureHTML=(label='Assinatura do cliente')=>`<div class="field full"><label>${label}</label><canvas class="sign-pad" width="900" height="300"></canvas><div><button type="button" class="small-btn sign-clear">Limpar assinatura</button></div></div>`;
function initSignature(root){const cv=$('.sign-pad',root),ctx=cv.getContext('2d');let drawing=false,length=0,last;
 ctx.lineWidth=4;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle='#10233d';
 const pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
 cv.onpointerdown=e=>{drawing=true;cv.setPointerCapture(e.pointerId);last=pos(e)};
 cv.onpointermove=e=>{if(!drawing)return;const p=pos(e);ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...p);ctx.stroke();length+=Math.hypot(p[0]-last[0],p[1]-last[1]);last=p};
 cv.onpointerup=cv.onpointercancel=()=>drawing=false;
 $('.sign-clear',root).onclick=()=>{ctx.clearRect(0,0,cv.width,cv.height);length=0};
 /* toque acidental não conta como assinatura */
 return {empty:()=>length<60,image:()=>{const s=document.createElement('canvas');s.width=600;s.height=200;s.getContext('2d').drawImage(cv,0,0,600,200);return s.toDataURL('image/png')}}}
function askSignature(title,defaultName,text,done){modal(title,`<form id="sign-form" class="form-grid"><div class="field full"><div class="note">${esc(text)}</div></div>${field('Nome de quem assina','name',defaultName,'text',{full:true,required:true})}${signatureHTML('Assine no quadro abaixo')}${formButtons('Salvar assinatura')}</form>`);
 const pad=initSignature($('#sign-form'));onSubmit('#sign-form',d=>{if(pad.empty())return toast('Faça a assinatura no quadro.');done({name:d.name.trim(),at:now(),img:pad.image()})})}
