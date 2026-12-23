/* Dados: memória, cópia no navegador e gravação na conta. Um documento por item, na área privada de quem usa. */
const COLS = {conc: 'concursos', dis: 'disciplinas', est: 'assuntos', reg: 'registros', rev: 'revisoes', ses: 'sessoes', q: 'questoes', sim: 'simulados', dsc: 'discursivas', pl: 'planos', ag: 'agenda', res: 'resumos', cfg: 'config'};
const CFG0 = {
  principal: 'rfb26', hs: [3, 3, 3, 3, 3, 3, 3], hsOk: 0, inter: [1, 7, 15, 30], revAuto: 1, corte: 60,
  pesos: {rel: 30, err: 25, imp: 15, tmp: 15, prox: 10, vol: 5},
  metaQ: 30, metaH: 0, alvo: 70, bloco: 75, minSub: 10, minQ: 2.2, minRev: 10, final: 14, simDia: 0, discDia: 6, linha: 75, tema: 'auto'
};
const vazio = () => Object.fromEntries(Object.keys(COLS).map(k => [k, {}]));
const CHAVE = 'plataforma-estudos-v1';

const Store = {
  S: vazio(), sujo: {}, modo: 'abrindo', ouvintes: [], base: null, fila: {}, tempo: {}, ver: 0,
  get pronto() { return this.modo === 'conta' || this.modo === 'local'; },
  aviso() { this.ver++; this.ouvintes.forEach(f => f()); },
  iniciar() {
    try { const c = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (c) { this.S = Object.assign(vazio(), c.S); this.sujo = c.sujo || {}; } } catch (e) { /* sem cópia */ }
    this.conectar();
  },
  async conectar() {
    if (!window.claude?.use) { this.modo = 'local'; return this.aviso(); }
    const relogio = setTimeout(() => { if (!this.pronto) { this.modo = 'espera'; this.aviso(); } }, 12000);
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = user && await user.id();
      if (!db || !id) throw 0;
      this.base = db.doc('data/users/' + id + '/plataforma');
      const faltam = new Set(Object.keys(COLS));
      for (const k of [...faltam]) this.base.collection(COLS[k]).onSnapshot(sn => {
        if (sn.metadata.fromCache && !sn.docs.length) return;
        const novo = {}; for (const d of sn.docs) novo[d.id] = structuredClone(d.data());
        for (const ch in this.sujo) { const i = ch.indexOf('/'); if (ch.slice(0, i) !== k) continue; const x = ch.slice(i + 1); if (this.S[k][x]) novo[x] = this.S[k][x]; else delete novo[x]; }   // o que falta gravar daqui prevalece
        if (sn.metadata.fromCache) Object.assign(this.S[k], novo); else { this.S[k] = novo; faltam.delete(k); }
        if (!faltam.size && this.modo !== 'conta') { clearTimeout(relogio); this.modo = 'conta'; Object.keys(this.sujo).forEach(ch => this.gravar(ch)); }
        this.copiar(); this.aviso();
      }, () => { clearTimeout(relogio); this.modo = 'espera'; this.erro = 'conexao'; this.aviso(); });
    } catch (e) { clearTimeout(relogio); this.modo = 'local'; this.aviso(); }
  },
  copiar() { clearTimeout(this._c); this._c = setTimeout(() => this.copiaJa(), 200); },
  copiaJa() { try { localStorage.setItem(CHAVE, JSON.stringify({S: this.S, sujo: this.sujo})); } catch (e) { if (this.modo === 'local') UI.aviso('O navegador não deixou salvar. Exporte um backup em Configurações.'); } },
  sair() { this.copiaJa(); Object.keys(this.sujo).forEach(ch => { clearTimeout(this.tempo[ch]); this.gravar(ch); }); },   // página saindo de cena: grava o que falta
  por(k, id, o) { this.S[k][id] = o; this.marcar(k, id); return o; },
  tirar(k, id) { delete this.S[k][id]; this.marcar(k, id); },
  marcar(k, id) {
    this.ver++; const ch = k + '/' + id;
    if (this.modo !== 'local') { this.sujo[ch] = (this.sujo[ch] || 0) + 1; clearTimeout(this.tempo[ch]); this.tempo[ch] = setTimeout(() => this.gravar(ch), 400); }
    this.copiar(); UI.selo();
  },
  gravar(ch) {                                          // uma gravação por vez em cada documento
    if (!this.base || this.modo !== 'conta') return;
    this.fila[ch] = (this.fila[ch] || Promise.resolve()).then(async () => {
      const v = this.sujo[ch]; if (!v) return;
      const i = ch.indexOf('/'), k = ch.slice(0, i), id = ch.slice(i + 1), ref = this.base.collection(COLS[k]).doc(id);
      try { if (this.S[k][id]) await ref.set(JSON.parse(JSON.stringify(this.S[k][id]))); else await ref.delete(); if (this.sujo[ch] === v) delete this.sujo[ch]; this.erro = null; }
      catch (e) { this.erro = e.code || 'erro'; if (['unavailable', 'resource_exhausted'].includes(e.code)) setTimeout(() => this.gravar(ch), 4000 + Math.random() * 5000); else if (e.code === 'quota_exceeded') UI.aviso('O espaço de dados está cheio. Exporte um backup e exclua itens antigos.'); }
      this.copiar(); UI.selo();
    });
  },
  get cfg() { return {...CFG0, ...(this.S.cfg.geral || {})}; },
  setCfg(m) { this.por('cfg', 'geral', {...(this.S.cfg.geral || {}), ...m, id: 'geral'}); }
};
const S = () => Store.S;

