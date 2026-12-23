/* Cálculos de desempenho, índice de prioridade, revisões e projeção. Nada aqui mexe na tela. */
const ERROS = ['Falta de conhecimento teórico', 'Interpretação equivocada do enunciado', 'Confusão entre conceitos', 'Desconhecimento da legislação', 'Desatenção', 'Dúvida entre alternativas', 'Falta de conhecimento jurisprudencial'];
const REMEDIO = ['Volte à teoria do assunto antes de fazer mais questões e refaça as erradas depois.', 'Sublinhe o comando e o que o caso realmente informa. Responda com suas palavras antes de ler as alternativas.', 'Monte um quadro comparativo dos conceitos que você trocou e revise-o nas revisões do assunto.', 'Leia a lei seca do assunto, com atenção a prazos, exceções e expressões como “salvo” e “vedado”.', 'Faça blocos menores com tempo marcado e confira o comando (“correta” ou “incorreta”) antes de assinalar.', 'Escreva por que cada uma das duas alternativas finais está certa ou errada. A diferença costuma estar em uma palavra.', 'Leia as súmulas e teses do STF e do STJ sobre o assunto e registre a tese em uma frase.'];
const FATORES = {rel: 'Peso e relevância da disciplina', err: 'Erros e baixo aproveitamento', imp: 'Importância do assunto no edital', tmp: 'Tempo sem contato', prox: 'Proximidade da prova', vol: 'Conteúdo ainda não estudado'};
const FDIF = {1: 1.25, 2: 1, 3: .8};                    // errar questão fácil pesa mais que errar difícil

