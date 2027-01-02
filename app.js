'use strict';
/* Zap Full — app novo. Mantem PIN, Supabase/dados e sync Neol Pro existentes. */
const CFG=window.ZAPFULL_CONFIG||{};
const PRODUTOS=[
 {id:'neolpro',nome:'Neol Pro',classe:'rosa'},
 {id:'lojas',nome:'Lojas',classe:'laranja'},
 {id:'show',nome:'Show',classe:'azul'},
 {id:'palestras',nome:'Palestras',classe:'roxo'}];
let raiz=null,token='',produto=null,tela='inicio';
let filtroContatos='todos',valorContatos='',modoBloco='',valorBloco='',editando=-1,formContato=false;
let pin='',pinModo='entrar',salvando=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digitos=s=>String(s||'').replace(/\D/g,'');
const norm=s=>String(s||'').trim().toLowerCase();
const prod=id=>PRODUTOS.find(p=>p.id===id)||PRODUTOS[0];
function projeto(id){id=id||produto;if(!raiz.projetos)raiz.projetos={};if(!raiz.projetos[id])raiz.projetos[id]={mensagens:[],contatos:[],mensagensIg:[],instagram:[],objecoes:[],propostaIg:''};const p=raiz.projetos[id];if(!Array.isArray(p.contatos))p.contatos=[];if(!Array.isArray(p.mensagens))p.mensagens=[];if(!Array.isArray(p.objecoes))p.objecoes=[];return p;}
function msgPadrao(nome,dia){return ['Olá {nome}! Tudo bem? Posso te mostrar rapidinho o '+nome+'?','Oi {nome}! Passando para saber se você viu minha mensagem sobre o '+nome+'.','{nome}, muita gente está usando o '+nome+' e gostando. Quer que eu te mostre como funciona?','Oi {nome}! Última chamada: posso te passar os detalhes do '+nome+' hoje?','{nome}, vou encerrar por aqui. Se quiser conhecer o '+nome+', é só me chamar!'][dia];}
function mensagens(id){const p=projeto(id),nome=prod(id).nome,out=[];for(let d=0;d<5;d++){const m=p.mensagens[d];out.push(m&&m.texto?m.texto:msgPadrao(nome,d));}return out;}
function msgDirect(id){const p=projeto(id);return p.remarketingDirect||('Olá {nome}! Te chamei no WhatsApp esses dias e, como não tive retorno, passei aqui no Direct. Posso te mostrar rapidinho o '+prod(id).nome+'?');}
function comNome(txt,c){return String(txt||'').split('{nome}').join(String(c.nome||'').trim().split(/\s+/)[0]||'');}
function livre(c){return !c.sorteadoEm&&(Number(c.etapa)||0)===0&&(!c.situacao||c.situacao==='aguardando');}
function noBloco(c){return !!c.sorteadoEm&&(Number(c.etapa)||0)<5&&(!c.situacao||c.situacao==='aguardando');}
function terminou(c){return (Number(c.etapa)||0)>=5&&(!c.situacao||c.situacao==='aguardando')&&!c.directEm;}
function situacao(c){if(c.situacao==='respondeu')return'Respondeu';if(c.situacao==='fechou')return'Fechou';if(terminou(c))return'Direct';if(noBloco(c))return'Bloco Dia '+((Number(c.etapa)||0)+1);if(livre(c))return'Livre';return'Em contato';}
async function rpc(nome,corpo){const r=await fetch(CFG.supabaseUrl+'/rest/v1/rpc/'+nome,{method:'POST',headers:{apikey:CFG.supabaseKey,Authorization:'Bearer '+CFG.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify(corpo)});const t=await r.text();let d=null;try{d=t?JSON.parse(t):null;}catch(e){}if(!r.ok)throw new Error((d&&(d.message||d.hint))||'Erro '+r.status);return d;}
async function hashPin(p){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('zapfull:'+p));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function salvar(){try{localStorage.setItem('zapfull-estado',JSON.stringify(raiz));}catch(e){}clearTimeout(salvando);salvando=setTimeout(async()=>{try{await rpc('zap_salvar',{p_token:token,p_dados:raiz});}catch(e){}},500);}
async function carregar(){const d=await rpc('zap_dados',{p_token:token});raiz=(d&&d.dados)||d||{};if(!raiz.projetos)raiz.projetos={};PRODUTOS.forEach(p=>projeto(p.id));try{localStorage.setItem('zapfull-estado',JSON.stringify(raiz));}catch(e){}}
function mostrar(id){['entrada','pin','app'].forEach(x=>$(x).classList.toggle('oculto',x!==id));}
async function entrarComHash(hash,criar){const r=await rpc(criar?'zap_criar_senha':'zap_entrar',{p_hash:hash});token=typeof r==='string'?r:(r&&(r.token||r.p_token))||'';if(!token)throw new Error('Senha não reconhecida');localStorage.setItem('zapfull-hash',hash);localStorage.setItem('zapfull-aberto-em',String(Date.now()));await carregar();mostrar('app');render();}
function abrirPin(modo){pinModo=modo;pin='';$('pinTitulo').textContent=modo==='criar'?'Crie sua senha':'Sua senha';desenharPin();mostrar('pin');}
function desenharPin(){$('pontos').innerHTML=[0,1,2,3,4,5].map(i=>'<span class="'+(i<pin.length?'cheio':'')+'"></span>').join('');}
async function teclaPin(t){if(t==='apagar')pin=pin.slice(0,-1);else if(pin.length<6)pin+=t;desenharPin();if(pin.length===6){try{await entrarComHash(await hashPin(pin),pinModo==='criar');}catch(e){$('pinErro').textContent=pinModo==='criar'?'Não consegui cadastrar. Tente de novo.':'Senha errada. Tente de novo.';pin='';desenharPin();}}}
function chipsProduto(){return '<div class="chips">'+PRODUTOS.map(p=>'<button class="chip '+p.classe+(produto===p.id?' ativo':'')+'" data-acao="produto" data-id="'+p.id+'">'+p.nome+'</button>').join('')+'</div>';}
function cabecalho(titulo){return '<header><img src="icon.svg?v=4" alt=""><h1>'+titulo+'</h1></header>';}
function render(){document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('ativo',b.dataset.tela===tela));({inicio:telaInicio,contatos:telaContatos,bloco:telaBloco,mensagens:telaMensagens,mais:telaMais,direct:telaDirect,clientes:telaClientes,objecoes:telaObjecoes}[tela]||telaInicio)();window.scrollTo(0,0);}
function telaInicio(){let h=cabecalho('Zap Full')+'<div class="grade">';PRODUTOS.forEach(p=>{const cs=projeto(p.id).contatos,b=cs.filter(noBloco).length;h+='<button class="card '+p.classe+'" data-acao="abrir-produto" data-id="'+p.id+'"><strong>'+p.nome+'</strong><span>'+cs.length+' contatos</span><span>Bloco '+b+'/10</span></button>';});h+='</div><button class="largo verde" data-acao="ir" data-id="clientes">👥 Meus Clientes</button><button class="largo branco" data-acao="ir" data-id="direct">📩 Remarketing Direct</button>';$('tela').innerHTML=h;}
function valores(campo){const v={};projeto().contatos.forEach(c=>{if(c[campo])v[String(c[campo]).trim()]=1;});return Object.keys(v).sort();}
function telaContatos(){let h=cabecalho('Contatos')+chipsProduto();if(!produto){$('tela').innerHTML=h;return;}
 const filtros=[['todos','Todos'],['segmento','Segmento'],['cidade','Cidade'],['situacao','Situação']];
 h+='<div class="chips">'+filtros.map(f=>'<button class="chip neutro'+(filtroContatos===f[0]?' ativo':'')+'" data-acao="filtro" data-id="'+f[0]+'">'+f[1]+'</button>').join('')+'</div>';
 if(filtroContatos==='segmento'||filtroContatos==='cidade'){const vs=valores(filtroContatos);h+='<div class="chips">'+vs.map(v=>'<button class="chip neutro'+(valorContatos===v?' ativo':'')+'" data-acao="valor" data-id="'+esc(v)+'">'+esc(v)+'</button>').join('')+'</div>';if(!valorContatos){$('tela').innerHTML=h;return;}}
 if(filtroContatos==='situacao'){const vs=['Livre','Bloco','Respondeu','Direct'];h+='<div class="chips">'+vs.map(v=>'<button class="chip neutro'+(valorContatos===v?' ativo':'')+'" data-acao="valor" data-id="'+v+'">'+v+'</button>').join('')+'</div>';if(!valorContatos){$('tela').innerHTML=h;return;}}
 h+='<button class="largo verde" data-acao="novo-contato">＋ Novo contato</button>';
 if(formContato)h+=formularioContato(editando>=0?projeto().contatos[editando]:{});
 const lista=projeto().contatos.map((c,i)=>({c,i})).filter(({c})=>{
  if(filtroContatos==='segmento')return norm(c.segmento)===norm(valorContatos);
  if(filtroContatos==='cidade')return norm(c.cidade)===norm(valorContatos);
  if(filtroContatos==='situacao')return situacao(c).indexOf(valorContatos)===0;
  return true;});
 h+=lista.map(({c,i})=>'<div class="linha"><div><strong>'+esc(c.nome||c.telefone)+'</strong><small>'+esc([c.cidade,c.segmento].filter(Boolean).join(' • '))+'</small></div><span class="selo">'+situacao(c)+'</span><button class="icone" data-acao="editar" data-id="'+i+'">✎</button></div>').join('')||'<p class="vazio">Nenhum contato</p>';
 $('tela').innerHTML=h;}
