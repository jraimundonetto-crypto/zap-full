/* Zap Full - Novo formato (aditivo, nao altera PIN/dados/sync existentes)
   Banco de contatos produto/cidade/segmento; bloco unico de 10 pessoas/semana;
   funil WhatsApp Dia 1-5 com mensagens editaveis atuais (wa.me manual, marca etapa);
   sorteado nunca repete o numero; remarketing Direct manual p/ quem terminou sem responder.
   Lembrete das 6h fica no chat do Muse, nao no app. Meus Clientes/NeolPro: sem mudanca. */
(function(){'use strict';
if(window.__zapNovoFormato)return;window.__zapNovoFormato='v3';
var PRODUTOS=['Neol Pro','Lojas Show','Palestras'];
var F={produto:'',cidade:'',segmento:''};
var painelProjeto=null;var painelEstado=null;
function esc2(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function digitos(s){return String(s||'').replace(/\D/g,'');}
function norm(s){return String(s||'').trim().toLowerCase();}
function produtoPadrao(){try{var id=(typeof projetoAtual==='string')?projetoAtual:(((typeof projetoAtual==='string')?projetoAtual:(projetoAtual&&projetoAtual.id)));if(id==='neolpro')return'Neol Pro';if(id==='lojas'||id==='show')return'Lojas Show';if(id==='palestras')return'Palestras';}catch(e){}return'';}
function produtoDe(c){return c.produto||produtoPadrao();}
function inicioSemana(){var d=new Date();d.setHours(0,0,0,0);var dia=(d.getDay()+6)%7;d.setDate(d.getDate()-dia);return d;}
function telefonesSorteados(){var set={};try{Object.keys(raiz.projetos||{}).forEach(function(k){var p=raiz.projetos[k];(p&&p.contatos||[]).forEach(function(c){if(c&&c.sorteadoEm)set[digitos(c.telefone)]=1;});});}catch(e){}return set;}
function salvarTudo(){try{salvar();}catch(e){}try{render();}catch(e){}renderPanel();}
function valores(campo){var v={};estado.contatos.forEach(function(c){if(c[campo])v[String(c[campo]).trim()]=1;});return Object.keys(v).sort();}
function combina(c){if(F.produto&&norm(produtoDe(c))!==norm(F.produto))return false;if(F.cidade&&norm(c.cidade)!==norm(F.cidade))return false;if(F.segmento&&norm(c.segmento)!==norm(F.segmento))return false;return true;}
function elegiveis(){var sorteados=telefonesSorteados();var out=[];estado.contatos.forEach(function(c,i){var tel=digitos(c.telefone);if(!c.sorteadoEm&&(Number(c.etapa)||0)===0&&(!c.situacao||c.situacao==='aguardando')&&tel.length>=10&&!sorteados[tel]&&combina(c))out.push(i);});return out;}
function blocoAtivo(){var out=[];estado.contatos.forEach(function(c,i){if(c.sorteadoEm&&(Number(c.etapa)||0)<5&&(!c.situacao||c.situacao==='aguardando'))out.push(i);});return out;}
function terminadosSemResponder(){var out=[];estado.contatos.forEach(function(c,i){if((Number(c.etapa)||0)>=5&&(!c.situacao||c.situacao==='aguardando')&&!c.directEm)out.push(i);});return out;}
function sorteadosNaSemana(){var ini=inicioSemana().getTime();var n=0;estado.contatos.forEach(function(c){if(c.sorteadoEm&&new Date(c.sorteadoEm).getTime()>=ini)n++;});return n;}
function opcoes(lista,atual,todos){var h='<option value="">'+esc2(todos)+'</option>';lista.forEach(function(v){h+='<option value="'+esc2(v)+'"'+(v===atual?' selected':'')+'>'+esc2(v)+'</option>';});return h;}
function selo(c){var p=[];if(produtoDe(c))p.push(produtoDe(c));if(c.cidade)p.push(c.cidade);if(c.segmento)p.push(c.segmento);return p.length?' <small style="opacity:.75">('+esc2(p.join(' · '))+')</small>':'';}
function renderPanel(){
var aba=document.getElementById('aba-contatos');if(!aba||typeof estado==='undefined'||!estado||!Array.isArray(estado.contatos))return;
try{painelProjeto=((typeof projetoAtual==='string')?projetoAtual:(projetoAtual&&projetoAtual.id));}catch(e){}
painelEstado=estado;var painel=document.getElementById('nf-painel');
if(!painel){painel=document.createElement('section');painel.id='nf-painel';aba.insertBefore(painel,aba.firstChild);}
var eleg=elegiveis(),bloco=blocoAtivo(),term=terminadosSemResponder(),semana=sorteadosNaSemana();
var vagas=Math.max(0,10-semana);
var h='<style>#nf-painel .nf-in{width:100%;box-sizing:border-box;padding:9px;border-radius:10px;border:1px solid #2b5c3d;background:#07130c;color:#eafff1;margin:3px 0 8px}#nf-painel button{padding:9px 12px;border-radius:10px;border:0;font-weight:700;cursor:pointer}#nf-painel .nf-verde{background:#25D366;color:#04150a}#nf-painel .nf-claro{background:#123524;color:#eafff1}#nf-painel .nf-linha{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid #1d4029}#nf-painel label{font-size:12px;opacity:.85}</style>';
h+='<div style="background:#0b1f14;border:1px solid #25D366;border-radius:16px;padding:14px;margin:12px 0;color:#eafff1">';
h+='<h3 style="margin:0 0 4px">⚡ Novo formato — bloco da semana</h3>';
h+='<p style="margin:0 0 10px;opacity:.9">Bloco único de <b>10 pessoas</b>, funil WhatsApp <b>Dia 1–5</b> com as mensagens editáveis atuais. Sorteado <b>nunca repete</b> o número. Lembrete das 6h fica no chat do Muse.</p>';
h+='<p style="margin:0 0 10px">Banco: <b>'+estado.contatos.length+'</b> · Elegíveis (nunca sorteados): <b>'+eleg.length+'</b> · Sorteados nesta semana: <b>'+semana+'/10</b> · No funil agora: <b>'+bloco.length+'</b> · Terminou sem responder: <b>'+term.length+'</b></p>';
h+='<label>Produto</label><select class="nf-in" data-nf-filtro="produto">'+opcoes(PRODUTOS,F.produto,'Todos os produtos')+'</select>';
h+='<label>Cidade</label><select class="nf-in" data-nf-filtro="cidade">'+opcoes(valores('cidade'),F.cidade,'Todas as cidades')+'</select>';
h+='<label>Segmento</label><select class="nf-in" data-nf-filtro="segmento">'+opcoes(valores('segmento'),F.segmento,'Todos os segmentos')+'</select>';
h+='<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="nf-verde" data-nf="sortear" '+(vagas===0||eleg.length===0?'disabled style="opacity:.5"':'')+'>🎲 Sortear bloco ('+Math.min(vagas,eleg.length)+' de '+vagas+' vagas)</button>';
h+='<button class="nf-claro" data-nf="atualizar">Atualizar painel</button></div>';
if(vagas===0)h+='<p>✅ Bloco desta semana já sorteado (10/10). Novo sorteio só na próxima semana.</p>';
else if(eleg.length===0)h+='<p>Nenhum contato elegível com esses filtros. Classifique contatos no banco abaixo ou ajuste produto/cidade/segmento.</p>';
h+='<h4 style="margin:14px 0 2px">Bloco no funil (Dia 1–5)</h4>';
if(!bloco.length)h+='<p style="opacity:.85">Ninguém no funil agora. Sorteie o bloco da semana.</p>';
bloco.forEach(function(i){var c=estado.contatos[i];var dia=Math.min(5,(Number(c.etapa)||0)+1);
h+='<div class="nf-linha"><span><b>'+esc2(c.nome||c.telefone)+'</b>'+selo(c)+'<br><small>Dia '+dia+' de 5 · '+esc2(c.telefone)+'</small></span><span style="display:flex;gap:6px"><button class="nf-verde" data-nf="enviar" data-i="'+i+'">WhatsApp Dia '+dia+'</button><button class="nf-claro" data-nf="respondeu" data-i="'+i+'">Respondeu</button></span></div>';});
h+='<details style="margin-top:14px"><summary><b>Banco de contatos — classificar produto/cidade/segmento</b> (primeiros 15 elegíveis)</summary>';
eleg.slice(0,15).forEach(function(i){var c=estado.contatos[i];
h+='<div style="border-top:1px solid #1d4029;padding:8px 0"><b>'+esc2(c.nome||c.telefone)+'</b> <small>'+esc2(c.telefone)+'</small>';
h+='<label>Produto</label><select class="nf-in" data-nf-campo="produto" data-i="'+i+'">'+opcoes(PRODUTOS,produtoDe(c),'Produto do projeto')+'</select>';
h+='<label>Cidade</label><input class="nf-in" data-nf-campo="cidade" data-i="'+i+'" value="'+esc2(c.cidade||'')+'" placeholder="Cidade">';
h+='<label>Segmento</label><input class="nf-in" data-nf-campo="segmento" data-i="'+i+'" value="'+esc2(c.segmento||'')+'" placeholder="Segmento">';
h+='<label>Instagram (para remarketing Direct)</label><input class="nf-in" data-nf-campo="instagram" data-i="'+i+'" value="'+esc2(c.instagram||'')+'" placeholder="@usuario"></div>';});
if(!eleg.length)h+='<p style="opacity:.85">Sem elegíveis para classificar com os filtros atuais.</p>';
h+='</details>';
var msgDirect=estado.remarketingDirect||'Olá {nome}! Te chamei no WhatsApp esses dias e, como não tive retorno, passei aqui no Direct. Posso te mostrar rapidinho como funciona?';
h+='<details style="margin-top:14px"'+(term.length?' open':'')+'><summary><b>Remarketing Direct</b> — terminou o funil sem responder ('+term.length+')</summary>';
h+='<label>Mensagem editável do Direct (use {nome})</label><textarea class="nf-in" id="nf-msg-direct" rows="3">'+esc2(msgDirect)+'</textarea>';
h+='<button class="nf-claro" data-nf="salvar-direct">Salvar mensagem do Direct</button>';
term.forEach(function(i){var c=estado.contatos[i];
h+='<div class="nf-linha"><span><b>'+esc2(c.nome||c.telefone)+'</b>'+selo(c)+'<br><small>'+esc2(c.instagram||'sem Instagram cadastrado')+'</small></span><span style="display:flex;gap:6px;flex-wrap:wrap"><button class="nf-verde" data-nf="copiar-direct" data-i="'+i+'">Copiar mensagem</button><button class="nf-claro" data-nf="abrir-direct" data-i="'+i+'">Abrir Instagram</button><button class="nf-claro" data-nf="feito-direct" data-i="'+i+'">Direct feito</button></span></div>';
h+='<label>Instagram</label><input class="nf-in" data-nf-campo="instagram" data-i="'+i+'" value="'+esc2(c.instagram||'')+'" placeholder="@usuario">';});
if(!term.length)h+='<p style="opacity:.85">Ninguém terminou o Dia 5 sem responder ainda.</p>';
h+='</details></div>';
painel.innerHTML=h;
}
function msgDirectPara(c){var base=estado.remarketingDirect||'Olá {nome}! Te chamei no WhatsApp esses dias e, como não tive retorno, passei aqui no Direct. Posso te mostrar rapidinho como funciona?';var nome=String(c.nome||'').trim().split(/\s+/)[0]||'';return base.split('{nome}').join(nome);}
document.addEventListener('click',function(ev){
var b=ev.target&&ev.target.closest?ev.target.closest('[data-nf]'):null;if(!b)return;
var acao=b.getAttribute('data-nf'),i=Number(b.getAttribute('data-i'));
try{
if(acao==='atualizar'){renderPanel();}
else if(acao==='sortear'){
var vagas=Math.max(0,10-sorteadosNaSemana());var eleg=elegiveis();
if(!vagas||!eleg.length)return;
for(var k=eleg.length-1;k>0;k--){var j=Math.floor(Math.random()*(k+1));var t=eleg[k];eleg[k]=eleg[j];eleg[j]=t;}
var agora=new Date().toISOString();
eleg.slice(0,vagas).forEach(function(idx){var c=estado.contatos[idx];c.sorteadoEm=agora;c.bloco=agora.slice(0,10);if(F.produto)c.produto=F.produto;else if(!c.produto)c.produto=produtoPadrao();});
salvarTudo();alert('Bloco sorteado: '+Math.min(vagas,eleg.length)+' pessoa(s). Sorteado marcado e nunca repete o número.');
}
else if(acao==='enviar'){if(typeof enviar==='function')enviar(i);setTimeout(renderPanel,900);}
else if(acao==='respondeu'){estado.contatos[i].situacao='respondeu';salvarTudo();}
else if(acao==='salvar-direct'){var ta=document.getElementById('nf-msg-direct');estado.remarketingDirect=ta?ta.value:'';salvarTudo();}
else if(acao==='copiar-direct'){var txt=msgDirectPara(estado.contatos[i]);if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){alert('Mensagem do Direct copiada.');});else prompt('Copie a mensagem do Direct:',txt);}
else if(acao==='abrir-direct'){var u=String(estado.contatos[i].instagram||'').replace(/^@/,'').trim();window.open(u?'https://www.instagram.com/'+encodeURIComponent(u)+'/':'https://www.instagram.com/direct/inbox/','_blank');}
else if(acao==='feito-direct'){estado.contatos[i].directEm=new Date().toISOString();salvarTudo();}
}catch(e){}
});
document.addEventListener('change',function(ev){
var el=ev.target;if(!el||!el.getAttribute)return;
var filtro=el.getAttribute('data-nf-filtro');
if(filtro){F[filtro]=el.value;renderPanel();return;}
var campo=el.getAttribute('data-nf-campo');
if(campo){var i=Number(el.getAttribute('data-i'));if(estado.contatos[i]){estado.contatos[i][campo]=String(el.value||'').trim();try{salvar();}catch(e){}renderPanel();}}
});
function seloLogin(){
var login=document.getElementById('login');
if(login&&!document.getElementById('nf-badge')){
var d=document.createElement('p');d.id='nf-badge';
d.textContent='⚡ Novo formato: bloco 10/semana · funil WhatsApp Dia 1–5 · remarketing Direct';
d.style.cssText='text-align:center;color:#25D366;font-weight:700;padding:0 16px';
login.appendChild(d);
}
}
function statsHome(){var s={banco:0,semana:0,funil:0,direct:0};try{var ini=inicioSemana().getTime();Object.keys(raiz.projetos||{}).forEach(function(k){var p=raiz.projetos[k];(p&&p.contatos||[]).forEach(function(c){s.banco++;if(c.sorteadoEm&&new Date(c.sorteadoEm).getTime()>=ini)s.semana++;if(c.sorteadoEm&&(Number(c.etapa)||0)<5&&(!c.situacao||c.situacao==='aguardando'))s.funil++;if((Number(c.etapa)||0)>=5&&(!c.situacao||c.situacao==='aguardando')&&!c.directEm)s.direct++;});});}catch(e){}return s;} function abrirArea(rotulo){var lista=document.getElementById('listaProjetos');if(!lista)return;var botoes=lista.querySelectorAll('button');for(var i=0;i<botoes.length;i++){if(botoes[i].textContent.indexOf(rotulo)>=0){botoes[i].click();return;}}} document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('[data-nf-home]'):null;if(!b)return;abrirArea(b.getAttribute('data-nf-home'));}); function aplicarTelaInicial(){try{document.body.style.background='#e9f9ef';document.body.style.color='#07130c';var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute('content','#25D366');document.querySelectorAll('.central').forEach(function(el){el.textContent='NOVO FORMATO • BLOCO 10/SEMANA';el.style.color='#067a37';});['login','escolhaAcesso','inicio'].forEach(function(id){var el=document.getElementById(id);if(el){el.style.background='#ffffff';el.style.color='#07130c';el.style.border='2px solid #25D366';el.style.borderRadius='24px';}});var inicio=document.getElementById('inicio');var lista=document.getElementById('listaProjetos');if(!inicio||!lista)return;var s=statsHome();var stats='Banco de contatos: '+s.banco+' • Sorteados nesta semana: '+s.semana+'/10 • No funil Dia 1–5: '+s.funil+' • Remarketing Direct pendente: '+s.direct;var home=document.getElementById('nf-home');if(!home){home=document.createElement('section');home.id='nf-home';home.innerHTML='<style>#nf-home button{display:block;width:100%;margin:8px 0;padding:16px;border:0;border-radius:16px;background:#25D366;color:#04150a;font-size:17px;font-weight:800;cursor:pointer}#nf-home .nf-sec{background:#e9f9ef;border:2px solid #25D366}</style><div style="text-align:center;padding:6px 2px 2px"><svg viewBox="0 0 512 512" width="92" height="92"><rect width="512" height="512" rx="112" fill="#25D366"/><polygon points="315,72 165,300 245,300 205,440 365,205 278,205" fill="#000000"/></svg><h2 style="margin:6px 0 2px;font-size:30px">Novo formato</h2><p style="margin:0 0 10px;font-weight:700;color:#067a37">Bloco único de 10 pessoas por semana<br>Funil WhatsApp Dia 1–5</p><p id="nf-home-stats" style="background:#e9f9ef;border-radius:14px;padding:12px;font-weight:700"></p><button data-nf-home="Neol Pro">🎲 Bloco da semana — sortear / enviar Dia 1–5</button><button class="nf-sec" data-nf-home="Neol Pro">🗂️ Banco de contatos — produto • cidade • segmento</button><button class="nf-sec" data-nf-home="Instagram">📩 Remarketing Direct — terminou sem responder</button><button class="nf-sec" data-nf-home="Meus Clientes">👥 Meus Clientes — sync Neol Pro</button><p style="font-weight:700">Sorteado nunca repete o número.<br>Lembrete das 6h no chat do Muse.</p><p><button class="nf-sec" data-nf-home="Neol Pro">Neol Pro</button><button class="nf-sec" data-nf-home="Lojas">Lojas Show</button><button class="nf-sec" data-nf-home="Palestras">Palestras</button></p></div>';inicio.insertBefore(home,lista);var det=document.createElement('details');det.id='nf-areas';det.innerHTML='<summary style="font-weight:800;padding:14px;cursor:pointer">Produtos e áreas</summary>';lista.parentNode.insertBefore(det,lista);det.appendChild(lista);}var st=document.getElementById('nf-home-stats');if(st&&st.textContent!==stats)st.textContent=stats;}catch(e){}} setInterval(function(){
try{aplicarTelaInicial();seloLogin();
var app=document.getElementById('app');
if(app&&!app.classList.contains('oculto')&&typeof estado!=='undefined'&&estado&&Array.isArray(estado.contatos)){
if(!document.getElementById('nf-painel')||painelEstado!==estado||painelProjeto!==(((typeof projetoAtual==='string')?projetoAtual:(projetoAtual&&projetoAtual.id))))renderPanel();
}
}catch(e){}
},700);
})();