/* ---- Concursos, disciplinas e árvore do conteúdo programático ---- */
const Conc = {
  todos() { const o = {}; for (const k in window.CONCBASE) o[k] = {...window.CONCBASE[k], base: 1, ...(S().conc[k] || {})}; for (const k in S().conc) if (!o[k]) o[k] = S().conc[k]; return Object.values(o).filter(c => !c.fora); },
  get at() { const L = this.todos(); return L.find(c => c.id === Store.cfg.principal) || L[0] || {id: 'nenhum', nome: 'Cadastre um concurso', cargo: '', orgao: '', banca: 'FGV', prova: '', grupos: [], datas: [], ptsDisc: 0}; },
  get id() { return this.at.id; },
  salvar(id, m) { Store.por('conc', id, {...(S().conc[id] || {}), id, ...m}); },
  get D() {
    if (this._v === Store.ver && this._c === this.id) return this._d;
    const c = this.id, o = {}; if (c === 'rfb26') for (const k in window.EDITAL) { const x = window.EDITAL[k]; o[k] = {...x, k, g: x.m}; }
    for (const x of Object.values(S().dis)) if (x.c === c) { if (x.fora) delete o[x.k]; else o[x.k] = {...(o[x.k] || {}), ...x, t: x.tj ? JSON.parse(x.tj) : o[x.k]?.t || []}; }
    this._v = Store.ver; this._c = c; return this._d = o;
  },
  salvarD(k, m) { const id = this.id + '-' + k; Store.por('dis', id, {...(S().dis[id] || {}), id, c: this.id, k, ...m}); },
  meus(k) { const c = this.id; return Object.values(S()[k]).filter(x => (k === 'q' ? x.cc : x.c) === c); },
  arv: {},
  arvore(d) {
    const D = this.D[d]; if (!D) return {folhas: [], assuntos: [], nome: {}, filhos: () => []};
    const sig = this.id + d + (D.n || 1) + (D.tj || ''); if (this.arv[sig]) return this.arv[sig];
    const nome = Object.fromEntries(D.t), cods = D.t.map(x => x[0]), pais = new Set(cods.map(c => c.split('.').slice(0, -1).join('.')).filter(Boolean)), folhas = cods.filter(c => !pais.has(c)), assuntos = [], porA = {};
    for (const f of folhas) { const a = f.split('.').slice(0, D.n || 1).join('.'); if (!porA[a]) { porA[a] = []; assuntos.push(a); } porA[a].push(f); }
    return this.arv[sig] = {folhas, assuntos, nome, filhos: a => porA[a] || []};
  },
  assunto(d, c) { return String(c || '').split('.').slice(0, this.D[d]?.n || 1).join('.'); },
  pts(d) { const D = this.D[d]; return D ? (D.q || 0) * (D.p || 1) : 0; },
  ptsT(d) { return this.pts(d) + (this.at.discDe === d ? +this.at.ptsDisc || 0 : 0); },          // inclui a discursiva
  total() { return Object.keys(this.D).reduce((s, d) => s + this.ptsT(d), 0) || 1; },
  imp(txt) {                                            // separa "Disciplina: 1. … 1.1. …" em árvore numerada
    const l = txt.replace(/Consulte a página de autenticação[\s\S]{0,400}?código de localização/g, ' ').replace(/\s+/g, ' ').trim(), out = [], ini = []; let m;
    const re = /(?:^|[.;]\s+|\s)([A-ZÀ-Ý][^:.\d]{3,90}?)\s?[:.]\s(?=1\.\s?[A-ZÀ-Ý])/g;
    while ((m = re.exec(l))) ini.push({nome: m[1].trim(), a: m.index, b: re.lastIndex});
    if (!ini.length && /^1\.?\s/.test(l)) ini.push({nome: '', a: 0, b: 0});
    ini.forEach((x, i) => {
      const s = l.slice(x.b, ini[i + 1]?.a), M = []; let u = null, k; const r = /(^|[^\w/ºª.,])(\d{1,2}(?:\.\d{1,2})*)\.?\s(?=[A-ZÀ-Ý])/g;
      while ((k = r.exec(s))) { const c = k[2].split('.').map(Number); if (!u ? c.join() === '1' : c.join() === [...u, 1].join() || u.some((_, d) => c.join() === [...u.slice(0, d), u[d] + 1].join())) { M.push([k.index + k[1].length, r.lastIndex, k[2]]); u = c; } }
      const t = M.map((q, j) => [q[2], s.slice(q[1], M[j + 1]?.[0]).trim().replace(/[.:;]+$/, '').trim()]); if (t.length) out.push({nome: x.nome, t});
    });
    return out;
  }
};
const nomeD = d => Conc.D[d]?.nome || d || 'Sem disciplina', curtoD = d => Conc.D[d]?.curto || nomeD(d);
const nomeA = (d, a) => { const n = Conc.arvore(d).nome[a]; if (!n) return a ? String(a) : 'Geral'; if (n.length <= 64) return n; const c = n.split(/[:,;(]| aprovado /)[0].trim(); return c.length > 7 ? c : n.slice(0, 62) + '…'; };
const nomeS = (d, f, a) => { const N = Conc.arvore(d).nome, p = String(f).split('.').slice(0, -1).join('.'); return (p && p !== a && p.startsWith(a + '.') && N[p] ? N[p] + ': ' : '') + (N[f] || f); };
const optsD = (v, todos) => (todos !== undefined ? `<option value="">${todos}</option>` : '') + opts(Object.values(Conc.D).map(D => [D.k, D.nome]), v);
const optsA = (d, v, todos = 'Selecione') => `<option value="">${todos}</option>` + (d ? opts(Conc.arvore(d).assuntos.map(a => [a, a + '. ' + nomeA(d, a)]), v) : '');
const optsS = (d, a, v) => '<option value="">Não especificar</option>' + (d && a ? opts(Conc.arvore(d).filhos(a).filter(f => f !== a).map(f => [f, f + '. ' + nomeS(d, f, a).slice(0, 90)]), v) : '');

/* ---- Estado de cada assunto: subitens estudados, importância e incidência ---- */
const Est = {
  id: (d, a) => Conc.id + ':' + d + ':' + a,
  de(d, a) { return S().est[this.id(d, a)] || {}; },
  mud(d, a, m) { const id = this.id(d, a); return Store.por('est', id, {...(S().est[id] || {}), id, c: Conc.id, d, a, ...m}); },
  marcar(d, a, subs, v = 1) { const s = {...(this.de(d, a).sub || {})}; subs.forEach(f => { if (v) s[f] = v === 1 ? hoje() : v; else delete s[f]; }); this.mud(d, a, {sub: s}); },
  feitos(d, a) { const s = this.de(d, a).sub || {}; return Conc.arvore(d).filhos(a).filter(f => s[f]); }
};

/* ---- Questões: base inédita da plataforma, próprias e geradas por IA ---- */
const Q = {
  todas() { const b = Conc.id === 'rfb26' ? window.QBASE.map(q => S().q[q.id] || {...q, ini: 1}) : []; const ids = new Set(b.map(q => q.id)); return [...b, ...Conc.meus('q').filter(q => !ids.has(q.id))].filter(q => !q.fora && Conc.D[q.d]); },
  mapa() { if (this._v !== Store.ver) { this._m = Object.fromEntries(this.todas().map(q => [q.id, q])); this._v = Store.ver; } return this._m; },
  de(id) { return this.mapa()[id] || S().q[id] || window.QBASE.find(q => q.id === id); },
  rot(q) { return q.ini ? 'Inédita da plataforma' : q.ia ? 'Inédita gerada por IA' : [q.banca, q.org, q.ano].filter(Boolean).join(', ') || 'Cadastrada por você'; }
};