function formularioContato(c){c=c||{};return '<form id="formContato" class="form">'
 +'<input name="nome" placeholder="Nome" value="'+esc(c.nome||'')+'" required>'
 +'<input name="telefone" placeholder="WhatsApp com DDD" inputmode="tel" value="'+esc(c.telefone||'')+'" required>'
 +'<input name="cidade" placeholder="Cidade" value="'+esc(c.cidade||'')+'">'
 +'<input name="segmento" placeholder="Segmento" value="'+esc(c.segmento||'')+'">'
 +'<input name="instagram" placeholder="Instagram @" value="'+esc(c.instagram||'')+'">'
 +'<button class="largo verde" type="submit">SALVAR</button>'
 +(editando>=0?'<button class="largo branco" type="button" data-acao="apagar-contato">Apagar contato</button>':'')+'</form>';}
function telefonesSorteados(){const s={};PRODUTOS.forEach(p=>projeto(p.id).contatos.forEach(c=>{if(c.sorteadoEm)s[digitos(c.telefone)]=1;}));return s;}
function elegiveis(){const sorteados=telefonesSorteados();return projeto().contatos.map((c,i)=>({c,i})).filter(({c})=>livre(c)&&digitos(c.telefone).length>=10&&!sorteados[digitos(c.telefone)]&&(!modoBloco||modoBloco==='misturado'||norm(c[modoBloco])===norm(valorBloco)));}
function telaBloco(){let h=cabecalho('Bloco da semana')+chipsProduto();if(!produto){$('tela').innerHTML=h;return;}
 const bloco=projeto().contatos.map((c,i)=>({c,i})).filter(({c})=>noBloco(c));
 if(bloco.length<10){
  h+='<div class="chips">'+[['misturado','Misturado'],['cidade','Cidade'],['segmento','Segmento']].map(m=>'<button class="chip neutro'+(modoBloco===m[0]?' ativo':'')+'" data-acao="modo" data-id="'+m[0]+'">'+m[1]+'</button>').join('')+'</div>';
  if(modoBloco==='cidade'||modoBloco==='segmento'){h+='<div class="chips">'+valores(modoBloco).map(v=>'<button class="chip neutro'+(valorBloco===v?' ativo':'')+'" data-acao="valor-bloco" data-id="'+esc(v)+'">'+esc(v)+'</button>').join('')+'</div>';}
  const pode=modoBloco&&(modoBloco==='misturado'||valorBloco);
  if(pode)h+='<button class="largo verde grande" data-acao="sortear">🎲 SORTEAR '+(10-bloco.length)+'</button>';
 }
 h+=bloco.map(({c,i})=>{const dia=(Number(c.etapa)||0)+1;return '<div class="bloco-card"><div class="linha sem-borda"><div><strong>'+esc(c.nome||c.telefone)+'</strong><small>'+esc([c.cidade,c.segmento].filter(Boolean).join(' • '))+'</small></div><span class="selo">Dia '+dia+'/5</span></div><button class="largo verde grande" data-acao="enviar" data-id="'+i+'">ENVIAR NO WHATSAPP</button><button class="largo branco" data-acao="respondeu" data-id="'+i+'">Respondeu</button></div>';}).join('');
 $('tela').innerHTML=h;}