const Motor = {
  /* Junta registros do TEC, simulados e revisões em uma só base de evidências */
  stat() {
    if (this._v === Store.ver && this._dia === hoje()) return this._s;
    const s = {n: 0, ok: 0, min: 0, d: {}, a: {}, dia: {}, ev: [], te: Array(7).fill(0), teD: {}}, D = Conc.D;
    for (const d in D) s.d[d] = {n: 0, ok: 0, min: 0, ult: null, ev: []};
    const A = (d, a) => s.a[d + ':' + a] || (s.a[d + ':' + a] = {d, a, n: 0, ok: 0, ult: null, ev: [], sub: {}}), Dd = x => s.dia[x] || (s.dia[x] = {n: 0, ok: 0, min: 0, md: {}});
    const toca = (o, dia) => { if (!o.ult || dia > o.ult) o.ult = dia; };
    const tempo = (dia, d, min) => { if (!(min > 0)) return; const y = Dd(dia); y.min += min; s.min += min; if (D[d]) { s.d[d].min += min; y.md[d] = (y.md[d] || 0) + min; } };
    const evid = e => {
      if (!D[e.d] || !(e.n > 0)) return; const x = s.d[e.d], y = Dd(e.dia); s.n += e.n; s.ok += e.ok; x.n += e.n; x.ok += e.ok; y.n += e.n; y.ok += e.ok; x.ev.push(e); s.ev.push(e); toca(x, e.dia);
      if (e.a) { const z = A(e.d, e.a); z.n += e.n; z.ok += e.ok; z.ev.push(e); toca(z, e.dia); if (e.s) { const w = z.sub[e.s] || (z.sub[e.s] = {n: 0, ok: 0}); w.n += e.n; w.ok += e.ok; } }
      if (e.te) { const T = s.teD[e.d] || (s.teD[e.d] = Array(7).fill(0)); e.te.forEach((q, i) => { s.te[i] += +q || 0; T[i] += +q || 0; }); }
    };
    for (const r of Conc.meus('reg')) { evid({dia: r.dia, d: r.d, a: r.a, s: r.s, n: r.n, ok: r.ok, dif: r.dif, te: r.te, o: 'reg'}); tempo(r.dia, r.d, r.min); }
    for (const r of Conc.meus('rev')) if (r.st === 'c') { evid({dia: r.feita, d: r.d, a: r.a, n: r.n, ok: r.ok, dif: 2, o: 'rev'}); if (D[r.d]) { toca(s.d[r.d], r.feita); toca(A(r.d, r.a), r.feita); } }
    for (const x of Conc.meus('ses')) { tempo(x.dia, x.d, x.min); if (D[x.d]) { toca(s.d[x.d], x.dia); if (x.a) toca(A(x.d, x.a), x.dia); } }
    for (const x of Conc.meus('sim')) if (x.fim) {
      const dia = x.dia; if (x.ext) { const T = x.ext.reduce((q, e) => q + e.n, 0) || 1; for (const e of x.ext) { evid({dia, d: e.d, a: '', n: e.n, ok: e.ok, dif: 2, o: 'sim'}); tempo(dia, e.d, (x.gasto || 0) / 60 * e.n / T); } continue; }
      for (const id of x.qs) { const q = Q.de(id); if (!q) continue; const e = x.resp[id], ok = e === q.g ? 1 : 0, te = Array(7).fill(0); if (!ok && x.te?.[id] != null) te[x.te[id]] = 1; evid({dia, d: q.d, a: Conc.assunto(q.d, q.c), s: q.c, n: 1, ok, dif: q.dif, te, o: 'sim'}); tempo(dia, q.d, (x.tq?.[id] || 0) / 60); }
    }
    for (const x of Conc.meus('dsc')) if (x.nota != null) { tempo(x.dia, x.d, (x.seg || 0) / 60); if (D[x.d]) { toca(s.d[x.d], x.dia); if (x.a) toca(A(x.d, x.a), x.dia); } }
    s.ed = this.edital(); s.ev.sort((a, b) => a.dia < b.dia ? -1 : 1);
    this._v = Store.ver; this._dia = hoje(); return this._s = s;
  },
  edital() {                                            // quanto do conteúdo programático já foi estudado
    const o = {tot: 0, f: 0, d: {}, pts: 0, ptsF: 0};
    for (const d in Conc.D) { const T = Conc.arvore(d); let f = 0; for (const a of T.assuntos) f += Est.feitos(d, a).length; const t = T.folhas.length, p = Conc.pts(d); o.d[d] = {tot: t, f, p: t ? f / t : 0}; o.tot += t; o.f += f; o.pts += p; o.ptsF += t ? p * f / t : 0; }
    o.p = o.tot ? o.f / o.tot : 0; o.pp = o.pts ? o.ptsF / o.pts : 0; return o;
  },
  /* Erro recente e qualificado: meia-vida de 30 dias e ajuste pela dificuldade */
  erro(ev, dia = hoje()) { let ok = 0, er = 0, n = 0; for (const e of ev || []) { const w = .5 ** (Math.max(0, entre(e.dia, dia)) / 30), k = (e.n - e.ok) * (FDIF[e.dif] || 1); ok += w * e.ok; er += w * k; n += w * (e.ok + k); } return {er, n}; },
  recente(ev, dias = 30) { const de = mais(hoje(), -dias); let n = 0, ok = 0; for (const e of ev || []) if (e.dia > de) { n += e.n; ok += e.ok; } return n >= 5 ? ok / n : null; },
  taxa(x) { return x && x.n ? (this.recente(x.ev) ?? x.ok / x.n) : null; },
  erroD(s, d) { const e = this.erro(s.d[d]?.ev); return (e.er + 8 * .45) / (e.n + 8); },           // sem dados, supõe 45% de erro
  erroA(s, d, a) { const e = this.erro(s.a[d + ':' + a]?.ev); return (e.er + 5 * this.erroD(s, d)) / (e.n + 5); },

  /* Importância do assunto na disciplina, de 0 a 1, e de onde ela veio */
  importancia(d, a) {
    const T = Conc.arvore(d), e = Est.de(d, a);
    if (e.imp) return {v: e.imp / 3, f: 'definida por você'};
    const inc = T.assuntos.map(x => Est.de(d, x).inc?.n || 0), mi = Math.max(...inc);
    if (mi > 0 && e.inc?.n >= 0) return {v: Math.sqrt(e.inc.n / mi), f: 'pela incidência que você informou'};
    const mx = Math.max(1, ...T.assuntos.map(x => T.filhos(x).length)); return {v: Math.sqrt(T.filhos(a).length / mx), f: 'estimada pela quantidade de itens no edital'};
  },
  /* Índice de prioridade de 0 a 100. v permite simular dias futuros. */
  base() {                                              // partes do índice que não mudam ao simular os próximos dias
    const s = this.stat(), P = Store.cfg.pesos, soma = Object.values(P).reduce((a, b) => a + (+b || 0), 0) || 1, mx = Math.max(1, ...Object.keys(Conc.D).map(d => Conc.ptsT(d))), L = [];
    for (const d in Conc.D) { const rel = Math.sqrt(Conc.ptsT(d) / mx); for (const a of Conc.arvore(d).assuntos) { const im = this.importancia(d, a); L.push({k: d + ':' + a, d, a, rel, err: Math.min(1, this.erroA(s, d, a) / .6), imp: im.v, impF: im.f, tot: Conc.arvore(d).filhos(a).length}); } }
    return {L, P, soma, s};
  },
  indice(x, B, dia, ult, feitos) {
    const falta = Conc.at.prova ? entre(dia, Conc.at.prova) : 180, pr = lim(1 - falta / 180, 0, 1), vol = x.tot ? 1 - feitos / x.tot : 0;
    let tmp = ult ? lim(entre(ult, dia) / 21, 0, 1) : 1; if (feitos && vol > 0 && entre(ult || dia, dia) > 0) tmp = Math.max(tmp, .4);   // assunto pela metade não fica esquecido
    const f = {rel: x.rel, err: x.err, imp: x.imp, tmp, prox: pr * (.4 + .6 * x.rel), vol}; let t = 0; const p = {};
    for (const k in f) { p[k] = f[k] * (+B.P[k] || 0) / B.soma * 100; t += p[k]; }
    return {t, p, f};
  },
  ranking(dia = hoje()) { const B = this.base(), s = B.s; return B.L.map(x => ({...x, ...this.indice(x, B, dia, s.a[x.k]?.ult, Est.feitos(x.d, x.a).length)})).sort((a, b) => b.t - a.t); },

  /* ---- Revisões espaçadas ---- */
  gerarRev(d, a, dia, pct = null) {                     // um ciclo por vez em cada assunto
    const c = Store.cfg, id = Conc.id, h = hoje(), prova = Conc.at.prova; if (!c.revAuto || !d || !a) return 0;
    if (Conc.meus('rev').some(r => r.d === d && r.a === a && r.st !== 'c')) return 0;
    const usados = new Set(); let n = 0;
    c.inter.forEach((q, i) => {
      let p = mais(dia, +q); if (p < h && entre(p, h) > 3) return;
      if (prova && prova > h && p >= prova) p = mais(prova, -2); if (usados.has(p) || p <= dia) return; usados.add(p);
      const x = `${id}:${d}:${a}:${dia}:${i + 1}`; Store.por('rev', x, {id: x, c: id, d, a, orig: dia, prev: p, et: i + 1, st: 'p', pct0: pct}); n++;
    });
    return n;
  },
  revs(dia = hoje()) {
    const s = this.stat(), L = Conc.meus('rev').filter(r => r.st !== 'c' && Conc.D[r.d]).map(r => ({...r, pct: this.taxa(s.a[r.d + ':' + r.a]), atraso: Math.max(0, entre(r.prev, dia))}));
    const ord = (x, y) => (y.atraso > 0) - (x.atraso > 0) || (x.pct ?? .55) - (y.pct ?? .55) || Conc.ptsT(y.d) - Conc.ptsT(x.d) || (x.prev < y.prev ? -1 : 1);   // atrasadas, do dia, menor acerto, maior peso
    return {hoje: L.filter(r => r.prev <= dia).sort(ord), depois: L.filter(r => r.prev > dia).sort((a, b) => a.prev < b.prev ? -1 : 1)};
  },
  concluirRev(id, {n = 0, ok = 0, obs = '', dia = hoje()}) {
    const r = S().rev[id], pct = n > 0 ? ok / n : null, corte = Store.cfg.corte / 100; Store.por('rev', id, {...r, st: 'c', feita: dia, n, ok, obs});
    let ref = 0; if (pct != null && pct < corte && !Conc.meus('rev').some(x => x.d === r.d && x.a === r.a && x.st !== 'c' && x.prev <= mais(dia, 3))) { const x = `${Conc.id}:${r.d}:${r.a}:${dia}:R`; let p = mais(dia, 3); const pv = Conc.at.prova; if (pv && pv > dia && p >= pv) p = mais(pv, -1); if (p > dia) { Store.por('rev', x, {id: x, c: Conc.id, d: r.d, a: r.a, orig: dia, prev: p, et: 0, st: 'p'}); ref = 1; } }
    return ref;
  },

  /* ---- Projeção de nota e situação nos mínimos ---- */
  projecao() {
    const s = this.stat(), c = Conc.at, o = {g: [], pts: 0, med: 0, tot: 0, faltam: [], zero: []};
    for (const g of c.grupos || []) { const x = {...g, pts: 0, med: 0, tot: 0}; for (const d in Conc.D) if (Conc.D[d].g === g.id) { const p = Conc.pts(d); x.tot += p; if (s.d[d].n >= 5) { x.pts += p * this.taxa(s.d[d]); x.med += p; } } x.p = x.med ? x.pts / x.med : null; o.g.push(x); }
    for (const d in Conc.D) { const p = Conc.pts(d); o.tot += p; if (s.d[d].n >= 5) { const t = this.taxa(s.d[d]); o.pts += p * t; o.med += p; if (t === 0) o.zero.push(d); } else o.faltam.push(d); }
    o.p = o.med ? o.pts / o.med : null; o.cob = o.tot ? o.med / o.tot : 0; return o;
  },
  periodo(de, ate) {
    const s = this.stat(), o = {n: 0, ok: 0, min: 0, dias: 0, d: {}, a: {}, te: Array(7).fill(0)};
    for (const k in s.dia) if (k >= de && k <= ate) { o.min += s.dia[k].min; if (s.dia[k].min || s.dia[k].n) o.dias++; }
    for (const e of s.ev) if (e.dia >= de && e.dia <= ate) { o.n += e.n; o.ok += e.ok; const x = o.d[e.d] || (o.d[e.d] = {n: 0, ok: 0}); x.n += e.n; x.ok += e.ok; if (e.a) { const y = o.a[e.d + ':' + e.a] || (o.a[e.d + ':' + e.a] = {d: e.d, a: e.a, n: 0, ok: 0}); y.n += e.n; y.ok += e.ok; } e.te?.forEach((q, i) => o.te[i] += +q || 0); }
    o.p = o.n ? o.ok / o.n : null; return o;
  },
  serie(tipo, qtd) {                                    // blocos de dia, semana ou mês, para os gráficos
    const h = hoje(), L = [];
    for (let i = qtd - 1; i >= 0; i--) {
      let de, ate, x; if (tipo === 'dia') { de = ate = mais(h, -i); x = dm(de); } else if (tipo === 'sem') { de = mais(segunda(h), -7 * i); ate = mais(de, 6); x = dm(de); } else { const d = dataDe(h); d.setDate(1); d.setMonth(d.getMonth() - i); de = iso(d); d.setMonth(d.getMonth() + 1); d.setDate(0); ate = iso(d); x = de.slice(5, 7) + '/' + de.slice(2, 4); }
      L.push({x, de, ate, ...this.periodo(de, ate)});
    }
    return L;
  }
};
