/* Numit Profit Calculator · interface
   Página única. Os dados ficam só no navegador (localStorage); a médica pode salvar e abrir uma cópia em arquivo. */
(function () {
  const M = window.Motor;
  const CHAVE = 'numit-profit-v1';
  const UNIDADES = ['Facial', 'Corporal', 'Capilar', 'Dermatologia clínica', 'Estética', 'Tecnologias faciais', 'Tecnologias corporais', 'Outros'];
  const FIXOS = ['Aluguel', 'Condomínio', 'Energia', 'Água', 'Internet', 'Sistemas', 'Salários administrativos', 'Encargos trabalhistas',
    'Pró-labore', 'Contabilidade', 'Marketing recorrente', 'Limpeza', 'Manutenção', 'Outros custos fixos'];
  const VIEWS = [['painel', 'Painel'], ['clinica', 'Minha clínica'], ['itens', 'Procedimentos'], ['preco', 'Quanto cobrar'],
    ['desconto', 'Posso dar desconto?'], ['pagamento', 'PIX ou parcelado?'], ['campanha', 'A campanha vale?']];

  // ------------------------------------------------------------ estado
  function vazio() {
    const taxas = {};
    M.MODALIDADES.forEach(([m]) => { taxas[m] = m === 'PIX' || m === 'Dinheiro' ? { taxa: 0, antec: 0 } : { taxa: null, antec: null }; });
    return {
      v: 1, exemplo: false,
      clinica: { nome: '', responsavel: '', horas: null, fixos: FIXOS.map(nome => ({ nome, valor: null })), imposto: null, comissao: null, outras: null,
        taxas, parcPersonalizado: 8, modRef: 'Crédito à vista', antecRef: false, mmin: null, mideal: null, mres: null, rateio: true, diasInsumo: 180 },
      insumos: [], itens: [], campanhas: [],
      sim: { item: null, precoTeste: null, aumento: null, desconto: null, descontoRS: null, vendas: 10, campanha: null, comparar: 'Crédito em 10 parcelas', pagDesc: {}, pagAntec: {} },
      ui: { view: 'painel', editando: null, insumos: false },
    };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { S = null; }
  if (!S || S.v !== 1) S = vazio();
  S.ui = Object.assign({ view: 'painel', editando: null, insumos: false }, S.ui || {});
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) { /* sem armazenamento: segue funcionando nesta sessão */ } }

  // ------------------------------------------------------------ utilidades
  const ok = x => typeof x === 'number' && isFinite(x);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const brl = x => (ok(x) ? fBRL.format(x).replace(/ /g, ' ') : '-');
  const pct = (x, c = 1) => (ok(x) ? (x * 100).toFixed(c).replace('.', ',') + '%' : '-');
  const num = (x, c = 0) => (ok(x) ? x.toLocaleString('pt-BR', { maximumFractionDigits: c }) : '-');
  const uid = () => Math.random().toString(36).slice(2, 9);
  function parse(txt) {
    let s = String(txt || '').replace(/R\$|%|\s/g, '');
    if (!s) return null;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const v = Number(s);
    return isFinite(v) ? v : null;
  }
  const mostrar = (v, tipo) => (!ok(v) ? '' : String(+(tipo === 'pct' ? (v * 100).toFixed(4) : v.toFixed(4))).replace('.', ','));
  function getP(path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), S); }
  function setP(path, val) {
    const ks = path.split('.'); let o = S;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = val;
  }
  const item = id => S.itens.find(i => i.id === id);
  const pill = st => `<span class="pill n-${st.nivel}">${esc(st.texto)}</span>`;
  function toast(t) { const el = document.querySelector('.toast'); if (!el) return; el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 2200); }

  // campos
  function campo(rot, path, tipo = 'brl', dica = '', extra = '') {
    const v = getP(path);
    const pre = tipo === 'brl' ? '<span class="pre">R$</span>' : '';
    const suf = tipo === 'pct' ? '<span class="suf">%</span>' : tipo === 'min' ? '<span class="suf">min</span>' : tipo === 'h' ? '<span class="suf">h</span>' : '';
    const val = tipo === 'txt' ? esc(v || '') : mostrar(v, tipo);
    return `<label class="campo">${rot ? `<span>${rot}</span>` : ''}<div class="inp ${tipo}">${pre}<input data-path="${path}" data-tipo="${tipo}" value="${val}" inputmode="${tipo === 'txt' ? 'text' : 'decimal'}" ${extra}>${suf}</div>${dica ? `<small>${dica}</small>` : ''}</label>`;
  }
  function inpT(path, tipo = 'brl', ph = '') {
    const v = getP(path);
    const pre = tipo === 'brl' ? '<span class="pre">R$</span>' : '';
    const suf = tipo === 'pct' ? '<span class="suf">%</span>' : '';
    return `<div class="inp ${tipo}">${pre}<input data-path="${path}" data-tipo="${tipo}" value="${tipo === 'txt' ? esc(v || '') : mostrar(v, tipo)}" placeholder="${esc(ph)}" inputmode="${tipo === 'txt' ? 'text' : 'decimal'}">${suf}</div>`;
  }
  function sel(path, opcoes, vazioTxt, refazer = true) {
    const v = getP(path);
    const op = (vazioTxt ? `<option value="">${esc(vazioTxt)}</option>` : '') + opcoes.map(([val, txt]) => `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(txt)}</option>`).join('');
    return `<select data-path="${path}" data-tipo="sel" ${refazer ? 'data-refazer="1"' : ''}>${op}</select>`;
  }
  const opItens = () => S.itens.filter(i => i.nome).map(i => [i.id, (i.tipo === 'prot' ? 'Protocolo · ' : '') + i.nome]);
  const opProcs = () => S.itens.filter(i => i.tipo === 'proc' && i.nome).map(i => [i.id, i.nome]);

  // ------------------------------------------------------------ painel
  function vPainel() {
    const c = S.clinica, temClinica = M.custoFixoTotal(c) > 0 && M.margensOk(c), temItens = S.itens.some(i => i.nome && i.preco > 0);
    if (!temClinica && !temItens) {
      return `<section class="hero"><p class="kick">Numit Profit Calculator</p>
        <h1>Antes de vender mais,<br><em>descubra quanto você ganha em cada venda.</em></h1>
        <p class="lead">Faturar mais não significa ganhar mais. Em três passos você descobre o preço que protege sua margem, o desconto que cabe e se uma campanha vale a pena.</p>
        <div class="acoes"><button class="btn" data-act="ir" data-v="clinica">Começar pela minha clínica</button>
        <button class="btn sec" data-act="exemplo">Explorar com um exemplo</button></div></section>
        ${passos(temClinica, temItens)}
        <p class="nota">Seus dados ficam só neste navegador. Ninguém da Numit tem acesso a eles. Use "Salvar cópia" para guardar um arquivo e abrir em outro computador.</p>`;
    }
    const lista = S.itens.filter(i => i.nome && i.preco > 0).map(i => ({ i, a: M.analisar(i, S) }));
    const comM = lista.filter(x => ok(x.a.pct));
    const media = comM.length ? comM.reduce((s, x) => s + x.a.pct, 0) / comM.length : null;
    const abaixo = comM.filter(x => x.a.pct < c.mmin).length;
    const neg = comM.filter(x => x.a.mc <= 0).length;
    const precoBaixo = comM.filter(x => ok(x.a.precoMinimo) && x.i.preco < x.a.precoMinimo).length;
    const camps = S.campanhas.map(k => M.campanha(k, S));
    const resCamp = camps.reduce((s, k) => s + k.res, 0);
    const atencao = lista.map(x => ({ ...x, pts: pontos(x) })).filter(x => x.pts.length);
    const maxPct = Math.max(0.6, c.mideal || 0, ...comM.map(x => x.a.pct || 0));
    const barras = comM.sort((a, b) => a.a.pct - b.a.pct).map(x => {
      const w = Math.max(0, Math.min(100, x.a.pct / maxPct * 100));
      return `<div class="bar"><span>${esc(x.i.nome)}</span><div class="tr"><div class="fl n-${x.a.status.nivel}" style="width:${w}%"></div>
        ${ok(c.mmin) ? `<div class="mk" style="left:${c.mmin / maxPct * 100}%"></div>` : ''}${ok(x.a.mideal) ? `<div class="mk i" style="left:${x.a.mideal / maxPct * 100}%"></div>` : ''}</div><b class="r">${pct(x.a.pct)}</b></div>`;
    }).join('');
    return `<p class="kick">Painel</p><h1>${esc(c.nome || 'Sua clínica')} <em>em números</em></h1>
      <p class="lead">Os números que pedem decisão agora. Tudo aqui é cálculo sobre o que você cadastrou, não resultado realizado.</p>
      ${!M.margensOk(c) ? `<div class="veredito n-atencao">Defina sua margem mínima e sua margem ideal em Minha clínica para a ferramenta classificar cada preço. <button class="lnk" data-act="ir" data-v="clinica">Definir agora</button></div>` : ''}
      <div class="g4" style="margin-bottom:18px">
        ${kpi('Procedimentos e protocolos', num(lista.length))}
        ${kpi('Margem média simples', pct(media), 'média sem considerar o volume vendido')}
        ${kpi('Abaixo da margem mínima', M.margensOk(c) ? num(abaixo) : '-', neg ? `${neg} com prejuízo por venda` : '', abaixo > 0)}
        ${kpi('Resultado previsto nas campanhas', brl(resCamp), `${S.campanhas.length} campanha(s) simulada(s)`, resCamp < 0, true)}
      </div>
      <div class="duas"><div>
        <div class="card"><h2>O que pede decisão agora</h2><p class="nota">Itens com algum ponto de atenção. Comece pelo primeiro.</p>
        ${atencao.length ? `<div class="tbl"><table><tr><th>Item</th><th>O que acontece</th><th class="r">Margem</th><th></th></tr>
          ${atencao.map(x => `<tr><td><b>${esc(x.i.nome)}</b></td><td>${x.pts.map(esc).join('<br>')}</td><td class="r">${pct(x.a.pct)}</td>
          <td class="r"><button class="lnk" data-act="simular" data-id="${x.i.id}">Ver preço</button></td></tr>`).join('')}</table></div>`
          : `<p class="mut" style="margin-top:12px">Nenhum ponto de atenção. Seus preços cobrem a margem que você definiu.</p>`}</div>
        <div class="card"><h2>Margem de contribuição por item</h2>
          ${barras || '<p class="mut">Cadastre procedimentos com preço e custo para ver o gráfico.</p>'}
          <div class="leg"><span><i style="background:var(--vp)"></i>Linha escura: margem mínima</span><span><i style="background:#687565"></i>Linha verde: margem ideal</span></div></div>
      </div><div class="fixo">${passos(temClinica, temItens, true)}
        <div class="card"><h3>Precisa de outra conta?</h3>
        <div class="acoes" style="flex-direction:column;align-items:stretch">
          <button class="btn sec" data-act="ir" data-v="preco">Quanto devo cobrar?</button>
          <button class="btn sec" data-act="ir" data-v="desconto">Posso dar esse desconto?</button>
          <button class="btn sec" data-act="ir" data-v="pagamento">PIX ou parcelado?</button>
          <button class="btn sec" data-act="ir" data-v="campanha">Essa campanha vale a pena?</button></div></div>
      </div></div>`;
  }
  function pontos(x) {
    const p = [], a = x.a, c = S.clinica;
    if (!ok(a.C) || a.C === 0) p.push('Sem custos cadastrados.');
    if (ok(a.mc) && a.mc <= 0) p.push('Cada venda dá prejuízo.');
    else if (M.margensOk(c) && ok(a.pct) && a.pct < c.mmin) p.push('Abaixo da margem mínima.');
    if (ok(a.precoMinimo) && a.P < a.precoMinimo) p.push(`Preço abaixo do mínimo recomendado (${brl(a.precoMinimo)}).`);
    if (x.i.tipo === 'proc' && (x.i.custos || []).some(l => { const ins = S.insumos.find(z => z.id === l.insumoId); return ins && M.statusInsumo(ins, c.diasInsumo, new Date()) === 'Custo desatualizado'; }))
      p.push('Custo de insumo desatualizado.');
    return p;
  }
  function kpi(rot, val, sub = '', neg = false, escuro = false) {
    return `<div class="kpi${escuro ? ' esc' : ''}"><p class="kl">${rot}</p><p class="kv${neg && !escuro ? ' neg' : ''}">${val}</p>${sub ? `<p class="ks">${sub}</p>` : ''}</div>`;
  }
  function passos(c1, c2, compacto) {
    const p = [['01', 'Minha clínica', 'Custos fixos, impostos, taxas da maquininha e as margens que você quer.', 'clinica', c1],
      ['02', 'Procedimentos', 'Preço e custo de cada procedimento e protocolo.', 'itens', c2],
      ['03', 'Simular', 'Preço, desconto, forma de pagamento e campanha.', 'preco', c1 && c2]];
    if (compacto) {
      return `<div class="card"><h3>Seu progresso</h3>${p.map(x => `<div class="linha-v"><span>${x[0]} · ${x[1]}</span><b>${x[4] ? '<span class="pill n-ok">Pronto</span>' : `<button class="lnk" data-act="ir" data-v="${x[3]}">Preencher</button>`}</b></div>`).join('')}</div>`;
    }
    return `<div class="passos">${p.map(x => `<div class="passo${x[4] ? ' feito' : ''}"><p class="num">${x[0]}</p><h2>${x[1]}</h2><p>${x[2]}</p>
      <button class="btn ${x[4] ? 'sec ' : ''}peq" data-act="ir" data-v="${x[3]}">${x[4] ? 'Revisar' : 'Preencher'}</button></div>`).join('')}</div>`;
  }

  // ------------------------------------------------------------ minha clínica
  function vClinica() {
    const c = S.clinica;
    return `<p class="kick">Passo 01 · Minha clínica</p><h1>Os números <em>da sua clínica</em></h1>
      <p class="lead">Preencha uma vez. Tudo o que você calcular depois usa estes números. Na dúvida, peça os valores à sua contabilidade.</p>
      <div class="duas"><div>
      <div class="card"><h2>Sobre a clínica</h2><div class="g2" style="margin-top:14px">
        ${campo('Nome da clínica', 'clinica.nome', 'txt')}${campo('Responsável', 'clinica.responsavel', 'txt')}</div>
        ${campo('Horas de atendimento disponíveis por mês', 'clinica.horas', 'h', 'Some a capacidade real. Duas salas atendendo ao mesmo tempo, 8 horas por dia, 22 dias: 352 horas.')}</div>
      <div class="card"><h2>Custos fixos do mês</h2><p class="nota">Valores médios mensais. Salário fixo entra aqui e não entra de novo no custo dos procedimentos.</p>
        <div class="tbl"><table>${c.fixos.map((f, k) => `<tr><td style="width:55%">${inpT(`clinica.fixos.${k}.nome`, 'txt')}</td><td>${inpT(`clinica.fixos.${k}.valor`, 'brl')}</td>
          <td class="r"><button class="x" data-act="delFixo" data-k="${k}" title="Remover">×</button></td></tr>`).join('')}</table></div>
        <button class="lnk" data-act="addFixo">+ adicionar custo fixo</button></div>
      <div class="card"><h2>O que sai de cada venda</h2><p class="nota">Percentuais sobre o preço de venda.</p>
        <div class="g3" style="margin-top:14px">${campo('Impostos', 'clinica.imposto', 'pct', 'Alíquota efetiva informada pela contabilidade.')}
        ${campo('Comissão', 'clinica.comissao', 'pct', 'Paga à equipe por venda.')}${campo('Outras', 'clinica.outras', 'pct', 'Royalties ou taxas proporcionais.')}</div>
        <label class="campo"><span>Forma de pagamento mais comum nas suas vendas</span>${sel('clinica.modRef', M.MODALIDADES.map(([m]) => [m, m]), null)}
        <small>A taxa desta modalidade entra no cálculo de preço de todos os procedimentos.</small></label>
        <label class="chk"><input type="checkbox" data-path="clinica.antecRef" data-tipo="bool" ${c.antecRef ? 'checked' : ''}> Costumo antecipar os recebíveis</label></div>
      <div class="card"><h2>Taxas da maquininha</h2><p class="nota">Use as taxas do seu contrato. No parcelado, use a taxa total informada pela operadora, sem multiplicar pelo número de parcelas.</p>
        <div class="tbl"><table><tr><th>Modalidade</th><th>Taxa</th><th>Antecipação</th></tr>
        ${M.MODALIDADES.map(([m]) => `<tr><td>${m === 'Parcelamento personalizado' ? `Parcelado em ${inpT('clinica.parcPersonalizado', 'num')}` : m}</td>
          <td>${inpT(`clinica.taxas.${m}.taxa`, 'pct')}</td><td>${inpT(`clinica.taxas.${m}.antec`, 'pct')}</td></tr>`).join('')}</table></div></div>
      <div class="card"><h2>Suas margens</h2><p class="nota">Não existe margem certa para todas as clínicas. Defina as suas.</p>
        <div class="g2" style="margin-top:14px">${campo('Margem mínima', 'clinica.mmin', 'pct', 'Abaixo disso, a ferramenta acende o alerta.')}
        ${campo('Margem ideal', 'clinica.mideal', 'pct', 'A margem que você considera saudável.')}</div>
        <label class="chk"><input type="checkbox" data-path="clinica.rateio" data-tipo="bool" ${c.rateio !== false ? 'checked' : ''}> Mostrar também o resultado depois de dividir os custos fixos pelo tempo de cada atendimento</label>
        ${campo('Margem de resultado desejada depois dos custos fixos (opcional)', 'clinica.mres', 'pct')}</div>
      </div><div class="fixo"><div class="card" data-o="resumoClinica"></div></div></div>`;
  }
  const OUT = {};
  OUT.resumoClinica = () => {
    const c = S.clinica, V = M.despVar(c), t = M.custoFixoTotal(c);
    let st = { nivel: 'ok', texto: 'Parâmetros consistentes' };
    if (!M.margensOk(c)) st = ok(c.mmin) && ok(c.mideal) ? { nivel: 'abaixo', texto: 'A margem ideal está abaixo da mínima' } : { nivel: 'cfg', texto: 'Defina as margens mínima e ideal' };
    else if (V + c.mideal >= 1) st = { nivel: 'critico', texto: 'Despesas + margem ideal passam de 100%' };
    const faltam = M.MODALIDADES.filter(([m]) => !ok((c.taxas[m] || {}).taxa)).length;
    return `<h3>Resumo</h3>
      <div class="linha-v"><span>Custo fixo do mês</span><b>${brl(t)}</b></div>
      <div class="linha-v"><span>Custo fixo por hora de atendimento</span><b>${ok(c.horas) && c.horas > 0 ? brl(t / c.horas) : '-'}</b></div>
      <div class="linha-v"><span>Custo fixo por minuto</span><b>${brl(M.custoFixoMinuto(c))}</b></div>
      <div class="linha-v"><span>Taxa da forma de pagamento mais comum</span><b>${pct(M.taxaReferencia(c), 2)}</b></div>
      <div class="linha-v forte"><span>Sai de cada venda (impostos, taxas e comissões)</span><b>${pct(V, 2)}</b></div>
      <p style="margin-top:14px">${pill(st)}</p>
      ${faltam ? `<p class="nota" style="margin-top:10px">Faltam ${faltam} taxa(s) da maquininha. Sem elas, a comparação de pagamentos fica incompleta.</p>` : ''}
      ${!(ok(c.horas) && c.horas > 0) ? '<p class="nota" style="margin-top:10px">Informe as horas disponíveis para calcular o custo fixo por atendimento.</p>' : ''}
      <button class="btn peq" style="margin-top:18px" data-act="ir" data-v="itens">Próximo: procedimentos</button>`;
  };

  // ------------------------------------------------------------ procedimentos
  function vItens() {
    const linhas = S.itens.map(i => {
      const a = M.analisar(i, S);
      return `<tr class="click ${S.ui.editando === i.id ? 'sel' : ''}" data-act="editar" data-id="${i.id}"><td><b>${esc(i.nome || 'Sem nome')}</b>${i.tipo === 'prot' ? '<span class="tag">Protocolo</span>' : ''}</td>
        <td class="r">${brl(a.P)}</td><td class="r">${brl(a.C)}</td><td class="r">${pct(a.pct)}</td><td>${pill(a.status)}</td></tr>`;
    }).join('');
    const ed = item(S.ui.editando);
    return `<p class="kick">Passo 02 · Procedimentos</p><h1>Preço e custo <em>de cada procedimento</em></h1>
      <p class="lead">Cadastre o que a clínica vende. Para cada procedimento, informe o que é gasto em cada atendimento: insumos, materiais, honorário por sessão.</p>
      <div class="acoes" style="margin-bottom:18px"><button class="btn" data-act="novo" data-t="proc">+ Procedimento</button>
        <button class="btn sec" data-act="novo" data-t="prot">+ Protocolo</button>
        <button class="btn sec" data-act="insumos">${S.ui.insumos ? 'Fechar insumos' : 'Meus insumos (opcional)'}</button></div>
      ${S.ui.insumos ? vInsumos() : ''}
      <div class="duas"><div>
        ${ed ? editor(ed) : ''}
        <div class="card"><h2>Cadastrados</h2>${S.itens.length ? `<div class="tbl"><table><tr><th>Nome</th><th class="r">Preço</th><th class="r">Custo</th><th class="r">Margem</th><th>Situação</th></tr>${linhas}</table></div>`
          : '<div class="vazio"><p>Nenhum procedimento ainda.</p><button class="btn peq" data-act="novo" data-t="proc">Cadastrar o primeiro</button></div>'}</div>
      </div><div class="fixo"><div class="card" data-o="resumoItem"></div></div></div>`;
  }
  function editor(i) {
    const k = S.itens.indexOf(i), base = `itens.${k}`;
    const topo = `<div class="card-h"><div><p class="kick">${i.tipo === 'prot' ? 'Protocolo' : 'Procedimento'}</p><h2>${esc(i.nome || 'Novo')}</h2></div>
      <div class="acoes"><button class="lnk" data-act="duplicar" data-id="${i.id}">Duplicar</button><button class="lnk" data-act="excluir" data-id="${i.id}">Excluir</button><button class="btn peq sec" data-act="fechar">Concluir</button></div></div>`;
    const comum = `<div class="g2">${campo('Nome', `${base}.nome`, 'txt', '', 'data-refazer-lista="1"')}
      <label class="campo"><span>Unidade de negócio</span>${sel(`${base}.unidade`, UNIDADES.map(u => [u, u]), 'Escolha', false)}</label></div>
      <div class="g3">${campo(i.tipo === 'prot' ? 'Preço do protocolo' : 'Preço de venda', `${base}.preco`, 'brl')}
      ${i.tipo === 'proc' ? campo('Duração', `${base}.minutos`, 'min') : '<div></div>'}
      ${campo('Margem desejada (opcional)', `${base}.margem`, 'pct', 'Em branco, usa a margem ideal da clínica.')}</div>`;
    if (i.tipo === 'prot') {
      const ops = opProcs().filter(([id]) => id !== i.id);
      return `<div class="card">${topo}${comum}
        <h3 style="margin-top:6px">Procedimentos do protocolo</h3>
        <div class="tbl"><table><tr><th>Procedimento</th><th style="width:110px">Sessões</th><th class="r">Custo</th><th></th></tr>
        ${(i.comp || []).map((l, j) => `<tr><td>${sel(`${base}.comp.${j}.procId`, ops, 'Escolha')}</td><td>${inpT(`${base}.comp.${j}.sessoes`, 'num')}</td>
          <td class="r" data-o="compLinha|${i.id}|${j}"></td><td class="r"><button class="x" data-act="delComp" data-id="${i.id}" data-k="${j}">×</button></td></tr>`).join('')}</table></div>
        <button class="lnk" data-act="addComp" data-id="${i.id}">+ adicionar procedimento</button>
        <div style="margin-top:14px">${campo('Custos adicionais do protocolo', `${base}.extras`, 'brl', 'Home care incluído, embalagens, materiais extras, acompanhamento.')}</div>
        <p class="nota">Protocolos aqui são simulações comerciais. A indicação é sempre médica e individual.</p></div>`;
    }
    return `<div class="card">${topo}${comum}
      <h3 style="margin-top:6px">Custos de cada atendimento</h3>
      <div class="tbl"><table><tr><th>Descrição</th><th>Insumo cadastrado</th><th>Valor unitário</th><th style="width:90px">Qtd.</th><th class="r">Total</th><th></th></tr>
      ${(i.custos || []).map((l, j) => `<tr><td>${inpT(`${base}.custos.${j}.desc`, 'txt', 'Ex.: honorário por sessão')}</td>
        <td>${sel(`${base}.custos.${j}.insumoId`, S.insumos.map(z => [z.id, z.nome]), 'Digitar valor')}</td>
        <td>${l.insumoId ? `<span data-o="insUnit|${l.insumoId}"></span>` : inpT(`${base}.custos.${j}.valor`, 'brl')}</td>
        <td>${inpT(`${base}.custos.${j}.qtd`, 'num', '1')}</td><td class="r" data-o="custoLinha|${i.id}|${j}"></td>
        <td class="r"><button class="x" data-act="delCusto" data-id="${i.id}" data-k="${j}">×</button></td></tr>`).join('')}</table></div>
      <button class="lnk" data-act="addCusto" data-id="${i.id}">+ adicionar custo</button>
      <p class="nota" style="margin-top:10px">Não repita aqui salários fixos: eles já estão nos custos fixos. Entra só o que é pago por atendimento.</p></div>`;
  }
  OUT.custoLinha = (id, j) => { const i = item(id); const l = i && i.custos[+j]; return l ? brl(M.custoLinha(l, S.insumos)) : ''; };
  OUT.insUnit = id => { const z = S.insumos.find(x => x.id === id); return z ? brl(M.custoInsumo(z)) : '-'; };
  OUT.compLinha = (id, j) => { const i = item(id); const l = i && i.comp[+j]; const p = l && item(l.procId); return p ? brl(M.custoItem(p, S) * (ok(l.sessoes) ? l.sessoes : 1)) : '-'; };
  OUT.resumoItem = () => {
    const i = item(S.ui.editando);
    if (!i) return `<h3>Como ler</h3><p class="mut" style="font-size:14px">Clique em um item para editar. A margem de contribuição é o que sobra do preço depois de impostos, taxas, comissões e custos diretos. É ela que paga os custos fixos da clínica. Não é lucro líquido.</p>`;
    const a = M.analisar(i, S);
    const soma = i.tipo === 'prot' ? M.somaPrecosIndividuais(i, S) : null;
    return `<h3>${esc(i.nome || 'Resumo')}</h3>
      <div class="linha-v"><span>Preço</span><b>${brl(a.P)}</b></div>
      <div class="linha-v"><span>Impostos, taxas e comissões (${pct(a.V)})</span><b>${brl(a.despesasRS)}</b></div>
      <div class="linha-v"><span>Custos diretos</span><b>${brl(a.C)}</b></div>
      <div class="linha-v forte"><span>Margem de contribuição</span><b>${brl(a.mc)} · ${pct(a.pct)}</b></div>
      ${soma !== null ? `<div class="linha-v"><span>Soma dos preços avulsos</span><b>${brl(soma)}</b></div><div class="linha-v"><span>Diferença para o avulso</span><b>${soma > 0 ? pct(a.P / soma - 1) : '-'}</b></div>` : ''}
      <div class="linha-v"><span>Tempo de atendimento</span><b>${num(a.min)} min</b></div>
      <div class="linha-v"><span>Preço mínimo (margem mínima)</span><b>${brl(a.precoMinimo)}</b></div>
      <div class="linha-v"><span>Preço ideal (margem ${pct(a.mideal, 0)})</span><b>${brl(a.precoIdeal)}</b></div>
      <p style="margin-top:14px">${pill(a.status)}</p>
      <button class="btn peq" style="margin-top:18px" data-act="simular" data-id="${i.id}">Simular preço e desconto</button>`;
  };
  function vInsumos() {
    const hoje = new Date();
    return `<div class="card"><h2>Meus insumos</h2><p class="nota">Cadastre uma vez e escolha nos procedimentos. O custo por unidade já desconta o desperdício. Ex.: 100 unidades por R$ 800 com 5% de perda viram 95 unidades a R$ 8,42.</p>
      <div class="tbl"><table><tr><th>Insumo</th><th>Valor pago</th><th>Frete</th><th>Quantidade</th><th>Desperdício</th><th>Atualizado em</th><th class="r">Por unidade</th><th></th></tr>
      ${S.insumos.map((z, k) => `<tr><td>${inpT(`insumos.${k}.nome`, 'txt', 'Nome')}</td><td>${inpT(`insumos.${k}.valor`, 'brl')}</td><td>${inpT(`insumos.${k}.frete`, 'brl')}</td>
        <td>${inpT(`insumos.${k}.qtd`, 'num')}</td><td>${inpT(`insumos.${k}.desperdicio`, 'pct')}</td>
        <td><div class="inp"><input type="date" data-path="insumos.${k}.atualizado" data-tipo="data" value="${esc(z.atualizado || '')}"></div></td>
        <td class="r" data-o="insLinha|${k}"></td><td class="r"><button class="x" data-act="delInsumo" data-k="${k}">×</button></td></tr>`).join('')}</table></div>
      <button class="lnk" data-act="addInsumo">+ adicionar insumo</button></div>`;
  }
  OUT.insLinha = k => {
    const z = S.insumos[+k]; if (!z) return '';
    const st = M.statusInsumo(z, S.clinica.diasInsumo, new Date());
    return st === 'OK' ? `<b>${brl(M.custoInsumo(z))}</b>` : `<span class="pill n-${st === 'Custo desatualizado' ? 'atencao' : 'abaixo'}">${st}</span>${ok(M.custoInsumo(z)) ? '<br>' + brl(M.custoInsumo(z)) : ''}`;
  };

  // ------------------------------------------------------------ simuladores
  function seletor(titulo) {
    return `<div class="card"><label class="campo" style="margin:0"><span>${titulo}</span>${sel('sim.item', opItens(), 'Escolha um procedimento ou protocolo')}</label></div>`;
  }
  function semItens() {
    return `<div class="card vazio"><p>Cadastre pelo menos um procedimento com preço e custo para simular.</p><button class="btn peq" data-act="ir" data-v="itens">Cadastrar procedimento</button></div>`;
  }
  const atual = () => { const i = item(S.sim.item); return i && i.preco > 0 ? { i, a: M.analisar(i, S) } : null; };

  function vPreco() {
    return `<p class="kick">Simular · Preço</p><h1>Quanto devo <em>cobrar?</em></h1>
      <p class="lead">Seu preço não deve ser definido só pelo que o mercado cobra. Ele precisa pagar os custos, a estrutura e a margem que você quer.</p>
      ${opItens().length ? seletor('O que você quer precificar?') + `<div data-o="preco"></div>
      <div class="card"><h2>Teste outro preço</h2><div class="g2" style="margin-top:12px">${campo('Novo preço', 'sim.precoTeste', 'brl')}<div data-o="precoTeste"></div></div></div>
      <div class="card"><h2>E se seus custos subirem?</h2><p class="nota">Use antes de um reajuste de fornecedor ou da campanha Virada de Valores.</p>
        <div class="g2" style="margin-top:12px">${campo('Aumento nos custos diretos', 'sim.aumento', 'pct')}<div data-o="reajuste"></div></div></div>` : semItens()}`;
  }
  OUT.preco = () => {
    const x = atual(); if (!x) return '';
    const a = x.a, st = a.status.nivel;
    let txt = 'Este preço está saudável: paga custos, despesas e a margem ideal que você definiu.';
    if (st === 'critico') txt = `Hoje cada atendimento dá ${brl(-a.mc)} de prejuízo antes mesmo dos custos fixos. O preço mínimo para chegar à sua margem mínima é ${brl(a.precoMinimo)}.`;
    else if (st === 'abaixo') txt = `Este preço está abaixo da sua margem mínima. Para proteger a margem, ele precisaria ser de pelo menos ${brl(a.precoMinimo)} (${pct(a.precoMinimo / a.P - 1)} a mais).`;
    else if (st === 'atencao') txt = `Este preço cobre a margem mínima, mas ainda não chega à ideal. O preço ideal seria ${brl(a.precoIdeal)}.`;
    else if (st === 'cfg') txt = 'Defina suas margens em Minha clínica para receber a recomendação de preço.';
    return `<div class="veredito n-${st}">${txt}</div>
      <div class="g4" style="margin-bottom:18px">${kpi('Preço atual', brl(a.P))}${kpi('Custo direto', brl(a.C))}${kpi('Margem de contribuição', brl(a.mc), pct(a.pct), a.mc <= 0)}${kpi('Resultado após custos fixos', a.resultado === null ? '-' : brl(a.resultado), 'estimativa gerencial', a.resultado < 0)}</div>
      <div class="card"><h2>Os preços que protegem sua margem</h2>
        <div class="g3" style="margin-top:14px">${kpi('Preço de equilíbrio', brl(a.equilibrio), 'abaixo dele, cada venda dá prejuízo')}
        ${kpi('Preço mínimo recomendado', a.precoMinimo === null ? 'Inviável' : brl(a.precoMinimo), `para ${pct(a.mmin, 0)} de margem`)}
        ${kpi('Preço ideal', a.precoIdeal === null ? 'Inviável' : brl(a.precoIdeal), `para ${pct(a.mideal, 0)} de margem`, false, true)}</div>
        ${a.precoComFixos !== null ? `<p class="nota" style="margin-top:14px">Considerando também a parte dos custos fixos que este atendimento ocupa (${brl(a.rateio)} em ${num(a.min)} min), o preço que cobre tudo${S.clinica.mres ? ` e deixa ${pct(S.clinica.mres, 0)} de resultado` : ''} é ${brl(a.precoComFixos)}.</p>` : ''}</div>`;
  };
  OUT.precoTeste = () => {
    const x = atual(), p = S.sim.precoTeste; if (!x || !ok(p) || p <= 0) return '<p class="nota" style="margin-top:28px">Digite um preço para ver a margem.</p>';
    const b = M.analisar(x.i, S, { preco: p });
    return `<div style="margin-top:22px"><div class="linha-v"><span>Margem de contribuição</span><b>${brl(b.mc)} · ${pct(b.pct)}</b></div>
      <div class="linha-v"><span>Diferença por atendimento</span><b>${brl(b.mc - x.a.mc)}</b></div><p style="margin-top:10px">${pill(b.status)}</p></div>`;
  };
  OUT.reajuste = () => {
    const x = atual(), au = S.sim.aumento; if (!x || !ok(au)) return '<p class="nota" style="margin-top:28px">Digite o aumento esperado, por exemplo 8%.</p>';
    const r = M.reajuste(x.a, au, null, null);
    return `<div style="margin-top:14px"><div class="linha-v"><span>Novo custo direto</span><b>${brl(r.Cn)}</b></div>
      <div class="linha-v"><span>Margem se não reajustar</span><b>${pct(r.mDepois)} (era ${pct(r.mAntes)})</b></div>
      <div class="linha-v"><span>Você perde por atendimento</span><b>${brl(-r.perda)}</b></div>
      <div class="linha-v forte"><span>Novo preço para manter a margem</span><b>${brl(r.precoPreservar)}</b></div>
      <div class="linha-v"><span>Reajuste necessário</span><b>${pct(r.reajustePct)}</b></div></div>`;
  };

  function vDesconto() {
    return `<p class="kick">Simular · Desconto</p><h1>Posso dar <em>esse desconto?</em></h1>
      <p class="lead">Antes de oferecer uma condição especial, descubra quanto da sua margem ela leva embora.</p>
      ${opItens().length ? seletor('Em qual procedimento ou protocolo?') + `<div class="card"><div class="g3">
        ${campo('Desconto em %', 'sim.desconto', 'pct')}${campo('ou desconto em reais', 'sim.descontoRS', 'brl', 'Se preencher, vale este.')}
        ${campo('Vendas que você faria sem desconto', 'sim.vendas', 'num', 'Para calcular quantas vendas compensam.')}</div></div>
        <div data-o="desconto"></div>` : semItens()}`;
  }
  OUT.desconto = () => {
    const x = atual(); if (!x) return '';
    const a = x.a, vendas = ok(S.sim.vendas) ? S.sim.vendas : 10;
    const d = ok(S.sim.descontoRS) ? S.sim.descontoRS / a.P : (ok(S.sim.desconto) ? S.sim.desconto : 0);
    const r = M.desconto(a, d, vendas), max = M.descontoMaximo(a);
    let txt, nv = r.status.nivel;
    if (max !== null && max < 0) { txt = 'Não ofereça desconto neste item. O preço atual já está abaixo do necessário para sua margem mínima: revise o preço antes de qualquer condição especial.'; nv = 'abaixo'; }
    else if (nv === 'critico') txt = 'Com este desconto, cada venda dá prejuízo. Vender mais não compensa: quanto mais vende, mais perde.';
    else if (nv === 'abaixo') txt = `Este desconto passa do limite. O máximo que protege sua margem mínima é ${pct(max)}, ou seja, um preço de ${brl(a.precoMinimo)}.`;
    else if (d === 0) txt = `Sem desconto, a margem é ${pct(a.pct)}. Você pode descontar até ${pct(max)} sem cair abaixo da margem mínima.`;
    else txt = `Este desconto cabe: a margem fica em ${pct(r.m)}. Para manter a mesma contribuição, você precisa vender ${num(r.vendasNecessarias)} em vez de ${num(vendas)}.`;
    const cen = [0, .05, .1, .15, .2, .25, .3].map(p => M.desconto(a, p, vendas));
    return `<div class="veredito n-${nv}">${txt}</div>
      <div class="g4" style="margin-bottom:18px">${kpi('Preço com desconto', brl(r.preco), `${brl(r.valor)} de desconto`)}${kpi('Margem depois', pct(r.m), brl(r.mc) + ' por venda', r.mc <= 0)}
        ${kpi('Desconto máximo', max === null ? 'Inviável' : (max < 0 ? 'Nenhum' : pct(max)), 'que protege a margem mínima', max !== null && max < 0)}${kpi('Vendas para compensar', r.vendasNecessarias === null ? 'Não compensa' : num(r.vendasNecessarias), `em vez de ${num(vendas)}`, false, true)}</div>
      <div class="card"><h2>Cenários de desconto</h2><div class="tbl"><table><tr><th>Desconto</th><th class="r">Preço</th><th class="r">Contribuição</th><th class="r">Margem</th><th class="r">Vendas para compensar</th><th>Situação</th></tr>
      ${cen.map(z => `<tr><td><b>${pct(z.pct, 0)}</b></td><td class="r">${brl(z.preco)}</td><td class="r">${brl(z.mc)}</td><td class="r">${pct(z.m)}</td>
        <td class="r">${z.vendasNecessarias === null ? 'Não compensa' : num(z.vendasNecessarias)}</td><td>${pill(z.status)}</td></tr>`).join('')}</table></div></div>`;
  };

  function vPagamento() {
    return `<p class="kick">Simular · Pagamento</p><h1>PIX ou <em>parcelado?</em></h1>
      <p class="lead">Uma venda parcelada tem custos diferentes de uma venda à vista. Compare quanto a clínica realmente recebe, e quando.</p>
      ${opItens().length ? seletor('Em qual procedimento ou protocolo?') + `
      <div class="card"><h2>Comparativo por forma de pagamento</h2><p class="nota">Taxas de Minha clínica. Dê um desconto específico em qualquer modalidade e marque se vai antecipar.</p>
        <div class="tbl"><table><tr><th>Modalidade</th><th style="width:110px">Desconto</th><th>Antecipar</th><th class="r">Paciente paga</th><th class="r">Parcela</th><th class="r">Taxas</th><th class="r">Clínica recebe</th><th class="r">Margem</th><th>Situação</th></tr>
        ${M.MODALIDADES.map(([m]) => `<tr><td><b>${m === 'Parcelamento personalizado' ? `Parcelado em ${M.parcelas(S.clinica, m)}x` : m}</b></td><td>${inpT(`sim.pagDesc.${m}`, 'pct')}</td>
          <td><input type="checkbox" data-path="sim.pagAntec.${m}" data-tipo="bool" ${S.sim.pagAntec && S.sim.pagAntec[m] ? 'checked' : ''} style="accent-color:var(--vinho);width:17px;height:17px"></td>
          <td class="r" data-o="pag|${m}|pago"></td><td class="r" data-o="pag|${m}|parcela"></td><td class="r" data-o="pag|${m}|custoFin"></td><td class="r" data-o="pag|${m}|recebe"></td><td class="r" data-o="pag|${m}|m"></td><td data-o="pag|${m}|status"></td></tr>`).join('')}
        </table></div></div>
      <div class="card"><h2>Quanto de desconto posso dar no PIX?</h2>
        <label class="campo" style="margin-top:12px"><span>Comparar o PIX com</span>${sel('sim.comparar', M.MODALIDADES.filter(([m]) => m !== 'PIX').map(([m]) => [m, m]), null, false)}</label>
        <div data-o="pix"></div></div>` : semItens()}`;
  }
  function pagCalc(m) { const x = atual(); if (!x) return null; return M.pagamento(x.a, S.clinica, m, (S.sim.pagDesc || {})[m], !!(S.sim.pagAntec || {})[m]); }
  OUT.pag = (m, campo) => {
    const p = pagCalc(m); if (!p) return '';
    if (campo === 'status') return pill(p.status);
    if (campo === 'm') return `${brl(p.mc)}<br><small class="mut">${pct(p.m)}</small>`;
    if (campo === 'parcela') return p.parc > 1 ? `${p.parc}x ${brl(p.parcela)}` : 'à vista';
    if (campo === 'recebe') return `${brl(p.recebe)}<br><small class="mut">${(S.sim.pagAntec || {})[m] ? 'tudo no 1º mês' : p.parc > 1 ? `em ${p.parc} meses` : 'no 1º mês'}</small>`;
    return brl(p[campo]);
  };
  OUT.pix = () => {
    const x = atual(); if (!x) return '';
    const comp = pagCalc(S.sim.comparar || 'Crédito em 10 parcelas'), d = M.pixEquivalente(x.a, S.clinica, comp.mc);
    const txt = d <= 0 ? `Nesta comparação, qualquer desconto no PIX entrega menos margem que ${esc(comp.mod)}.`
      : `Um desconto de até ${pct(d)} no PIX deixa a mesma margem que ${esc(comp.mod)} (${brl(comp.mc)}), com o dinheiro na conta na hora.`;
    return `<div class="veredito n-ok">${txt}</div>`;
  };

  function vCampanha() {
    const k = S.campanhas.findIndex(c => c.id === S.sim.campanha), c = S.campanhas[k];
    const chips = S.campanhas.map(x => `<button class="chip ${x.id === S.sim.campanha ? 'on' : ''}" data-act="campanhaSel" data-id="${x.id}">${esc(x.nome || 'Sem nome')}</button>`).join('');
    const topo = `<p class="kick">Simular · Campanha</p><h1>Essa campanha <em>vale a pena?</em></h1>
      <p class="lead">Uma campanha precisa gerar margem suficiente para pagar o investimento. E não pode vender mais do que a equipe consegue atender.</p>
      <div class="chips">${chips}<button class="chip" data-act="novaCampanha">+ Nova campanha</button></div>`;
    if (!opItens().length) return topo + semItens();
    if (!c) return topo + `<div class="card vazio"><p>Monte uma campanha com os tratamentos, as quantidades que espera vender e o que vai investir.</p><button class="btn peq" data-act="novaCampanha">Criar campanha</button></div>`;
    const b = `campanhas.${k}`;
    return topo + `<div data-o="campVeredito"></div><div data-o="campKpis"></div>
      <div class="duas"><div>
      <div class="card"><div class="card-h"><h2>A campanha</h2><button class="lnk" data-act="excluirCampanha" data-id="${c.id}">Excluir</button></div>
        <div class="g2">${campo('Nome', `${b}.nome`, 'txt', '', 'data-refazer-lista="1"')}${campo('Período', `${b}.periodo`, 'txt')}</div>
        <div class="g2">${campo('Meta de faturamento', `${b}.meta`, 'brl')}${campo('Horas de agenda disponíveis para a campanha', `${b}.capacidade`, 'h')}</div></div>
      <div class="card"><h2>Tratamentos</h2><p class="nota">Preço promocional em branco usa o preço cadastrado.</p>
        <div class="tbl"><table><tr><th>Tratamento</th><th style="width:90px">Qtd.</th><th style="width:150px">Preço promocional</th><th class="r">Margem total</th><th></th></tr>
        ${(c.itens || []).map((l, j) => `<tr><td>${sel(`${b}.itens.${j}.itemId`, opItens(), 'Escolha')}</td><td>${inpT(`${b}.itens.${j}.qtd`, 'num')}</td>
          <td>${inpT(`${b}.itens.${j}.preco`, 'brl', item(l.itemId) ? mostrar(item(l.itemId).preco, 'brl') : '')}</td><td class="r" data-o="campLinha|${j}"></td>
          <td class="r"><button class="x" data-act="delCampItem" data-k="${j}">×</button></td></tr>`).join('')}</table></div>
        <button class="lnk" data-act="addCampItem">+ adicionar tratamento</button></div>
      <div class="card"><h2>Investimento extra</h2><p class="nota">Só o que a campanha gasta a mais: tráfego, conteúdo, materiais, ambientação, evento, equipe extra.</p>
        <div class="tbl"><table>${(c.investimentos || []).map((l, j) => `<tr><td style="width:60%">${inpT(`${b}.investimentos.${j}.desc`, 'txt', 'Ex.: tráfego pago')}</td><td>${inpT(`${b}.investimentos.${j}.valor`, 'brl')}</td>
          <td class="r"><button class="x" data-act="delInv" data-k="${j}">×</button></td></tr>`).join('')}</table></div>
        <button class="lnk" data-act="addInv">+ adicionar investimento</button></div>
      </div><div class="fixo"><div class="card"><h2>Cenários</h2><p class="nota">Edite os fatores. São projeções, não garantia de resultado.</p>
        <div class="tbl"><table><tr><th></th><th>Volume</th><th>Desconto extra</th><th>Investimento</th></tr>
        ${['Conservador', 'Esperado', 'Otimista'].map((n, j) => `<tr><td><b>${n}</b></td><td>${inpT(`${b}.cenarios.${j}.0`, 'pct')}</td><td>${inpT(`${b}.cenarios.${j}.1`, 'pct')}</td><td>${inpT(`${b}.cenarios.${j}.2`, 'pct')}</td></tr>`).join('')}</table></div>
        <div data-o="campCen"></div></div></div></div>`;
  }
  const campAtual = () => { const c = S.campanhas.find(x => x.id === S.sim.campanha); return c ? { c, r: M.campanha(c, S) } : null; };
  OUT.campLinha = j => { const x = campAtual(); if (!x) return ''; const l = x.c.itens[+j]; if (!l || !item(l.itemId)) return '-'; return brl(M.campanha({ itens: [l], investimentos: [] }, S).mc); };
  OUT.campVeredito = () => {
    const x = campAtual(); if (!x) return ''; const r = x.r, c = x.c;
    let t, nv = 'ok';
    if (!r.linhas.length) { t = 'Adicione os tratamentos e as quantidades que você espera vender.'; nv = 'atencao'; }
    else if (r.mc <= 0) { t = 'Com estes preços, a campanha dá prejuízo antes mesmo do investimento. Revise os descontos.'; nv = 'critico'; }
    else if (ok(r.capacidade) && r.capacidade > 1) { t = `A campanha pede ${num(r.horas, 1)} horas de agenda, mais do que as ${num(c.capacidade)} disponíveis. Não venda mais do que a equipe consegue atender.`; nv = 'abaixo'; }
    else if (r.res < 0) { t = `A margem não paga o investimento: faltam ${brl(-r.res)}. Reduza o investimento ou os descontos.`; nv = 'abaixo'; }
    else if (r.inv <= 0) t = `Sem investimento extra, a campanha deixa ${brl(r.res)} de margem de contribuição. Resultado estimado, não lucro garantido.`;
    else t = `A campanha se paga com ${num(r.equilibrio)} vendas e deixa um resultado estimado de ${brl(r.res)} sobre o investimento. Projeção, não lucro garantido.`;
    return `<div class="veredito n-${nv}">${t}</div>`;
  };
  OUT.campKpis = () => {
    const x = campAtual(); if (!x) return ''; const r = x.r;
    return `<div class="g4" style="margin-bottom:18px">${kpi('Faturamento previsto', brl(r.fat), `${num(r.qtd)} vendas`)}${kpi('Margem de contribuição', brl(r.mc), pct(r.m), r.mc <= 0)}
      ${kpi('Resultado incremental', brl(r.res), r.roi === null ? 'ROI não aplicável (sem investimento)' : `ROI de ${pct(r.roi, 0)}`, r.res < 0)}
      ${kpi('Agenda comprometida', `${num(r.horas, 1)} h`, r.capacidade === null ? 'informe as horas disponíveis' : `${pct(r.capacidade, 0)} da capacidade`, ok(r.capacidade) && r.capacidade > 1, true)}</div>
      <div class="card"><div class="g3">
        <div class="linha-v"><span>Ponto de equilíbrio</span><b>${r.equilibrio === null ? (r.inv > 0 ? 'Sem margem positiva' : 'Sem investimento') : num(r.equilibrio) + ' vendas'}</b></div>
        <div class="linha-v"><span>Vendas para a meta</span><b>${r.vendasMeta === null ? '-' : num(r.vendasMeta)}</b></div>
        <div class="linha-v"><span>Ticket médio</span><b>${brl(r.ticket)}</b></div></div>
        <p class="nota" style="margin-top:8px">O ponto de equilíbrio usa a combinação de tratamentos planejada. Se a combinação mudar, ele muda.</p></div>`;
  };
  OUT.campCen = () => {
    const x = campAtual(); if (!x) return '';
    const cs = (x.c.cenarios || [[0.7, 0, 1], [1, 0, 1], [1.3, 0, 1.1]]);
    return `<div style="margin-top:10px">${['Conservador', 'Esperado', 'Otimista'].map((n, j) => {
      const z = x.r.cenario(ok(cs[j][0]) ? cs[j][0] : 1, cs[j][1], ok(cs[j][2]) ? cs[j][2] : 1);
      return `<div class="linha-v"><span>${n}<br><small class="mut">${num(z.vendas, 0)} vendas · ${brl(z.fat)}</small></span><b>${brl(z.res)}${z.roi !== null ? `<br><small class="mut">ROI ${pct(z.roi, 0)}</small>` : ''}</b></div>`;
    }).join('')}</div>`;
  };

  // ------------------------------------------------------------ moldura
  function render() {
    const v = S.ui.view;
    const corpo = { painel: vPainel, clinica: vClinica, itens: vItens, preco: vPreco, desconto: vDesconto, pagamento: vPagamento, campanha: vCampanha }[v] || vPainel;
    const bt = ([k, t]) => `<li><button class="${v === k ? 'on' : ''}" data-act="ir" data-v="${k}">${t}</button></li>`;
    const nav = VIEWS.slice(0, 3).map(bt).join('') + '<li><p style="font-size:10px;letter-spacing:.24em;color:#8F8476;padding:16px 12px 6px;text-transform:uppercase">Simular</p></li>'
      + `<li class="sub"><ul class="nav">${VIEWS.slice(3).map(bt).join('')}</ul></li>`;
    const marca = `<div class="marca"><img src="assets/numit_monograma_creme.png" alt="Numit"><p><b>Numit</b>Profit Calculator</p></div>`;
    document.getElementById('app').innerHTML = `<div class="shell">
      <aside class="side">${marca}<ul class="nav">${nav}</ul>
        <div class="rod"><button data-act="exportar">Salvar cópia dos meus dados</button><button data-act="importar">Abrir uma cópia salva</button>
        <button data-act="exemplo">Ver com dados de exemplo</button><button data-act="zerar">Começar do zero</button>
        <small>Seus dados ficam só neste navegador. Campanhas Comerciais 2027 by Numit.</small></div></aside>
      <div class="topo-m">${marca}<select data-act-sel="1">${VIEWS.map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <main class="main">${S.exemplo ? `<div class="faixa-ex"><span>Você está vendo dados de exemplo, fictícios e ilustrativos.</span><button data-act="zerar">Começar com os meus</button></div>` : ''}
        ${corpo()}
        <p class="aviso"><b>Aviso de responsabilidade.</b> A Numit Profit Calculator é uma ferramenta de apoio à gestão comercial e à tomada de decisões financeiras. Seus resultados dependem das informações fornecidas pela usuária e não substituem orientação contábil, tributária ou financeira individualizada. As estratégias comerciais devem respeitar as normas profissionais vigentes, a indicação médica individualizada e a autonomia dos pacientes.</p></main>
      <nav class="bnav">${[['painel', 'Painel'], ['clinica', 'Clínica'], ['itens', 'Itens'], ['preco', 'Simular']].map(([k, t]) => `<button class="${v === k || (k === 'preco' && ['desconto', 'pagamento', 'campanha'].includes(v)) ? 'on' : ''}" data-act="ir" data-v="${k}">${t}</button>`).join('')}</nav>
    </div><div class="toast"></div>`;
    atualizar();
  }
  function atualizar() {
    document.querySelectorAll('[data-o]').forEach(el => {
      const [nome, ...args] = el.getAttribute('data-o').split('|');
      try { el.innerHTML = OUT[nome] ? OUT[nome](...args) : ''; } catch (e) { el.innerHTML = ''; console.error(nome, e); }
    });
  }

  // ------------------------------------------------------------ ações
  const ACT = {
    ir: el => { S.ui.view = el.dataset.v; salvar(); render(); window.scrollTo(0, 0); },
    exemplo: () => {
      if ((S.itens.length || M.custoFixoTotal(S.clinica) > 0) && !S.exemplo && !confirm('Carregar o exemplo substitui os dados que você preencheu. Salve uma cópia antes, se quiser guardá-los. Continuar?')) return;
      S = JSON.parse(JSON.stringify(window.EXEMPLO)); S.ui = { view: 'painel', editando: null, insumos: false }; salvar(); render();
    },
    zerar: () => { if (!confirm('Apagar todos os dados deste navegador e começar do zero?')) return; S = vazio(); salvar(); render(); },
    exportar: () => {
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `numit-profit-calculator-${new Date().toISOString().slice(0, 10)}.json`; a.click(); toast('Cópia salva no seu computador');
    },
    importar: () => document.getElementById('arquivo').click(),
    addFixo: () => { S.clinica.fixos.push({ nome: '', valor: null }); salvar(); render(); },
    delFixo: el => { S.clinica.fixos.splice(+el.dataset.k, 1); salvar(); render(); },
    novo: el => {
      const t = el.dataset.t, id = uid();
      S.itens.unshift(t === 'prot' ? { id, tipo: 'prot', nome: '', unidade: '', preco: null, margem: null, extras: null, comp: [{ procId: '', sessoes: 1 }] }
        : { id, tipo: 'proc', nome: '', unidade: '', minutos: null, preco: null, margem: null, custos: [{ desc: '', insumoId: '', valor: null, qtd: 1 }] });
      S.ui.editando = id; salvar(); render();
      setTimeout(() => { const i = document.querySelector('[data-path="itens.0.nome"]'); if (i) i.focus(); }, 30);
    },
    editar: el => { S.ui.editando = el.dataset.id; salvar(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
    fechar: () => { S.ui.editando = null; salvar(); render(); },
    excluir: el => {
      const i = item(el.dataset.id); if (!i || !confirm(`Excluir "${i.nome || 'este item'}"?`)) return;
      S.itens = S.itens.filter(x => x.id !== i.id); S.ui.editando = null; salvar(); render();
    },
    duplicar: el => { const i = item(el.dataset.id); const c = JSON.parse(JSON.stringify(i)); c.id = uid(); c.nome = (i.nome || '') + ' (cópia)'; S.itens.unshift(c); S.ui.editando = c.id; salvar(); render(); },
    addCusto: el => { item(el.dataset.id).custos.push({ desc: '', insumoId: '', valor: null, qtd: 1 }); salvar(); render(); },
    delCusto: el => { item(el.dataset.id).custos.splice(+el.dataset.k, 1); salvar(); render(); },
    addComp: el => { item(el.dataset.id).comp.push({ procId: '', sessoes: 1 }); salvar(); render(); },
    delComp: el => { item(el.dataset.id).comp.splice(+el.dataset.k, 1); salvar(); render(); },
    insumos: () => { S.ui.insumos = !S.ui.insumos; salvar(); render(); },
    addInsumo: () => { S.insumos.push({ id: uid(), nome: '', valor: null, frete: null, qtd: null, desperdicio: null, atualizado: new Date().toISOString().slice(0, 10) }); salvar(); render(); },
    delInsumo: el => {
      const z = S.insumos[+el.dataset.k]; const usado = S.itens.some(i => (i.custos || []).some(l => l.insumoId === z.id));
      if (usado && !confirm('Este insumo está em uso em algum procedimento. Excluir mesmo assim?')) return;
      S.itens.forEach(i => (i.custos || []).forEach(l => { if (l.insumoId === z.id) { l.insumoId = ''; l.valor = M.custoInsumo(z); } }));
      S.insumos.splice(+el.dataset.k, 1); salvar(); render();
    },
    simular: el => { S.sim.item = el.dataset.id; S.ui.view = 'preco'; salvar(); render(); window.scrollTo(0, 0); },
    novaCampanha: () => { const id = uid(); S.campanhas.push({ id, nome: 'Nova campanha', periodo: '', meta: null, capacidade: null, investimentos: [{ desc: '', valor: null }], itens: [{ itemId: '', qtd: null, preco: null }], cenarios: [[0.7, 0, 1], [1, 0, 1], [1.3, 0, 1.1]] }); S.sim.campanha = id; salvar(); render(); },
    campanhaSel: el => { S.sim.campanha = el.dataset.id; salvar(); render(); },
    excluirCampanha: el => { if (!confirm('Excluir esta campanha?')) return; S.campanhas = S.campanhas.filter(c => c.id !== el.dataset.id); S.sim.campanha = S.campanhas[0] ? S.campanhas[0].id : null; salvar(); render(); },
    addCampItem: () => { campAtual().c.itens.push({ itemId: '', qtd: null, preco: null }); salvar(); render(); },
    delCampItem: el => { campAtual().c.itens.splice(+el.dataset.k, 1); salvar(); render(); },
    addInv: () => { campAtual().c.investimentos.push({ desc: '', valor: null }); salvar(); render(); },
    delInv: el => { campAtual().c.investimentos.splice(+el.dataset.k, 1); salvar(); render(); },
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'SELECT') return;
    if (e.target.closest('input,select') && el.tagName === 'TR') return;
    const f = ACT[el.dataset.act]; if (f) { e.preventDefault(); f(el); }
  });
  function aoMudar(e) {
    const el = e.target;
    if (el.dataset.actSel) { ACT.ir({ dataset: { v: el.value } }); return; }
    const path = el.dataset.path; if (!path) return;
    const t = el.dataset.tipo;
    let v;
    if (t === 'bool') v = el.checked;
    else if (t === 'txt' || t === 'sel' || t === 'data') v = el.value;
    else { v = parse(el.value); if (t === 'pct' && v !== null) v = v / 100; }
    setP(path, v);
    if (path.startsWith('campanhas.') && path.includes('.cenarios.') && v === null) setP(path, 0);
    salvar();
    if (e.type === 'change' && (el.dataset.refazer || el.dataset.refazerLista)) { render(); return; }
    atualizar();
  }
  document.addEventListener('input', e => { if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') aoMudar(e); });
  document.addEventListener('change', e => {
    if (e.target.id === 'arquivo') {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => {
        try { const d = JSON.parse(t); if (d.v !== 1 || !d.clinica) throw new Error(); S = d; S.ui = { view: 'painel', editando: null, insumos: false }; salvar(); render(); toast('Cópia aberta'); }
        catch (err) { alert('Este arquivo não é uma cópia da Numit Profit Calculator.'); }
        e.target.value = '';
      });
      return;
    }
    if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox' || e.target.type === 'date' || e.target.dataset.refazerLista) aoMudar(e);
  });

  render();
})();