function telaMensagens(){let h=cabecalho('Mensagens')+chipsProduto();if(!produto){$('tela').innerHTML=h;return;}
 const ms=mensagens(produto);
 h+='<form id="formMensagens" class="form">'+ms.map((m,d)=>'<label>Dia '+(d+1)+'</label><textarea name="dia'+d+'" rows="4">'+esc(m)+'</textarea>').join('')
 +'<label>Remarketing Direct</label><textarea name="direct" rows="4">'+esc(msgDirect(produto))+'</textarea>'
 +'<button class="largo verde grande" type="submit">SALVAR MENSAGENS</button></form>';
 $('tela').innerHTML=h;}
function telaDirect(){let h=cabecalho('Remarketing Direct')+chipsProduto();if(!produto){$('tela').innerHTML=h;return;}
 const lista=projeto().contatos.map((c,i)=>({c,i})).filter(({c})=>terminou(c));
 h+=lista.map(({c,i})=>'<div class="bloco-card"><strong>'+esc(c.nome||c.telefone)+'</strong><small>'+esc(c.instagram||'')+'</small><button class="largo verde grande" data-acao="copiar-direct" data-id="'+i+'">COPIAR MENSAGEM</button><button class="largo branco" data-acao="abrir-direct" data-id="'+i+'">Abrir Instagram</button><button class="largo branco" data-acao="feito-direct" data-id="'+i+'">Direct feito</button></div>').join('')||'<p class="vazio">Ninguém aqui ainda</p>';
 $('tela').innerHTML=h;}
