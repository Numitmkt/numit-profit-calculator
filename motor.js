/* Numit Profit Calculator · motor de cálculo
   Funções puras, sem interface. As mesmas fórmulas da planilha (ver Documentação Técnica Interna).
   P = preço · C = custos diretos · V = despesas variáveis sobre o preço · M = margem desejada. Percentuais em decimal. */
(function (raiz) {
  const MODALIDADES = [
    ['PIX', 1], ['Dinheiro', 1], ['Cartão de débito', 1], ['Crédito à vista', 1], ['Crédito em 2 parcelas', 2],
    ['Crédito em 3 parcelas', 3], ['Crédito em 4 parcelas', 4], ['Crédito em 5 parcelas', 5], ['Crédito em 6 parcelas', 6],
    ['Crédito em 10 parcelas', 10], ['Crédito em 12 parcelas', 12], ['Parcelamento personalizado', 8],
  ];
  const n = x => (typeof x === 'number' && isFinite(x) ? x : 0);
  const ok = x => typeof x === 'number' && isFinite(x);

  // ---------- clínica
  function custoFixoTotal(c) { return (c.fixos || []).reduce((s, f) => s + n(f.valor), 0); }
  function custoFixoMinuto(c) { return ok(c.horas) && c.horas > 0 ? custoFixoTotal(c) / c.horas / 60 : 0; }
  function parcelas(c, mod) {
    if (mod === 'Parcelamento personalizado') return Math.max(1, Math.round(n(c.parcPersonalizado) || 8));
    const m = MODALIDADES.find(x => x[0] === mod); return m ? m[1] : 1;
  }
  function taxa(c, mod) { const t = (c.taxas || {})[mod] || {}; return { op: n(t.taxa), antec: n(t.antec) }; }
  function taxaReferencia(c) { const t = taxa(c, c.modRef || 'Crédito à vista'); return t.op + (c.antecRef ? t.antec : 0); }
  function despVar(c) { return n(c.imposto) + n(c.comissao) + n(c.outras) + taxaReferencia(c); }
  function margensOk(c) { return ok(c.mmin) && ok(c.mideal) && c.mideal >= c.mmin; }

  // ---------- insumos e itens
  function custoInsumo(i) {
    const q = n(i.qtd) * (1 - n(i.desperdicio));
    if (!(n(i.qtd) > 0) || n(i.desperdicio) >= 1) return null;
    return (n(i.valor) + n(i.frete)) / q;
  }
  function statusInsumo(i, dias, hoje) {
    if (!(n(i.qtd) > 0)) return 'Quantidade inválida';
    if (n(i.desperdicio) >= 1) return 'Desperdício inválido';
    if (!(n(i.valor) > 0)) return 'Informe o valor';
    if (i.atualizado) {
      const d = (hoje - new Date(i.atualizado + 'T12:00:00')) / 864e5;
      if (d > (dias || 180)) return 'Custo desatualizado';
    }
    return 'OK';
  }
  function custoLinha(l, insumos) {
    let unit = n(l.valor);
    if (l.insumoId) { const i = insumos.find(x => x.id === l.insumoId); unit = i ? n(custoInsumo(i)) : 0; }
    return unit * (ok(l.qtd) ? l.qtd : 1);
  }
  function custoItem(item, est) {
    if (item.tipo === 'prot') {
      const base = (item.comp || []).reduce((s, k) => {
        const p = est.itens.find(x => x.id === k.procId);
        return s + (p ? custoItem(p, est) * (ok(k.sessoes) ? k.sessoes : 1) : 0);
      }, 0);
      return base + n(item.extras);
    }
    return (item.custos || []).reduce((s, l) => s + custoLinha(l, est.insumos || []), 0);
  }
  function minutosItem(item, est) {
    if (item.tipo === 'prot') {
      return (item.comp || []).reduce((s, k) => {
        const p = est.itens.find(x => x.id === k.procId);
        return s + (p ? n(p.minutos) * (ok(k.sessoes) ? k.sessoes : 1) : 0);
      }, 0);
    }
    return n(item.minutos);
  }
  function somaPrecosIndividuais(item, est) {
    return (item.comp || []).reduce((s, k) => {
      const p = est.itens.find(x => x.id === k.procId);
      return s + (p ? n(p.preco) * (ok(k.sessoes) ? k.sessoes : 1) : 0);
    }, 0);
  }

  // ---------- precificação
  function status(mc, pct, mmin, mideal, cfgOk) {
    if (cfgOk === false) return { nivel: 'cfg', texto: 'Defina suas margens em Minha clínica' };
    if (!ok(mc)) return { nivel: 'vazio', texto: 'Informe preço e custo' };
    if (mc <= 0) return { nivel: 'critico', texto: 'Crítico: cada venda dá prejuízo' };
    if (pct >= mideal) return { nivel: 'ok', texto: 'Saudável' };
    if (pct >= mmin) return { nivel: 'atencao', texto: 'Atenção: entre a mínima e a ideal' };
    return { nivel: 'abaixo', texto: 'Abaixo da margem mínima' };
  }
  function precoPara(C, V, M) { const d = 1 - V - n(M); return d > 0 ? C / d : null; }

  function analisar(item, est, sobrescrever) {
    const c = est.clinica, o = sobrescrever || {};
    const P = ok(o.preco) ? o.preco : n(item.preco);
    const C = ok(o.custo) ? o.custo : custoItem(item, est);
    const V = ok(o.V) ? o.V : despVar(c);
    const mmin = n(c.mmin), mideal = ok(item.margem) ? item.margem : n(c.mideal);
    const min = minutosItem(item, est);
    const rateio = min * custoFixoMinuto(c);
    const mc = P > 0 ? P * (1 - V) - C : null;
    const pct = P > 0 ? mc / P : null;
    return {
      P, C, V, mmin, mideal, min, rateio, mc, pct,
      despesasRS: P * V,
      equilibrio: 1 - V > 0 ? C / (1 - V) : null,
      precoMinimo: precoPara(C, V, mmin),
      precoIdeal: precoPara(C, V, mideal),
      resultado: c.rateio !== false && P > 0 ? mc - rateio : null,
      precoComFixos: c.rateio !== false ? precoPara(C + rateio, V, n(c.mres)) : null,
      status: P > 0 ? status(mc, pct, mmin, mideal, margensOk(c)) : { nivel: 'vazio', texto: 'Informe o preço' },
    };
  }

  // ---------- desconto
  function desconto(a, pct, vendas) {
    const preco = a.P * (1 - pct);
    const mc = preco * (1 - a.V) - a.C;
    const m = preco > 0 ? mc / preco : null;
    const vol = mc > 0 && ok(vendas) ? Math.ceil(vendas * a.mc / mc - 1e-9) : null;
    return { pct, preco, valor: a.P - preco, mc, m, perda: a.mc - mc, vendasNecessarias: vol,
      vendasAdicionais: vol === null ? null : vol - vendas, resultado: a.resultado === null ? null : mc - a.rateio,
      status: status(mc, m, a.mmin, a.mideal, true) };
  }
  function descontoMaximo(a) { return a.precoMinimo === null ? null : 1 - a.precoMinimo / a.P; }

  // ---------- pagamento
  function pagamento(a, c, mod, descMod, antecipa) {
    const t = taxa(c, mod), parc = parcelas(c, mod);
    const fin = t.op + (antecipa ? t.antec : 0);
    const outras = n(c.imposto) + n(c.comissao) + n(c.outras);
    const pago = a.P * (1 - n(descMod));
    const custoFin = pago * fin;
    const recebe = pago - custoFin;
    const mc = recebe - pago * outras - a.C;
    const m = pago > 0 ? mc / pago : null;
    const fluxo = [];
    for (let k = 1; k <= 12; k++) fluxo.push(antecipa ? (k === 1 ? recebe : 0) : (k <= parc ? recebe / parc : 0));
    return { mod, parc, fin, pago, parcela: pago / parc, custoFin, recebe, mc, m, fluxo,
      precoNecessario: precoPara(a.C, fin + outras, a.mideal), status: status(mc, m, a.mmin, a.mideal, true) };
  }
  function pixEquivalente(a, c, mcAlvo) {
    const t = taxa(c, 'PIX');
    const outras = n(c.imposto) + n(c.comissao) + n(c.outras);
    return 1 - (mcAlvo + a.C) / (a.P * (1 - t.op - outras));
  }

  // ---------- reajuste
  function reajuste(a, aumento, novoCusto, Vfut) {
    const Cn = ok(novoCusto) ? novoCusto : a.C * (1 + n(aumento));
    const Vf = ok(Vfut) ? Vfut : a.V;
    const mcAntes = a.mc, mcDepois = a.P * (1 - Vf) - Cn;
    const preservar = precoPara(Cn, Vf, a.pct);
    return { Cn, Vf, mcAntes, mcDepois, mAntes: a.pct, mDepois: mcDepois / a.P, perda: mcDepois - mcAntes,
      precoPreservar: preservar, reajustePct: preservar === null ? null : preservar / a.P - 1,
      precoDesejada: precoPara(Cn, Vf, a.mideal) };
  }

  // ---------- campanha
  function campanha(camp, est) {
    const c = est.clinica, V = despVar(c), cfm = custoFixoMinuto(c);
    const linhas = (camp.itens || []).map(l => {
      const it = est.itens.find(x => x.id === l.itemId);
      if (!it) return null;
      const qtd = n(l.qtd), cad = n(it.preco), preco = ok(l.preco) ? l.preco : cad, C = custoItem(it, est);
      const mcU = preco * (1 - V) - C, fat = qtd * preco, rl = fat * (1 - V), cd = qtd * C, mc = rl - cd, min = qtd * minutosItem(it, est);
      return { it, qtd, cad, preco, desc: cad > 0 ? 1 - preco / cad : 0, C, mcU, fat, rl, cd, mc, min,
        resultado: c.rateio !== false ? mc - min * cfm : null, status: status(mcU, preco > 0 ? mcU / preco : null, n(c.mmin), n(c.mideal), margensOk(c)) };
    }).filter(Boolean);
    const soma = k => linhas.reduce((s, l) => s + l[k], 0);
    const qtd = soma('qtd'), fat = soma('fat'), rl = soma('rl'), cd = soma('cd'), mc = soma('mc'), min = soma('min');
    const inv = (camp.investimentos || []).reduce((s, i) => s + n(i.valor), 0);
    const res = mc - inv;
    const horas = min / 60;
    return {
      linhas, qtd, fat, rl, cd, mc, inv, res, horas,
      m: fat > 0 ? mc / fat : null,
      roi: inv > 0 ? res / inv : null,
      ticket: qtd > 0 ? fat / qtd : null,
      equilibrio: inv > 0 && qtd > 0 && mc > 0 ? Math.ceil(inv / (mc / qtd) - 1e-9) : null,
      vendasMeta: ok(camp.meta) && qtd > 0 && fat > 0 ? Math.ceil(camp.meta / (fat / qtd) - 1e-9) : null,
      capacidade: ok(camp.capacidade) && camp.capacidade > 0 ? horas / camp.capacidade : null,
      cenario(vol, d, fi) {
        const mcS = vol * ((1 - n(d)) * rl - cd), invS = inv * n(fi);
        return { vendas: qtd * vol, fat: fat * vol * (1 - n(d)), mc: mcS, inv: invS, res: mcS - invS, roi: invS > 0 ? (mcS - invS) / invS : null };
      },
    };
  }

  const API = { MODALIDADES, custoFixoTotal, custoFixoMinuto, parcelas, taxa, taxaReferencia, despVar, margensOk,
    custoInsumo, statusInsumo, custoLinha, custoItem, minutosItem, somaPrecosIndividuais, status, precoPara, analisar,
    desconto, descontoMaximo, pagamento, pixEquivalente, reajuste, campanha };
  if (typeof module !== 'undefined') module.exports = API; else raiz.Motor = API;
})(this);
