// node testes/testar_motor.js · confere o motor contra o caso do briefing e os números da planilha demonstrativa
const M = require('../motor.js');
const E = JSON.parse(JSON.stringify(require('../exemplo.js')));
let falhas = 0;
function eq(nome, a, b, tol = 0.01) {
  const okk = (a === b) || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= tol);
  if (!okk) falhas++;
  console.log(`${okk ? 'ok   ' : 'FALHA'} ${nome}: ${a}${okk ? '' : '  (esperado ' + b + ')'}`);
}
const item = id => E.itens.find(i => i.id === id);
eq('V (despesas variáveis)', M.despVar(E.clinica), 0.10, 1e-9);
eq('custo fixo por minuto', M.custoFixoMinuto(E.clinica), 3.352272, 1e-5);

// caso do briefing: preço 3.000, custo 1.200, V 10%, margem mínima 35%
const a = M.analisar(item('p3'), E);
eq('bio custo direto', a.C, 1200);
eq('bio MC', a.mc, 1500);
eq('bio MC %', a.pct, 0.5, 1e-9);
eq('bio preço mínimo', a.precoMinimo, 2181.82);
eq('bio desconto máximo', M.descontoMaximo(a), 0.272727, 1e-5);
const d20 = M.desconto(a, 0.2, 10), d30 = M.desconto(a, 0.3, 10);
eq('20%: preço', d20.preco, 2400); eq('20%: MC', d20.mc, 960); eq('20%: margem', d20.m, 0.4, 1e-9);
eq('20%: vendas para compensar', d20.vendasNecessarias, 16); eq('20%: status', d20.status.nivel, 'atencao');
eq('30%: preço', d30.preco, 2100); eq('30%: MC', d30.mc, 690); eq('30%: margem', d30.m, 0.328571, 1e-5);
eq('30%: status', d30.status.nivel, 'abaixo'); eq('30%: vendas', d30.vendasNecessarias, 22);
eq('bio resultado após rateio', a.resultado, 1298.86);

// mesmos números da planilha demonstrativa
eq('facial custo', M.custoItem(item('p1'), E), 935.8);
eq('toxina custo', M.custoItem(item('p2'), E), 528.64);
eq('tecnologia facial custo', M.custoItem(item('p4'), E), 138.80);
eq('drenagem MC', M.analisar(item('p7'), E).mc, -0.8);
eq('drenagem status', M.analisar(item('p7'), E).status.nivel, 'critico');
const pr = M.analisar(item('r1'), E);
eq('protocolo custo', pr.C, 1226.79); eq('protocolo MC', pr.mc, 3633.21); eq('protocolo minutos', pr.min, 380);
eq('protocolo soma individuais', M.somaPrecosIndividuais(item('r1'), E), 4160);

// pagamento
const p10 = M.pagamento(a, E.clinica, 'Crédito em 10 parcelas', 0, true);
eq('10x antecipado MC', p10.mc, 1026); eq('10x fluxo mês 1', p10.fluxo[0], 2451);
eq('PIX equivalente ao 10x', M.pixEquivalente(a, E.clinica, p10.mc), 0.197838, 1e-5);
const p6 = M.pagamento(a, E.clinica, 'Crédito em 6 parcelas', 0, false);
eq('6x fluxo mensal', p6.fluxo[0], 465); eq('6x mês 7', p6.fluxo[6], 0);

// reajuste
const tox = M.analisar(item('p2'), E), rj = M.reajuste(tox, 0.08, null, null);
eq('reajuste novo preço', rj.precoPreservar, 1944); eq('reajuste %', rj.reajustePct, 0.08, 1e-6); eq('perda por atendimento', rj.perda, -42.29);

// campanha
const c1 = M.campanha(E.campanhas[0], E);
eq('campanha faturamento', c1.fat, 98160); eq('campanha MC', c1.mc, 52896.56); eq('campanha resultado', c1.res, 40896.56);
eq('campanha ROI', c1.roi, 3.408, 1e-3); eq('campanha PE', c1.equilibrio, 13); eq('vendas para a meta', c1.vendasMeta, 49);
eq('capacidade', c1.capacidade, 0.6528, 1e-3);
eq('cenário conservador', c1.cenario(0.7, 0, 1).res, 25027.59); eq('cenário otimista', c1.cenario(1.3, 0, 1.1).res, 55565.53);
const c2 = M.campanha(E.campanhas[1], E);
eq('campanha sem investimento ROI', c2.roi, null); eq('campanha sem investimento PE', c2.equilibrio, null);

// bordas
eq('insumo qtd zero', M.statusInsumo({ qtd: 0, valor: 10 }, 180, new Date()), 'Quantidade inválida');
eq('insumo desperdício 100%', M.custoInsumo({ qtd: 10, valor: 10, desperdicio: 1 }), null);
eq('margem inviável', M.precoPara(100, 0.1, 0.95), null);
const vazio = { clinica: { fixos: [], taxas: {} }, itens: [], insumos: [] };
eq('clínica vazia: V', M.despVar(vazio.clinica), 0); eq('clínica vazia: custo/min', M.custoFixoMinuto(vazio.clinica), 0);
eq('sem margens: status', M.analisar({ tipo: 'proc', preco: 100, custos: [] }, vazio).status.nivel, 'cfg');

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes passaram.');
process.exit(falhas ? 1 : 0);