function telaClientes(){if(!raiz.clientes)raiz.clientes={};if(!raiz.clientes.neolpro)raiz.clientes.neolpro={clientes:[],mensagens:[]};const lista=raiz.clientes.neolpro.clientes||[];
 let h=cabecalho('Meus Clientes')+'<button class="largo verde grande" data-acao="sincronizar">↻ SINCRONIZAR NEOL PRO</button>';
 h+=lista.map((c,i)=>'<div class="linha"><div><strong>'+esc(c.nome||c.handle||c.telefone)+'</strong><small>'+esc(c.handle||c.telefone||'')+'</small></div>'+(c.telefone?'<button class="icone verde-icone" data-acao="cliente-zap" data-id="'+i+'">💬</button>':'')+(c.handle?'<button class="icone" data-acao="cliente-ig" data-id="'+i+'">◎</button>':'')+'</div>').join('')||'<p class="vazio">Nenhum cliente ainda</p>';
 $('tela').innerHTML=h;}
function telaObjecoes(){let h=cabecalho('Objeções')+chipsProduto();if(!produto){$('tela').innerHTML=h;return;}
 h+='<form id="formObjecao" class="form"><input name="objecao" placeholder="Objeção" required><textarea name="resposta" rows="3" placeholder="Resposta" required></textarea><button class="largo verde" type="submit">SALVAR</button></form>';
 h+=projeto().objecoes.map((o,i)=>'<div class="bloco-card"><strong>'+esc(o.objecao)+'</strong><p>'+esc(o.resposta)+'</p><button class="largo branco" data-acao="copiar-objecao" data-id="'+i+'">Copiar resposta</button></div>').join('');
 $('tela').innerHTML=h;}
function telaMais(){$('tela').innerHTML=cabecalho('Mais')
 +'<button class="largo branco" data-acao="ir" data-id="direct">📩 Remarketing Direct</button>'
 +'<button class="largo branco" data-acao="ir" data-id="clientes">👥 Meus Clientes</button>'
 +'<button class="largo branco" data-acao="ir" data-id="objecoes">💬 Objeções</button>'
 +'<button class="largo branco" data-acao="sair">Sair</button>';}
