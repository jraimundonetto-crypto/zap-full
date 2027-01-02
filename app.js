'use strict';
/* Zap Full — protótipo. PIN, Supabase/dados e sync Neol Pro mantidos. */
const CFG=window.ZAPFULL_CONFIG||{};
const PRODUTOS=[
 {id:'neolpro',nome:'Neol Pro',classe:'rosa',grad:'linear-gradient(135deg,#ff2e93,#c4006b)'},
 {id:'lojas',nome:'Lojas',classe:'laranja',grad:'linear-gradient(135deg,#ff8a00,#e65100)'},
 {id:'show',nome:'Show',classe:'azul',grad:'linear-gradient(135deg,#00b4db,#0077b6)'},
 {id:'palestras',nome:'Palestras',classe:'roxo',grad:'linear-gradient(135deg,#b04dff,#6d28d9)'}];
let raiz=null,token='',produto=null,blocoProduto=null,tela='contatos';
let filtroContatos='',valorContatos='',busca='',modoBloco='',valorBloco='',dataBloco='';
let editando=-1,formContato=false,pin='',pinModo='entrar',salvando=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digitos=s=>String(s||'').replace(/\D/g,'');
const norm=s=>String(s||'').trim().toLowerCase();
const prod=id=>PRODUTOS.find(p=>p.id===id)||PRODUTOS[0];
const hoje=()=>new Date().toISOString().slice(0,10);
function maisDias(data,n){const d=new Date(data+'T12:00:00');d.setDate(d.getDate()+n);return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});}
function projeto(id){id=id||produto;if(!raiz.projetos)raiz.projetos={};if(!raiz.projetos[id])raiz.projetos[id]={mensagens:[],contatos:[],mensagensIg:[],instagram:[],objecoes:[],propostaIg:''};const p=raiz.projetos[id];if(!Array.isArray(p.contatos))p.contatos=[];if(!Array.isArray(p.mensagens))p.mensagens=[];if(!Array.isArray(p.objecoes))p.objecoes=[];return p;}
function msgPadrao(nome,dia){return ['Olá {nome}! Tudo bem? Posso te mostrar rapidinho o '+nome+'?','Oi {nome}! Passando para saber se você viu minha mensagem sobre o '+nome+'.','{nome}, muita gente está usando o '+nome+' e gostando. Quer que eu te mostre como funciona?','Oi {nome}! Última chamada: posso te passar os detalhes do '+nome+' hoje?','{nome}, vou encerrar por aqui. Se quiser conhecer o '+nome+', é só me chamar!'][dia];}
function mensagens(id){const p=projeto(id),nome=prod(id).nome,out=[];for(let d=0;d<5;d++){const m=p.mensagens[d];out.push(m&&m.texto?m.texto:msgPadrao(nome,d));}return out;}
function msgDirect(id){const p=projeto(id);return p.remarketingDirect||('Olá {nome}! Te chamei no WhatsApp esses dias e, como não tive retorno, passei aqui no Direct. Posso te mostrar rapidinho o '+prod(id).nome+'?');}
function comNome(txt,c){return String(txt||'').split('{nome}').join(String(c.nome||'').trim().split(/\s+/)[0]||'');}
function livre(c){return !c.sorteadoEm&&(Number(c.etapa)||0)===0&&(!c.situacao||c.situacao==='aguardando');}
function noBloco(c){return !!c.sorteadoEm&&(Number(c.etapa)||0)<5&&(!c.situacao||c.situacao==='aguardando');}
function terminou(c){return (Number(c.etapa)||0)>=5&&(!c.situacao||c.situacao==='aguardando')&&!c.directEm;}
function situacao(c){if(c.situacao==='respondeu')return'Respondeu';if(c.situacao==='fechou')return'Fechou';if(c.situacao==='nao')return'Não quis';if(terminou(c))return'Direct';if(noBloco(c))return'Bloco Dia '+((Number(c.etapa)||0)+1);if(livre(c))return'Livre';return'Em contato';}
function iniciais(nome){return String(nome||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();}
async function rpc(nome,corpo){const r=await fetch(CFG.supabaseUrl+'/rest/v1/rpc/'+nome,{method:'POST',headers:{apikey:CFG.supabaseKey,Authorization:'Bearer '+CFG.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify(corpo)});const t=await r.text();let d=null;try{d=t?JSON.parse(t):null;}catch(e){}if(!r.ok)throw new Error((d&&(d.message||d.hint))||'Erro '+r.status);return d;}
async function hashPin(p){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('zapfull:'+p));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function salvar(){try{localStorage.setItem('zapfull-estado',JSON.stringify(raiz));}catch(e){}clearTimeout(salvando);salvando=setTimeout(async()=>{try{await rpc('zap_salvar',{p_token:token,p_dados:raiz});}catch(e){}},500);}
async function carregar(){const d=await rpc('zap_dados',{p_token:token});raiz=(d&&d.dados)||d||{};if(!raiz.projetos)raiz.projetos={};PRODUTOS.forEach(p=>projeto(p.id));try{localStorage.setItem('zapfull-estado',JSON.stringify(raiz));}catch(e){}}
function mostrar(id){['entrada','pin','app'].forEach(x=>$(x).classList.toggle('oculto',x!==id));}
async function entrarComHash(hash,criar){const r=await rpc(criar?'zap_criar_senha':'zap_entrar',{p_hash:hash});token=typeof r==='string'?r:(r&&(r.token||r.p_token))||'';if(!token)throw new Error('Senha não reconhecida');localStorage.setItem('zapfull-hash',hash);localStorage.setItem('zapfull-aberto-em',String(Date.now()));await carregar();mostrar('app');render();}
function abrirPin(modo){pinModo=modo;pin='';$('pinTitulo').textContent=modo==='criar'?'Crie sua senha':'Sua senha';desenharPin();mostrar('pin');}
function desenharPin(){$('pontos').innerHTML=[0,1,2,3,4,5].map(i=>'<span class="'+(i<pin.length?'cheio':'')+'"></span>').join('');}
async function teclaPin(t){if(t==='apagar')pin=pin.slice(0,-1);else if(pin.length<6)pin+=t;desenharPin();if(pin.length===6){try{await entrarComHash(await hashPin(pin),pinModo==='criar');}catch(e){$('pinErro').textContent=pinModo==='criar'?'Não consegui cadastrar. Tente de novo.':'Senha errada. Tente de novo.';pin='';desenharPin();}}}
function gradeProdutos(escolhido,acao){return '<div class="grade">'+PRODUTOS.map(p=>{const cs=projeto(p.id).contatos,b=cs.filter(noBloco).length,sel=escolhido===p.id;return '<button class="card '+p.classe+(sel?' escolhido':escolhido?' apagado':'')+'" data-acao="'+acao+'" data-id="'+p.id+'">'+(sel?'<span class="check">✓</span>':'')+'<strong>'+p.nome+'</strong><span>'+cs.length+' contatos</span><span>Bloco '+b+'/10</span></button>';}).join('')+'</div>';}
function topo(titulo){return '<div class="marca"><span class="logo-mini"></span><strong>ZAP <em>FULL</em></strong></div><h1 class="titulo">'+titulo+'</h1>';}
function render(){const aba=tela==='clientes'||tela==='objecoes'?'mais':tela;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('ativo',b.dataset.tela===aba));({contatos:telaContatos,bloco:telaBloco,remarketing:telaDirect,mensagens:telaMensagens,mais:telaMais,clientes:telaClientes,objecoes:telaObjecoes}[tela]||telaContatos)();window.scrollTo(0,0);}
function valores(id,campo){const v={};projeto(id).contatos.forEach(c=>{if(c[campo])v[String(c[campo]).trim()]=1;});return Object.keys(v).sort();}
function telaContatos(){let h=topo('Contatos')+gradeProdutos(produto,'produto');
 if(produto){const g=prod(produto).grad;
  h+='<div class="segmented">'+[['todos','Todos'],['segmento','Segmento'],['cidade','Cidade'],['situacao','Situação']].map(f=>'<button class="'+(filtroContatos===f[0]?'ativo':'')+'" style="'+(filtroContatos===f[0]?'background:'+g:'')+'" data-acao="filtro" data-id="'+f[0]+'">'+f[1]+'</button>').join('')+'</div>';
  if(filtroContatos==='segmento'||filtroContatos==='cidade')h+='<div class="chips">'+valores(produto,filtroContatos).map(v=>'<button class="chip'+(valorContatos===v?' ativo':'')+'" style="'+(valorContatos===v?'background:'+g+';color:#fff':'')+'" data-acao="valor" data-id="'+esc(v)+'">'+esc(v)+'</button>').join('')+'</div>';
  if(filtroContatos==='situacao')h+='<div class="chips">'+['Livre','Bloco','Respondeu','Direct'].map(v=>'<button class="chip'+(valorContatos===v?' ativo':'')+'" style="'+(valorContatos===v?'background:'+g+';color:#fff':'')+'" data-acao="valor" data-id="'+v+'">'+v+'</button>').join('')+'</div>';
  h+='<input id="busca" class="busca" placeholder="Buscar" value="'+esc(busca)+'">';
  h+='<button class="largo lima" data-acao="novo-contato">＋ Novo contato</button>';
  if(formContato)h+=formularioContato(editando>=0?projeto().contatos[editando]:{});
  const pronto=filtroContatos==='todos'||valorContatos;
  if(pronto){const lista=projeto().contatos.map((c,i)=>({c,i})).filter(({c})=>{
    if(busca&&norm(c.nome).indexOf(norm(busca))<0)return false;
    if(filtroContatos==='segmento')return norm(c.segmento)===norm(valorContatos);
    if(filtroContatos==='cidade')return norm(c.cidade)===norm(valorContatos);
    if(filtroContatos==='situacao')return situacao(c).indexOf(valorContatos)===0;
    return true;});
   h+=lista.map(({c,i})=>'<div class="contato"><span class="avatar" style="background:'+g+'">'+esc(iniciais(c.nome))+'</span><div class="contato-info"><strong>'+esc(c.nome||c.telefone)+'</strong><small>'+esc([c.cidade,c.segmento].filter(Boolean).join(' • '))+'</small><span class="selo">'+situacao(c)+'</span></div><div class="contato-acoes"><button class="zap" data-acao="zap-contato" data-id="'+i+'">WhatsApp</button><button class="ig" data-acao="ig-contato" data-id="'+i+'">Instagram</button><button class="editar" data-acao="editar" data-id="'+i+'">Editar</button></div></div>').join('')||'<p class="vazio">Nenhum contato</p>';}}
 $('tela').innerHTML=h;const b=$('busca');if(b)b.oninput=()=>{busca=b.value;const pos=b.selectionStart;telaContatos();const n=$('busca');n.focus();n.setSelectionRange(pos,pos);};}
function formularioContato(c){c=c||{};return '<form id="formContato" class="form">'
 +'<input name="nome" placeholder="Nome" value="'+esc(c.nome||'')+'" required>'
 +'<input name="telefone" placeholder="WhatsApp com DDD" inputmode="tel" value="'+esc(c.telefone||'')+'" required>'
 +'<input name="cidade" placeholder="Cidade" value="'+esc(c.cidade||'')+'">'
 +'<input name="segmento" placeholder="Segmento" value="'+esc(c.segmento||'')+'">'
 +'<input name="instagram" placeholder="Instagram @" value="'+esc(c.instagram||'')+'">'
 +'<button class="largo lima" type="submit">SALVAR</button>'
 +(editando>=0?'<button class="largo branco" type="button" data-acao="apagar-contato">Apagar contato</button>':'')+'</form>';}
function telefonesSorteados(){const s={};PRODUTOS.forEach(p=>projeto(p.id).contatos.forEach(c=>{if(c.sorteadoEm)s[digitos(c.telefone)]=1;}));return s;}
function livresDe(id){const sorteados=telefonesSorteados();return projeto(id).contatos.map((c,i)=>({c,i})).filter(({c})=>livre(c)&&digitos(c.telefone).length>=10&&!sorteados[digitos(c.telefone)]);}
function telaBloco(){let h=topo('Bloco');
 const bloco=blocoProduto?projeto(blocoProduto).contatos.map((c,i)=>({c,i})).filter(({c})=>noBloco(c)):[];
 if(blocoProduto&&bloco.length){const p=prod(blocoProduto),feitos=bloco.reduce((s,{c})=>s+(Number(c.etapa)||0),0),total=bloco.length*5;
  h+='<section class="hero" style="background:'+p.grad+'"><strong>'+p.nome+'</strong><span>Bloco '+bloco.length+'/10</span><div class="progresso"><i style="width:'+Math.round(feitos/total*100)+'%">'+'</i></div></section>';
  h+=bloco.map(({c,i})=>{const dia=(Number(c.etapa)||0)+1;return '<div class="bloco-card"><div class="contato sem-cartao"><span class="avatar" style="background:'+p.grad+'">'+esc(iniciais(c.nome))+'</span><div class="contato-info"><strong>'+esc(c.nome||c.telefone)+'</strong><small>Dia '+dia+' de 5</small><span class="bolinhas">'+[1,2,3,4,5].map(d=>'<i class="'+(d<=dia?'cheia':'')+'"></i>').join('')+'</span></div></div><button class="largo verde grande" data-acao="enviar" data-id="'+i+'">ENVIAR DIA '+dia+' NO WHATSAPP</button><div class="tres"><button data-acao="respondeu" data-id="'+i+'">Respondeu</button><button data-acao="fechou" data-id="'+i+'">Fechou</button><button data-acao="nao" data-id="'+i+'">Não quis</button></div></div>';}).join('');
  $('tela').innerHTML=h;return;}
 h+='<h2 class="passo">1 · Qual produto?</h2>'+gradeProdutos(blocoProduto,'produto-bloco');
 if(blocoProduto){const livres=livresDe(blocoProduto);
  h+='<h2 class="passo">2 · Como sortear?</h2><div class="chips">'
   +[['cidade','Por cidade'],['segmento','Por segmento'],['misturado','Misturado']].map(m=>'<button class="chip'+(modoBloco===m[0]?' ativo-lima':'')+'" data-acao="modo" data-id="'+m[0]+'">'+m[1]+' · '+livres.length+' livres</button>').join('')+'</div>';
  if(modoBloco==='cidade'||modoBloco==='segmento')h+='<div class="chips">'+valores(blocoProduto,modoBloco).map(v=>{const n=livres.filter(({c})=>norm(c[modoBloco])===norm(v)).length;return '<button class="chip'+(valorBloco===v?' ativo-lima':'')+'" data-acao="valor-bloco" data-id="'+esc(v)+'">'+esc(v)+' · '+n+'</button>';}).join('')+'</div>';
  if(modoBloco&&(modoBloco==='misturado'||valorBloco)){if(!dataBloco)dataBloco=hoje();
   h+='<h2 class="passo">3 · Quando começa?</h2><label class="data">Dia 1 <input type="date" id="dataBloco" value="'+dataBloco+'"></label><p class="ate">Até Dia 5 · '+maisDias(dataBloco,4)+'</p>'
   +'<button class="largo lima grande" data-acao="sortear">SORTEAR E MONTAR BLOCO DE 10</button>';}}
 $('tela').innerHTML=h;const d=$('dataBloco');if(d)d.onchange=()=>{dataBloco=d.value;telaBloco();};}
function telaDirect(){let h=topo('Remarketing')+gradeProdutos(produto,'produto');
 if(produto){const lista=projeto().contatos.map((c,i)=>({c,i})).filter(({c})=>terminou(c));
  h+=lista.map(({c,i})=>'<div class="direct-card"><span class="avatar laranja-bg">'+esc(iniciais(c.nome))+'</span><div class="contato-info"><strong>'+esc(c.nome||c.telefone)+'</strong><small>'+esc(c.instagram||'')+'</small></div><button class="direct-btn" data-acao="direct" data-id="'+i+'">DIRECT<br>COPIAR E ABRIR</button></div>').join('')||'<p class="vazio">Ninguém aqui ainda</p>';}
 $('tela').innerHTML=h;}
function telaMensagens(){let h=topo('Mensagens')+gradeProdutos(produto,'produto');
 if(produto){const ms=mensagens(produto);
  h+='<form id="formMensagens"><h2 class="passo">Funil WhatsApp</h2>'
  +ms.map((m,d)=>'<details class="expansivel"><summary>Dia '+(d+1)+'</summary><textarea name="dia'+d+'" rows="4">'+esc(m)+'</textarea></details>').join('')
  +'<details class="expansivel"><summary>Remarketing Direct</summary><textarea name="direct" rows="4">'+esc(msgDirect(produto))+'</textarea></details>'
  +'<button class="largo lima grande" type="submit">SALVAR</button></form>';}
 $('tela').innerHTML=h;}
function telaClientes(){if(!raiz.clientes)raiz.clientes={};if(!raiz.clientes.neolpro)raiz.clientes.neolpro={clientes:[],mensagens:[]};const lista=raiz.clientes.neolpro.clientes||[];
 let h=topo('Meus Clientes')+'<button class="largo lima grande" data-acao="sincronizar">↻ SINCRONIZAR NEOL PRO</button>';
 h+=lista.map((c,i)=>'<div class="contato"><span class="avatar rosa">'+esc(iniciais(c.nome||c.handle))+'</span><div class="contato-info"><strong>'+esc(c.nome||c.handle||c.telefone)+'</strong><small>'+esc(c.handle||c.telefone||'')+'</small></div><div class="contato-acoes">'+(c.telefone?'<button class="zap" data-acao="cliente-zap" data-id="'+i+'">WhatsApp</button>':'')+(c.handle?'<button class="ig" data-acao="cliente-ig" data-id="'+i+'">Instagram</button>':'')+'</div></div>').join('')||'<p class="vazio">Nenhum cliente ainda</p>';
 $('tela').innerHTML=h;}
function telaObjecoes(){let h=topo('Objeções')+gradeProdutos(produto,'produto');
 if(produto){h+='<form id="formObjecao" class="form"><input name="objecao" placeholder="Objeção" required><textarea name="resposta" rows="3" placeholder="Resposta" required></textarea><button class="largo lima" type="submit">SALVAR</button></form>';
  h+=projeto().objecoes.map((o,i)=>'<div class="bloco-card"><strong>'+esc(o.objecao)+'</strong><p>'+esc(o.resposta)+'</p><button class="largo branco" data-acao="copiar-objecao" data-id="'+i+'">Copiar resposta</button></div>').join('');}
 $('tela').innerHTML=h;}
function telaMais(){$('tela').innerHTML=topo('Mais')
 +'<button class="largo branco" data-acao="ir" data-id="objecoes">💬 Objeções</button>'
 +'<button class="largo branco" data-acao="ir" data-id="clientes">👥 Clientes</button>'
 +'<h2 class="passo">Conta</h2>'
 +'<button class="largo branco" data-acao="lembrete">⏰ Lembrete 6h · '+(raiz.lembrete6h?'ligado':'desligado')+'</button>'
 +'<button class="largo branco" data-acao="trocar-senha">Trocar senha</button>'
 +'<button class="largo branco" data-acao="sair">Sair</button>';}
async function sincronizar(){const b=document.querySelector('[data-acao="sincronizar"]');if(b)b.textContent='SINCRONIZANDO…';
 try{const r=await fetch(CFG.supabaseUrl+'/functions/v1/sincronizar-neolpro',{method:'POST',headers:{apikey:CFG.supabaseKey,Authorization:'Bearer '+CFG.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify({token})});if(!r.ok)throw new Error('sync');await carregar();}catch(e){alert('Não consegui sincronizar agora.');}render();}
document.addEventListener('click',async ev=>{
 const nav=ev.target.closest('nav button');if(nav){tela=nav.dataset.tela;render();return;}
 const b=ev.target.closest('[data-acao]');if(!b)return;const a=b.dataset.acao,id=b.dataset.id;
 if(a==='produto'){produto=id;valorContatos='';render();}
 else if(a==='produto-bloco'){blocoProduto=id;modoBloco='';valorBloco='';render();}
 else if(a==='ir'){tela=id;render();}
 else if(a==='filtro'){filtroContatos=id;valorContatos='';render();}
 else if(a==='valor'){valorContatos=id;render();}
 else if(a==='modo'){modoBloco=id;valorBloco='';render();}
 else if(a==='valor-bloco'){valorBloco=id;render();}
 else if(a==='novo-contato'){editando=-1;formContato=true;render();}
 else if(a==='editar'){editando=Number(id);formContato=true;render();}
 else if(a==='apagar-contato'){if(confirm('Apagar este contato?')){projeto().contatos.splice(editando,1);editando=-1;formContato=false;salvar();render();}}
 else if(a==='zap-contato'){const c=projeto().contatos[Number(id)];window.open('https://wa.me/'+digitos(c.telefone),'_blank');}
 else if(a==='ig-contato'){const c=projeto().contatos[Number(id)],u=String(c.instagram||'').replace(/^@/,'').trim();window.open(u?'https://www.instagram.com/'+encodeURIComponent(u)+'/':'https://www.instagram.com/direct/inbox/','_blank');}
 else if(a==='sortear'){let lista=livresDe(blocoProduto);if(modoBloco!=='misturado')lista=lista.filter(({c})=>norm(c[modoBloco])===norm(valorBloco));
  for(let k=lista.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[lista[k],lista[j]]=[lista[j],lista[k]];}
  const agora=new Date().toISOString();lista.slice(0,10).forEach(({c})=>{c.sorteadoEm=agora;c.bloco=dataBloco||hoje();});salvar();render();}
 else if(a==='enviar'){const c=projeto(blocoProduto).contatos[Number(id)],dia=Number(c.etapa)||0;
  window.open('https://wa.me/'+digitos(c.telefone)+'?text='+encodeURIComponent(comNome(mensagens(blocoProduto)[dia],c)),'_blank');c.etapa=dia+1;salvar();render();}
 else if(a==='respondeu'||a==='fechou'||a==='nao'){projeto(blocoProduto).contatos[Number(id)].situacao=a;salvar();render();}
 else if(a==='direct'){const c=projeto().contatos[Number(id)];try{await navigator.clipboard.writeText(comNome(msgDirect(produto),c));}catch(e){}
  const u=String(c.instagram||'').replace(/^@/,'').trim();window.open(u?'https://ig.me/m/'+encodeURIComponent(u):'https://www.instagram.com/direct/inbox/','_blank');c.directEm=new Date().toISOString();salvar();render();}
 else if(a==='sincronizar')sincronizar();
 else if(a==='cliente-zap'){const c=raiz.clientes.neolpro.clientes[Number(id)];window.open('https://wa.me/'+digitos(c.telefone),'_blank');}
 else if(a==='cliente-ig'){const c=raiz.clientes.neolpro.clientes[Number(id)];window.open('https://ig.me/m/'+encodeURIComponent(String(c.handle||'').replace(/^@/,'')) ,'_blank');}
 else if(a==='copiar-objecao'){await navigator.clipboard.writeText(projeto().objecoes[Number(id)].resposta||'');b.textContent='Copiado ✓';}
 else if(a==='lembrete'){raiz.lembrete6h=!raiz.lembrete6h;salvar();render();}
 else if(a==='trocar-senha'){const atual=prompt('Senha atual (6 números)');if(!atual)return;const nova=prompt('Nova senha (6 números)');if(!nova||nova.length!==6)return;
  try{await rpc('zap_trocar_senha',{p_token:token,p_atual:await hashPin(atual),p_nova:await hashPin(nova)});localStorage.setItem('zapfull-hash',await hashPin(nova));alert('Senha trocada ✓');}catch(e){alert('Não consegui trocar. Confira a senha atual.');}}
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
