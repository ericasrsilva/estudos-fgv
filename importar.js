/* Leitura de arquivos, importação de planilhas e exportação. */
const Arq = {
  XL: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', PDF: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', DOC: 'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',
  norm: s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(),
  csv(t) {                                              // aceita ; , ou tabulação, com aspas
    t = t.replace(/^\ufeff/, ''); const c1 = t.split('\n')[0], sep = ['\t', ';', ','].sort((a, b) => c1.split(b).length - c1.split(a).length)[0], L = []; let l = [], v = '', q = false;
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; } else if (c === '"' && !v) q = true; else if (c === sep) { l.push(v); v = ''; } else if (c === '\n') { l.push(v.replace(/\r$/, '')); L.push(l); l = []; v = ''; } else v += c; }
    if (v || l.length) { l.push(v.replace(/\r$/, '')); L.push(l); } return L.filter(x => x.some(y => String(y).trim()));
  },
  async tabela(f) {
    if (/\.xlsx?$|\.ods$/i.test(f.name)) { await carregar(this.XL); const w = XLSX.read(await f.arrayBuffer(), {cellDates: false}), s = w.Sheets[w.SheetNames.find(n => /registro|quest/i.test(n)) || w.SheetNames[0]]; return XLSX.utils.sheet_to_json(s, {header: 1, raw: true, defval: ''}).filter(x => x.some(y => String(y).trim())); }
    return this.csv(await this.ler(f));
  },
  async ler(f) { const b = await f.arrayBuffer(); try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); } },
  async texto(f, signal) {                              // extrai texto de TXT, DOCX, PDF ou foto
    const n = f.name.toLowerCase();
    if (/\.(txt|md)$/.test(n)) return this.ler(f);
    if (/\.docx$/.test(n)) { await carregar(this.DOC); return (await mammoth.extractRawText({arrayBuffer: await f.arrayBuffer()})).value; }
    if (/\.pdf$/.test(n)) {
      await carregar(this.PDF); const src = this.PDF.replace('pdf.min.js', 'pdf.worker.min.js');
      if (!window.pdfjsWorker) await carregar(src).catch(() => {});   // roda na própria página, sem worker externo
      pdfjsLib.GlobalWorkerOptions.workerSrc = src;
      const d = await pdfjsLib.getDocument({data: await f.arrayBuffer()}).promise, P = []; for (let i = 1; i <= d.numPages; i++) { const c = await (await d.getPage(i)).getTextContent(); P.push(c.items.map(x => x.str + (x.hasEOL ? '\n' : '')).join('')); }
      const t = P.join('\n'); if (t.trim().length < 40) throw {msg: 'O PDF não tem texto selecionável. Envie uma foto ou cole o texto.'}; return t;
    }
    if (/^image\//.test(f.type)) { if (!IA.ok || !IA.img) throw {msg: 'O app não lê fotos. Peça ao Claude para transcrever a imagem e cole o texto aqui.'}; return IA.transcrever(f, signal); }
    throw {msg: 'Formato não aceito. Use TXT, DOCX, PDF ou foto.'};
  },
  data(v) {
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * DIA)).toISOString().slice(0, 10);
    const s = String(v).trim(); let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) { const x = `${m[1]}-${p2(m[2])}-${p2(m[3])}`; return valida(x) ? x : null; }
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/); if (m) { const x = `${m[3].length === 2 ? '20' + m[3] : m[3]}-${p2(m[2])}-${p2(m[1])}`; return valida(x) ? x : null; } return null;
  },
  inteiro(v) { if (typeof v === 'number') return Math.round(v); const s = String(v).trim().replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'); return s && !isNaN(s) ? Math.round(+s) : null; },
  APEL: {portugues: 'LP', ingles: 'LI', 'raciocinio logico': 'RL', estatistica: 'RL', matematica: 'RL', constitucional: 'DC', administrativo: 'DA', administracao: 'AF', 'financas publicas': 'AF', 'fluencia em dados': 'FD', informatica: 'FD', 'tecnologia da informacao': 'FD', ti: 'FD', contabilidade: 'CG', 'direito tributario': 'TP', previdenciario: 'TP', 'legislacao tributaria': 'LT', 'legislacao aduaneira': 'LA', aduaneiro: 'LA', aduaneira: 'LA'},
  disc(n) {
    const x = this.norm(n), D = Conc.D; if (!x) return ''; for (const k in D) if (x === this.norm(k) || x === this.norm(D[k].nome) || x === this.norm(D[k].curto)) return k;
    for (const k in D) { const y = this.norm(D[k].nome); if (y.includes(x) && x.length > 4 || x.includes(y)) return k; }
    if (Conc.id === 'rfb26') for (const p in this.APEL) if ((' ' + x + ' ').includes(p.length < 4 ? ' ' + p + ' ' : p) && D[this.APEL[p]]) return this.APEL[p]; return '';
  },
  ass(d, n) {                                           // acha o item do edital mais parecido
    const T = Conc.arvore(d), s = String(n || '').trim(); if (!s) return {a: '', s: ''}; const cod = s.match(/^(\d+(?:\.\d+)*)\.?(\s|$)/)?.[1]; if (cod && T.nome[cod]) { const a = Conc.assunto(d, cod); return {a: T.assuntos.includes(a) ? a : '', s: cod !== a && T.folhas.includes(cod) ? cod : ''}; }
    const st = new Set('de da do das dos e a o em na no para por com ao aos sobre'.split(' ')), tk = q => this.norm(q).split(' ').filter(w => w.length > 2 && !st.has(w)).map(w => w.slice(0, 7)), X = tk(s); if (!X.length) return {a: '', s: ''}; let m = {v: 0};
    for (const c in T.nome) { const Y = tk(T.nome[c]); if (!Y.length) continue; const i = X.filter(w => Y.includes(w)).length, v = 2 * i / (X.length + Y.length); if (v > m.v) m = {v, c}; }
    if (m.v < .5) return {a: '', s: ''}; const a = Conc.assunto(d, m.c); return T.assuntos.includes(a) ? {a, s: m.c !== a && T.folhas.includes(m.c) ? m.c : ''} : {a: T.assuntos.find(z => z.startsWith(m.c + '.')) || '', s: ''};
  },
  CAB: {dia: ['data', 'dia', 'data da resolucao'], d: ['disciplina', 'materia'], a: ['assunto', 'topico', 'tema'], s: ['subassunto', 'subtopico'], n: ['resolvidas', 'questoes', 'quantidade', 'total', 'questoes resolvidas', 'quantidade de questoes', 'qtd', 'total de questoes', 'resolucoes'], ok: ['acertos', 'certas', 'corretas', 'quantidade de acertos', 'acertadas'], er: ['erros', 'erradas', 'quantidade de erros', 'incorretas'], pc: ['aproveitamento', 'percentual', 'desempenho', 'percentual de aproveitamento', 'de acertos'], dif: ['dificuldade', 'nivel', 'nivel de dificuldade'], min: ['minutos', 'tempo', 'tempo min', 'tempo minutos'], obs: ['observacoes', 'comentarios', 'observacao', 'comentario'], err: ['principais erros', 'erros cometidos'], link: ['link', 'url'], banca: ['banca'], ano: ['ano'], org: ['orgao', 'cargo orgao', 'orgao cargo', 'cargo', 'origem']},
  registros(T) {                                        // linhas da planilha -> registros conferidos
    const alvo = l => { const o = {}; l.forEach((c, i) => { const x = this.norm(c); for (const k in this.CAB) if (o[k] === undefined && this.CAB[k].includes(x)) { o[k] = i; break; } }); return o; };
    const li = T.findIndex(l => { const o = alvo(l); return o.d !== undefined && (o.n !== undefined || o.ok !== undefined); }); if (li < 0) throw {msg: 'Não achei o cabeçalho. A planilha precisa ter ao menos as colunas Disciplina, Questões resolvidas e Acertos.'};
    const C = alvo(T[li]), out = [], v = (l, k) => C[k] === undefined ? '' : l[C[k]] ?? '';
    T.slice(li + 1).forEach((l, i) => {
      const er = this.inteiro(v(l, 'er')); let n = this.inteiro(v(l, 'n')), ok = this.inteiro(v(l, 'ok')), P = []; const pv = String(v(l, 'pc')).replace('%', '').replace(',', '.').trim(); let p = pv === '' ? null : +pv; if (p != null && p > 1) p /= 100;
      if (ok == null && n != null && er != null) ok = n - er; if (n == null && ok != null && er != null) n = ok + er; if (ok == null && n != null && p != null) ok = Math.round(n * p);
      const nd = String(v(l, 'd')).trim(); if (!nd && n == null) return; if (/^total/i.test(nd)) return;
      const dv = v(l, 'dia'), dia = dv === '' ? hoje() : this.data(dv); if (!dia) P.push('data inválida'); else if (dia > hoje()) P.push('data futura');
      if (!(n > 0)) P.push('quantidade ausente'); else if (ok == null || ok < 0 || ok > n) P.push('acertos incompatíveis'); if (er != null && n != null && ok != null && ok + er !== n) P.push('acertos e erros não somam o total');
      const df = this.norm(v(l, 'dif')); out.push({lin: li + i + 2, nd, na: String(v(l, 'a')).trim(), ns: String(v(l, 's')).trim(), dia, n, ok, dif: /^(f|1)/.test(df) ? 1 : /^(d|3)/.test(df) ? 3 : 2, min: this.inteiro(v(l, 'min')) || 0, obs: String(v(l, 'obs')), err: String(v(l, 'err')), link: String(v(l, 'link')), banca: String(v(l, 'banca')) || 'FGV', ano: String(v(l, 'ano')), org: String(v(l, 'org')), P});
    }); return out;
  },
  QC: {e: ['enunciado', 'questao', 'texto'], a: ['a', 'alternativa a'], b: ['b', 'alternativa b'], c: ['c', 'alternativa c'], dd: ['d', 'alternativa d'], ee: ['e', 'alternativa e'], g: ['gabarito', 'resposta', 'correta'], d: ['disciplina', 'materia'], as: ['assunto', 'topico'], dif: ['dificuldade', 'nivel'], com: ['comentario', 'comentarios', 'explicacao'], banca: ['banca'], ano: ['ano'], org: ['orgao', 'cargo', 'cargo orgao']},
  questoes(T) {
    const C = {}; T[0].forEach((c, i) => { const x = this.norm(c); for (const k in this.QC) if (C[k] === undefined && this.QC[k].includes(x)) { C[k] = i; break; } }); if (C.e === undefined || C.g === undefined || C.a === undefined) throw {msg: 'A planilha precisa ter as colunas Enunciado, A, B, C, D, E, Gabarito, Disciplina e Assunto.'};
    const v = (l, k) => String(C[k] === undefined ? '' : l[C[k]] ?? '').trim(), ok = [], ruim = [];
    T.slice(1).forEach((l, i) => { const al = ['a', 'b', 'c', 'dd', 'ee'].map(k => v(l, k)).filter(Boolean), g = 'ABCDE'.indexOf(v(l, 'g').toUpperCase()[0] || '-'), d = this.disc(v(l, 'd')); if (!v(l, 'e') || al.length < 2 || g < 0 || g >= al.length || !d) return ruim.push(i + 2); const m = this.ass(d, v(l, 'as')), df = this.norm(v(l, 'dif')); ok.push({id: uid('q') + i, cc: Conc.id, d, c: m.s || m.a || '', dif: /^(f|1)/.test(df) ? 1 : /^(d|3)/.test(df) ? 3 : 2, tema: v(l, 'as'), e: v(l, 'e'), a: al, g, com: v(l, 'com'), banca: v(l, 'banca'), ano: v(l, 'ano'), org: v(l, 'org'), cr: Date.now()}); });
    return {ok, ruim};
  },
  CABR: ['Data', 'Disciplina', 'Assunto', 'Subassunto', 'Questões resolvidas', 'Acertos', 'Erros', 'Aproveitamento', 'Dificuldade', 'Minutos', 'Principais erros', 'Observações', 'Link', 'Banca', 'Ano', 'Órgão/cargo', ...ERROS],
  linhasR() { return Conc.meus('reg').sort((a, b) => a.dia < b.dia ? -1 : 1).map(r => [r.dia, nomeD(r.d), r.a ? r.a + ' ' + nomeA(r.d, r.a) : r.at || '', r.s ? r.s + ' ' + (Conc.arvore(r.d).nome[r.s] || '') : '', r.n, r.ok, r.n - r.ok, Math.round(r.ok / r.n * 100) + '%', ['', 'Fácil', 'Médio', 'Difícil'][r.dif || 2], r.min || '', r.err || '', r.obs || '', r.link || '', r.banca || '', r.ano || '', r.org || '', ...ERROS.map((_, i) => r.te?.[i] || '')]); },
  seguro: v => typeof v === 'string' && /^[=+\-@\t]/.test(v) ? "'" + v : v,     // impede que a planilha execute texto como fórmula
  paraCsv(L) { return '\ufeff' + L.map(l => l.map(v => { v = String(this.seguro(v) ?? ''); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\r\n'); },
  async excel() {
    await carregar(this.XL); const w = XLSX.utils.book_new(), f = (n, L) => { const s = XLSX.utils.aoa_to_sheet(L.map(l => l.map(v => this.seguro(v)))); s['!cols'] = L[0].map((_, i) => ({wch: Math.min(48, Math.max(...L.slice(0, 60).map(l => String(l[i] ?? '').length), 8) + 2)})); XLSX.utils.book_append_sheet(w, s, n); }, st = Motor.stat();
    f('Registros', [this.CABR, ...this.linhasR()]);
    f('Desempenho', [['Disciplina', 'Pontos na prova', 'Questões', 'Acertos', 'Aproveitamento', 'Minutos', 'Edital estudado'], ...Object.keys(Conc.D).map(d => [nomeD(d), Conc.ptsT(d), st.d[d].n, st.d[d].ok, st.d[d].n ? pc(st.d[d].ok / st.d[d].n) : '', Math.round(st.d[d].min), pc(st.ed.d[d].p)])]);
    f('Revisões', [['Disciplina', 'Assunto', 'Estudo original', 'Prevista', 'Situação', 'Feita em', 'Questões', 'Acertos', 'Observações'], ...Conc.meus('rev').map(r => [nomeD(r.d), nomeA(r.d, r.a), r.orig, r.prev, r.st === 'c' ? 'Concluída' : r.prev < hoje() ? 'Atrasada' : 'Pendente', r.feita || '', r.n || '', r.n ? r.ok : '', r.obs || ''])]);
    f('Horas', [['Data', 'Disciplina', 'Assunto', 'Minutos', 'Tipo'], ...Conc.meus('ses').map(x => [x.dia, nomeD(x.d), nomeA(x.d, x.a), x.min, x.tp || ''])]);
    f('Simulados', [['Data', 'Nome', 'Questões', 'Acertos', 'Aproveitamento', 'Minutos'], ...Conc.meus('sim').filter(x => x.fim).map(x => { const r = Sim.res(x); return [x.dia, x.nome, r.n, r.ok, pc(r.ok / r.n), Math.round((x.gasto || 0) / 60)]; })]);
    f('Discursivas', [['Data', 'Título', 'Disciplina', 'Nota (0 a 10)', 'Linhas'], ...Conc.meus('dsc').filter(x => x.nota != null).map(x => [x.dia, x.p.titulo, nomeD(x.d), x.nota, x.linhas])]);
    return new Blob([XLSX.write(w, {type: 'array', bookType: 'xlsx'})]);
  }
};