async function sincronizar(){const b=document.querySelector('[data-acao="sincronizar"]');if(b)b.textContent='SINCRONIZANDO…';
 try{const r=await fetch(CFG.supabaseUrl+'/functions/v1/sincronizar-neolpro',{method:'POST',headers:{apikey:CFG.supabaseKey,Authorization:'Bearer '+CFG.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify({token})});if(!r.ok)throw new Error('sync');await carregar();}catch(e){alert('Não consegui sincronizar agora.');}render();}
document.addEventListener('click',async ev=>{
 const nav=ev.target.closest('nav button');if(nav){tela=nav.dataset.tela;render();return;}
 const b=ev.target.closest('[data-acao]');if(!b)return;const a=b.dataset.acao,id=b.dataset.id;
 if(a==='produto'){produto=id;valorContatos='';valorBloco='';render();}
 else if(a==='abrir-produto'){produto=id;tela='bloco';render();}
 else if(a==='ir'){tela=id;render();}
 else if(a==='filtro'){filtroContatos=id;valorContatos='';render();}
 else if(a==='valor'){valorContatos=id;render();}
 else if(a==='modo'){modoBloco=id;valorBloco='';render();}
 else if(a==='valor-bloco'){valorBloco=id;render();}
 else if(a==='novo-contato'){editando=-1;formContato=true;render();}
 else if(a==='editar'){editando=Number(id);formContato=true;render();}
 else if(a==='apagar-contato'){if(confirm('Apagar este contato?')){projeto().contatos.splice(editando,1);editando=-1;formContato=false;salvar();render();}}
 else if(a==='sortear'){const bloco=projeto().contatos.filter(noBloco).length,vagas=10-bloco,lista=elegiveis();
  for(let k=lista.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[lista[k],lista[j]]=[lista[j],lista[k]];}
  const agora=new Date().toISOString();lista.slice(0,vagas).forEach(({c})=>{c.sorteadoEm=agora;c.bloco=agora.slice(0,10);});salvar();render();}
 else if(a==='enviar'){const c=projeto().contatos[Number(id)],dia=Number(c.etapa)||0,txt=comNome(mensagens(produto)[dia],c);
  window.open('https://wa.me/'+digitos(c.telefone)+'?text='+encodeURIComponent(txt),'_blank');c.etapa=dia+1;salvar();render();}
 else if(a==='respondeu'){projeto().contatos[Number(id)].situacao='respondeu';salvar();render();}
 else if(a==='copiar-direct'){const c=projeto().contatos[Number(id)];await navigator.clipboard.writeText(comNome(msgDirect(produto),c));b.textContent='COPIADO ✓';}
 else if(a==='abrir-direct'){const c=projeto().contatos[Number(id)],u=String(c.instagram||'').replace(/^@/,'').trim();window.open(u?'https://www.instagram.com/'+encodeURIComponent(u)+'/':'https://www.instagram.com/direct/inbox/','_blank');}
 else if(a==='feito-direct'){projeto().contatos[Number(id)].directEm=new Date().toISOString();salvar();render();}
 else if(a==='sincronizar')sincronizar();
 else if(a==='cliente-zap'){const c=raiz.clientes.neolpro.clientes[Number(id)];window.open('https://wa.me/'+digitos(c.telefone),'_blank');}
 else if(a==='cliente-ig'){const c=raiz.clientes.neolpro.clientes[Number(id)];window.open('https://ig.me/m/'+encodeURIComponent(String(c.handle||'').replace(/^@/,'')) ,'_blank');}
 else if(a==='copiar-objecao'){await navigator.clipboard.writeText(projeto().objecoes[Number(id)].resposta||'');b.textContent='Copiado ✓';}
 else if(a==='sair'){localStorage.removeItem('zapfull-hash');localStorage.removeItem('zapfull-aberto-em');location.reload();}
});
document.addEventListener('submit',ev=>{ev.preventDefault();const f=new FormData(ev.target);
 if(ev.target.id==='formContato'){const dados={nome:String(f.get('nome')||'').trim(),telefone:digitos(f.get('telefone')),cidade:String(f.get('cidade')||'').trim(),segmento:String(f.get('segmento')||'').trim(),instagram:String(f.get('instagram')||'').trim()};
  if(editando>=0)Object.assign(projeto().contatos[editando],dados);else projeto().contatos.push(Object.assign({etapa:0,situacao:''},dados));
  editando=-1;formContato=false;salvar();render();}
 if(ev.target.id==='formMensagens'){const p=projeto();p.mensagens=[0,1,2,3,4].map(d=>({titulo:'Dia '+(d+1),texto:String(f.get('dia'+d)||'')}));p.remarketingDirect=String(f.get('direct')||'');salvar();alert('Mensagens salvas ✓');}
 if(ev.target.id==='formObjecao'){projeto().objecoes.push({objecao:String(f.get('objecao')||''),resposta:String(f.get('resposta')||'')});salvar();render();}
});
$('btnEntrar').onclick=()=>abrirPin('entrar');
$('btnCadastrar').onclick=()=>abrirPin('criar');
$('pinVoltar').onclick=()=>mostrar('entrada');
document.querySelectorAll('#teclado button').forEach(b=>b.onclick=()=>teclaPin(b.dataset.tecla));
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
(async()=>{const hash=localStorage.getItem('zapfull-hash'),aberto=Number(localStorage.getItem('zapfull-aberto-em')||0);
 if(hash&&Date.now()-aberto<4*60*1000){try{await entrarComHash(hash,false);return;}catch(e){}}
 mostrar('entrada');})();
