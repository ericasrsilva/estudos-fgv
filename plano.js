/* Planejamento: o que estudar hoje, por que e por quanto tempo. */
const Plano = {
  id: dia => Conc.id + ':' + dia,
  agenda: dia => Conc.meus('ag').filter(x => x.dia === dia),
  horas(dia) { const L = this.agenda(dia); if (L.some(x => x.tp === 'folga')) return 0; const h = L.find(x => x.tp === 'horas'); return h ? +h.h || 0 : +Store.cfg.hs[dataDe(dia).getDay()] || 0; },
  /* Fatia de tempo de cada disciplina: pontos na prova (atenuados, para não sumirem as menores) e nível de erro */
  fatias(s = Motor.stat()) { const o = {}; let t = 0; for (const d in Conc.D) { if (!Conc.ptsT(d)) continue; o[d] = Conc.ptsT(d) ** .7 * (.6 + Motor.erroD(s, d)); t += o[d]; } for (const d in o) o[d] /= t || 1; return o; },

  /* Estado de partida: real, copiado para poder simular os próximos dias */
  estado() {
    const s = Motor.stat(), V = {ult: {}, f: {}, md: {}, rev: {}, s, B: Motor.base(), fat: this.fatias(s)}, h = hoje(), q = Store.cfg.minQ;
    for (const x of V.B.L) { V.ult[x.k] = s.a[x.k]?.ult || null; V.f[x.k] = new Set(Est.feitos(x.d, x.a)); }
    for (let i = 0; i < 10; i++) { const k = mais(h, -i), y = s.dia[k]; V.md[k] = {}; if (y) for (const d in y.md) V.md[k][d] = y.md[d]; }
    for (const r of Conc.meus('reg')) if (!r.min && V.md[r.dia]) V.md[r.dia][r.d] = (V.md[r.dia][r.d] || 0) + r.n * q;
    for (const r of Conc.meus('rev')) if (r.st !== 'c') { const k = r.prev < h ? h : r.prev; V.rev[k] = (V.rev[k] || 0) + 1; }
    return V;
  },
  porque(x, V, dia) {                                   // justificativa em frases curtas, só com dados que existem
    const s = V.s, d = x.d, L = [], tx = Motor.taxa(s.a[x.k]), td = Motor.taxa(s.d[d]), T = Conc.total(), ult = V.ult[x.k], disc = Conc.at.discDe === d && Conc.at.ptsDisc;
    L.push(`${nomeD(d)} vale ${num(Conc.ptsT(d))} dos ${num(T)} pontos (${pc(Conc.ptsT(d) / T)})${disc ? ', contando a discursiva' : ''}.`);
    if (tx != null) L.push(`Seu aproveitamento no assunto é de ${pc(tx)}, em ${pl(s.a[x.k].n, 'questão', 'questões')}.`); else if (td != null) L.push(`Seu aproveitamento na disciplina é de ${pc(td)}, em ${pl(s.d[d].n, 'questão', 'questões')}. Este assunto ainda não tem registros.`); else L.push('Ainda não há questões registradas. O primeiro bloco também serve para medir seu nível.');
    L.push(ult ? `Último contato há ${pl(Math.max(0, entre(ult, dia)), 'dia', 'dias')}.` : 'Você ainda não estudou este assunto.');
    const sb = Object.entries(s.a[x.k]?.sub || {}).filter(([, y]) => y.n - y.ok >= 2).sort((p, q) => (q[1].n - q[1].ok) - (p[1].n - p[1].ok))[0]; if (sb) L.push(`Mais erros em “${nomeS(d, sb[0], x.a)}”: ${sb[1].n - sb[1].ok} de ${sb[1].n}.`);
    const te = s.teD[d]; if (te) { const m = Math.max(...te); if (m >= 2) L.push(`Erro mais comum na disciplina: ${ERROS[te.indexOf(m)].toLowerCase()}.`); }
    const falta = x.tot - V.f[x.k].size; if (falta) L.push(`${falta === x.tot ? 'Nenhum dos ' + x.tot : 'Faltam ' + falta + ' dos ' + x.tot} itens do edital neste assunto ${falta === x.tot ? 'foi estudado' : ''}`.trim() + '.');
    const rv = Conc.meus('rev').filter(r => r.st !== 'c' && r.d === d && r.prev <= dia).length; if (rv) L.push(`Há ${pl(rv, 'revisão pendente', 'revisões pendentes')} na disciplina.`);
    return L;
  },
  /* Um dia: revisões primeiro, depois simulado ou discursiva da rotina, depois os blocos por prioridade */
  dia(dia, V, {fora = [], evita = [], usados = [], min, semRev, fixos = []} = {}) {
    const c = Store.cfg, prova = Conc.at.prova, B = [], ag = this.agenda(dia), sem = dataDe(dia).getDay(); if (prova && dia >= prova) return B;
    let M = min ?? Math.round(this.horas(dia) * 60); if (M < 15) return B; const M0 = M, tem = tp => fixos.some(b => b.tp === tp), fim = prova && entre(dia, prova) <= c.final;
    const nr = V.rev[dia] || 0; if (nr && !semRev) { const cabe = Math.max(1, Math.floor(M * .35 / c.minRev)), n = Math.min(nr, cabe); B.push({tp: 'rev', min: Math.min(M, n * c.minRev), n, sobra: nr - n}); M -= Math.min(M, n * c.minRev); }
    if (!tem('sim') && (ag.some(x => x.tp === 'sim') || sem === +c.simDia) && M >= 50) { const m = Math.min(300, Math.floor(M * .65 / 10) * 10); B.push({tp: 'sim', min: m, n: Math.max(10, Math.round(m / 2.6 / 5) * 5)}); M -= m; }
    if (!tem('disc') && Conc.at.ptsDisc && (ag.some(x => x.tp === 'disc') || sem === +c.discDia) && M >= 60) { B.push({tp: 'disc', min: 60, d: Conc.at.discDe}); M -= 60; }
    const us = new Set(usados), rk = V.B.L.map(x => ({x, i: Motor.indice(x, V.B, dia, V.ult[x.k], V.f[x.k].size)}));
    const melhor = {}; for (const r of rk) { if (fora.includes(r.x.k) || !V.fat[r.x.d]) continue; if (!melhor[r.x.d] || r.i.t > melhor[r.x.d].i.t) melhor[r.x.d] = r; }
    const J = {}; let tot = 0; for (let i = 0; i < 10; i++) { const y = V.md[mais(dia, -i)]; for (const d in y || {}) { J[d] = (J[d] || 0) + y[d]; tot += y[d]; } }
    let volta = 0;
    while (M >= 20 && volta++ < 14) {
      let L = Object.keys(melhor).filter(d => !us.has(d) && !evita.includes(d)); if (!L.length) { L = Object.keys(melhor).filter(d => !us.has(d)); if (!L.length) { if (B.filter(b => b.tp === 'est').length >= Object.keys(melhor).length * 2 || !Object.keys(melhor).length) break; us.clear(); for (const r of rk) if (!B.some(b => b.tp === 'est' && b.d + ':' + b.a === r.x.k) && !fora.includes(r.x.k) && V.fat[r.x.d] && (B.some(b => b.d + ':' + b.a === melhor[r.x.d]?.x.k) || r.i.t > melhor[r.x.d].i.t)) melhor[r.x.d] = r; continue; } }
      const nota = d => { const alvo = V.fat[d] * (tot + 180), def = (alvo - (J[d] || 0)) / Math.max(alvo, 1); return melhor[d].i.t * .5 + 50 * lim(def, -1, 1); };      // metade prioridade, metade equilíbrio entre matérias
      const d = L.sort((p, q) => nota(q) - nota(p))[0], r = melhor[d], x = r.x; let m = Math.min(M, fim ? Math.min(50, c.bloco) : +c.bloco); if (M - m < 25) m = M; m = Math.min(m, 120);
      const T = Conc.arvore(d), pend = T.filhos(x.a).filter(f => !V.f[x.k].has(f)), fraco = r.i.f.err > .75, novo = pend.length > 0;
      let teo = novo ? (fim ? .35 : .6) : fraco ? .4 : .2; teo = Math.round(m * teo / 5) * 5; const subs = novo ? pend.slice(0, Math.max(1, Math.round(teo / c.minSub))) : [];
      B.push({tp: 'est', d, a: x.a, min: m, teo, q: Math.max(4, Math.round((m - teo) / c.minQ)), subs, ix: Math.round(r.i.t), p: Object.fromEntries(Object.entries(r.i.p).map(([k, v]) => [k, Math.round(v * 10) / 10])), impF: x.impF, pq: dia === hoje() ? this.porque(x, V, dia) : []});
      us.add(d); J[d] = (J[d] || 0) + m; tot += m; M -= m;
    }
    return B;
  },
  aplicar(V, dia, B) {                                  // supõe o dia cumprido
    const y = V.md[dia] || (V.md[dia] = {}); let sobra = 0;
    for (const b of B) {
      if (b.tp === 'rev') sobra = b.sobra || 0;
      if (b.tp === 'est') { const k = b.d + ':' + b.a; if (!V.f[k]) continue; if (!b.ok) y[b.d] = (y[b.d] || 0) + b.min; const nova = !V.agR?.has(k); V.ult[k] = dia; b.subs.forEach(f => V.f[k].add(f)); if (nova && !b.ok) { (V.agR ||= new Set()).add(k); Store.cfg.inter.forEach(q => { const p = mais(dia, +q); V.rev[p] = (V.rev[p] || 0) + 1; }); } }
    }
    if (sobra) { const p = mais(dia, 1); V.rev[p] = (V.rev[p] || 0) + sobra; }
  },
  simular(ate) {
    const ch = Store.ver + ate + hoje(); if (this._ch === ch) return this._r;
    const V = this.estado(), o = {}; V.agR = new Set(Conc.meus('rev').filter(r => r.st !== 'c').map(r => r.d + ':' + r.a)); let dia = hoje();
    for (let i = 0; i < 400 && dia <= ate; i++, dia = mais(dia, 1)) { const B = i ? this.dia(dia, V) : this.hoje(); o[dia] = B; this.aplicar(V, dia, B); }
    let pts = 0, f = 0; for (const d in Conc.D) { const T = Conc.arvore(d), p = Conc.pts(d); pts += p; let n = 0; for (const a of T.assuntos) n += V.f[d + ':' + a]?.size || 0; f += T.folhas.length ? p * n / T.folhas.length : 0; }
    this._ch = ch; return this._r = {dias: o, cob: pts ? Math.min(1, f / pts) : 0};
  },

  /* O plano de hoje fica guardado. O que já foi feito ou começado permanece; o resto se ajusta aos resultados. */
  hoje() { const g = S().pl[this.id(hoje())]; if (g) return g.b; if (this._pv === Store.ver + hoje() + Conc.id) return this._pb; this._pb = this.dia(hoje(), this.estado()); this._pv = Store.ver + hoje() + Conc.id; return this._pb; },
  guardar(b, m = {}) { const id = this.id(hoje()); Store.por('pl', id, {...(S().pl[id] || {fora: []}), id, c: Conc.id, dia: hoje(), b, ...m}); },
  abrir() { if (Store.pronto && !S().pl[this.id(hoje())]) { const b = this.hoje(); if (b.length) this.guardar(b); } },
  tocado(b) { return b.tp === 'est' && Motor.stat().a[b.d + ':' + b.a]?.ult === hoje(); },
  recalcular({tudo} = {}) {
    const id = this.id(hoje()), g = S().pl[id]; if (!g) return this.abrir();
    const ant = JSON.stringify(g.b), fixos = g.b.filter(b => b.ok || (!tudo && this.tocado(b))), rest = Math.round(this.horas(hoje()) * 60) - fixos.reduce((s, b) => s + b.min, 0);
    const V = this.estado(), novo = this.dia(hoje(), V, {fora: [...(g.fora || []), ...fixos.filter(b => b.tp === 'est').map(b => b.d + ':' + b.a)], usados: fixos.filter(b => b.d && b.tp === 'est').map(b => b.d), min: Math.max(0, rest), fixos}), b = [...fixos, ...novo]; b.sort((x, y) => (y.tp === 'rev') - (x.tp === 'rev'));
    if (JSON.stringify(b) !== ant) { this.guardar(b); return true; } return false;
  },
  trocar(i) {
    const g = S().pl[this.id(hoje())], b = g.b[i], fora = [...new Set([...(g.fora || []), ...g.b.filter(x => x.tp === 'est').map(x => x.d + ':' + x.a)])], us = g.b.filter((x, j) => j !== i && x.tp === 'est').map(x => x.d), V = this.estado(), f = o => this.dia(hoje(), V, {fora, usados: us, min: b.min, semRev: 1, fixos: [{tp: 'sim'}, {tp: 'disc'}], ...o}).find(x => x.tp === 'est'), n = f({evita: [b.d]}); if (!n) return null;
    const B = structuredClone(g.b); B[i] = {...n, min: b.min}; this.guardar(B, {fora: [...new Set([...(g.fora || []), b.d + ':' + b.a])]}); return n;
  },
  concluir(i) {
    const B = structuredClone(this.hoje()), b = B[i], h = hoje(), id = 'pl-' + this.id(h) + '-' + i + '-' + (b.d || b.tp); let rv = 0;
    if (b.ok) {                                         // desfazer
      b.ok = 0; if (b.ses && S().ses[b.ses]) Store.tirar('ses', b.ses); if (b.ant) { const s = {...(Est.de(b.d, b.a).sub || {})}; b.ant.forEach(f => delete s[f]); Est.mud(b.d, b.a, {sub: s}); } (b.rv || []).forEach(x => S().rev[x]?.st === 'p' && Store.tirar('rev', x)); delete b.ses; delete b.ant; delete b.rv;
    } else {
      b.ok = Date.now();
      if (b.tp === 'est') {
        const ja = Conc.meus('ses').filter(x => x.dia === h && x.d === b.d && x.a === b.a).reduce((s, x) => s + x.min, 0) + Conc.meus('reg').filter(x => x.dia === h && x.d === b.d && x.a === b.a).reduce((s, x) => s + (+x.min || 0), 0), falta = b.min - ja;
        if (falta >= 5) { Store.por('ses', id, {id, c: Conc.id, d: b.d, a: b.a, dia: h, min: falta, tp: 'plano', cr: Date.now()}); b.ses = id; }
        b.ant = b.subs.filter(f => !Est.de(b.d, b.a).sub?.[f]); if (b.ant.length) Est.marcar(b.d, b.a, b.ant);
        const antes = new Set(Object.keys(S().rev)); rv = Motor.gerarRev(b.d, b.a, h); b.rv = Object.keys(S().rev).filter(x => !antes.has(x));
      }
    }
    this.guardar(B); return {b, rv};
  }
};
