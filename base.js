/* Utilidades, componentes de tela, gráficos e diálogos. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const V = {}, A = {};                                   // V: telas · A: ações dos botões e campos

/* ---- Datas: sempre 'AAAA-MM-DD' no fuso local ---- */
const DIA = 864e5, SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const p2 = n => String(n).padStart(2, '0');
const iso = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const dataDe = s => { const [a, m, d] = String(s).split('-').map(Number); return new Date(a, m - 1, d, 12); };
const mais = (s, n) => { const d = dataDe(s); d.setDate(d.getDate() + n); return iso(d); };
const entre = (a, b) => Math.round((dataDe(b) - dataDe(a)) / DIA);       // dias de a até b
const hoje = () => iso();
const valida = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && iso(dataDe(s)) === s;
const dt = s => s ? s.slice(8) + '/' + s.slice(5, 7) + '/' + s.slice(2, 4) : '–';
const dm = s => s.slice(8) + '/' + s.slice(5, 7);
const segunda = s => mais(s, -((dataDe(s).getDay() + 6) % 7));
const quando = s => { const n = entre(hoje(), s); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n > 0 ? `em ${n} dias` : `há ${-n} dias`; };

/* ---- Números ---- */
const pc = x => x == null || isNaN(x) ? '–' : Math.round(x * 100) + '%';
const num = (x, c = 1) => (Math.round(x * 10 ** c) / 10 ** c).toLocaleString('pt-BR');
const hm = m => { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? p2(m % 60) : ''); };
const mmss = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + p2(m) : m) + ':' + p2(s % 60); };
const lista = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' e ' + a.at(-1);
const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const lim = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---- Peças ---- */
const IC = {
  dashboard: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z', concurso: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7', registro: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', questoes: 'M4 5h16v11H9l-5 4zM9 9h7M9 12h4',
  revisoes: 'M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5', planejamento: 'M12 3l2.500 5.500L20 11l-5.500 2.500L12 19l-2.500-5.500L4 11l5.500-2.500z', simulados: 'M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l3 2M9 2h6',
  resumos: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14', discursivas: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5', desempenho: 'M4 20V10M10 20V4M16 20v-8M21 20H3', calendario: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', configuracoes: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6',
  menu: 'M4 7h16M4 12h16M4 17h16', x: 'M6 6l12 12M18 6L6 18', ok: 'M5 13l4 4L19 7', play: 'M8 5l11 7-11 7z', mais: 'M12 5v14M5 12h14', lapis: 'M4 20l1-5L16 4l4 4L9 19z', lixo: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', esq: 'M15 5l-7 7 7 7', dir: 'M9 5l7 7-7 7', tema: 'M12 3a9 9 0 109 9 7 7 0 01-9-9z', marca: 'M6 4h12v16l-6-4-6 4z'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const at = d => Object.entries(d || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
const bt = (acao, txt, {cls = '', d, icone, dis} = {}) => `<button type="button" class="bt ${cls}" data-a="${acao}" ${at(d)} ${dis ? 'disabled' : ''}>${icone ? ic(icone) : ''}${txt}</button>`;
const bi = (acao, icone, rot, d) => `<button type="button" class="bi" data-a="${acao}" ${at(d)} aria-label="${esc(rot)}" title="${esc(rot)}">${ic(icone)}</button>`;
const opts = (L, v) => L.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}" ${String(a) === String(v ?? '') ? 'selected' : ''}>${esc(b)}</option>`; }).join('');
const campo = (id, rot, html, dica) => `<label class="campo" for="${id}"><span>${rot}</span>${html}${dica ? `<small>${dica}</small>` : ''}</label>`;
const inp = (id, rot, v = '', at = '', dica) => campo(id, rot, `<input id="${id}" value="${esc(v)}" ${at}>`, dica);
const sel = (id, rot, L, v, at = '', dica) => campo(id, rot, `<select id="${id}" ${at}>${opts(L, v)}</select>`, dica);
const txa = (id, rot, v = '', at = 'rows="3"', dica) => campo(id, rot, `<textarea id="${id}" ${at}>${esc(v)}</textarea>`, dica);
const chk = (id, rot, v, at = '') => `<label class="chk" for="${id}"><input type="checkbox" id="${id}" ${v ? 'checked' : ''} ${at}><span>${rot}</span></label>`;
const barra = (p, cls = '') => `<span class="barra ${cls}"><i style="width:${lim((p || 0) * 100, 0, 100)}%"></i></span>`;
const niv = p => p == null ? 'n' : p < .5 ? 'r' : p < .7 ? 'm' : 'b';     // vermelho, médio, bom
const vazioH = (t, ac = '') => `<div class="vazio"><p>${t}</p>${ac ? `<div class="linha">${ac}</div>` : ''}</div>`;
const titulo = (t, sub, ac = '') => `<header class="topo"><div><h1 tabindex="-1">${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${ac ? `<div class="linha">${ac}</div>` : ''}</header>`;
const abas = (k, L, v) => `<div class="abas" role="tablist">${L.map(([a, b]) => `<button type="button" role="tab" aria-selected="${a === v}" data-a="aba" data-k="${k}" data-v="${a}">${b}</button>`).join('')}</div>`;
const kpi = (v, r, s = '') => `<div class="kpi"><b>${v}</b><span>${r}</span>${s ? `<small>${s}</small>` : ''}</div>`;
const tabela = (cab, L, cls = '') => `<table class="stack ${cls}"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${L.map(l => `<tr>${l.map((c, i) => `<td data-l="${esc(String(cab[i]).replace(/<[^>]+>/g, ''))}"><div>${c}</div></td>`).join('')}</tr>`).join('')}</tbody></table>`;
const barrasD = L => `<div class="bars">${L.map(x => `<div class="b-${x.n || 'a'}"><span>${esc(x.r)}</span>${barra(x.p)}<b>${x.v}</b>${x.s ? `<small>${x.s}</small>` : ''}</div>`).join('')}</div>`;

/* ---- Gráficos SVG: linha ou colunas, uma série, com dica e tabela ---- */
const Gr = {
  L: [],
  novo(o) { this.L.push(o); const i = this.L.length - 1; return `<figure class="graf"><div data-g="${i}" role="img" aria-label="${esc(o.tit)}"></div>${o.alvo ? `<p>Linha tracejada: ${esc(o.alvoR || 'meta')}.</p>` : ''}<details><summary>Ver em tabela</summary>${tabela([o.eixo || 'Período', o.serie], o.P.map(p => [esc(p.x), esc(o.f(p.y)) + (p.s ? ` <small>${esc(p.s)}</small>` : '')]))}</details></figure>`; },
  desenhar() { $$('[data-g]').forEach(e => { this.um(e, this.L[e.dataset.g]); this.ro?.observe(e); }); },
  um(e, o) {
    const w = e.clientWidth; if (!w || !o || e._w === w) return; e._w = w;
    const H = 210, l = 42, r = 14, t = 18, b = 28, P = o.P, mx = o.max || Math.max(1, ...P.map(p => p.y || 0)) * 1.12, y = v => t + (H - t - b) * (1 - v / mx), passo = (w - l - r) / Math.max(1, o.col ? P.length : P.length - 1), x = i => P.length === 1 && !o.col ? (l + w - r) / 2 : l + passo * (o.col ? i + .5 : i);
    const cada = Math.ceil(P.length / Math.max(2, Math.floor((w - l - r) / 58)));
    let s = [0, .5, 1].map(k => { const v = o.max ? o.max * k : mx / 1.12 * k; return `<line class="gr" x1="${l}" x2="${w - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${esc(o.f(v))}</text>`; }).join('');
    if (o.alvo) s += `<line class="alvo" x1="${l}" x2="${w - r}" y1="${y(o.alvo)}" y2="${y(o.alvo)}"/>`;
    s += P.map((p, i) => (P.length - 1 - i) % cada ? '' : `<text x="${lim(x(i), l + 12, w - r - 14)}" y="${H - 8}" text-anchor="middle">${esc(p.x)}</text>`).join('');
    if (o.col) s += P.map((p, i) => p.y ? `<path class="col" d="M${x(i) - Math.min(24, passo * .62) / 2} ${y(0)}V${y(p.y) + 4}q0-4 4-4h${Math.max(0, Math.min(24, passo * .62) - 8)}q4 0 4 4V${y(0)}z"/>` : '').join('');
    else { s += `<polyline class="lin" points="${P.map((p, i) => x(i) + ',' + y(p.y)).join(' ')}"/>`; s += P.map((p, i) => P.length < 16 || i === P.length - 1 ? `<circle class="pt" r="4" cx="${x(i)}" cy="${y(p.y)}"/>` : '').join(''); const u = P.at(-1); s += `<text class="ult" x="${Math.min(x(P.length - 1), w - r - 4)}" y="${Math.max(12, y(u.y) - 11)}" text-anchor="end">${esc(o.f(u.y))}</text>`; }
    e.innerHTML = `<svg width="${w}" height="${H}">${s}<line class="mira" y1="${t}" y2="${H - b}" x1="0" x2="0"/></svg>`;
    e.onpointermove = ev => { const q = e.getBoundingClientRect(), i = lim(Math.round((ev.clientX - q.left - l) / passo - (o.col ? .5 : 0)), 0, P.length - 1), m = $('.mira', e); m.setAttribute('x1', x(i)); m.setAttribute('x2', x(i)); m.classList.add('on'); UI.dica(q.left + x(i), q.top + y(P[i].y), [P[i].x, o.f(P[i].y), P[i].s].filter(Boolean)); };
    e.onpointerleave = () => { $('.mira', e).classList.remove('on'); UI.dica(); };
  }
};
const linhaG = (tit, serie, P, o = {}) => P.length < 2 ? vazioH(P.length ? `Há só um ponto por enquanto: ${o.f ? o.f(P[0].y) : pc(P[0].y)}. O gráfico aparece a partir do segundo.` : (o.vazio || 'O gráfico aparece quando houver registros.')) : Gr.novo({tit, serie, P, f: pc, max: 1, ...o});

/* ---- Avisos, diálogos e arquivos ---- */
const UI = {
  aviso(t, desfaz) {
    const e = this.elA ||= $('#aviso'); ($('#dconf[open]') || $('#dlg[open]') || document.body).append(e); e.replaceChildren(Object.assign(document.createElement('span'), {textContent: t}));
    if (desfaz) { const b = Object.assign(document.createElement('button'), {type: 'button', textContent: desfaz.r || 'Desfazer'}); b.onclick = () => { e.classList.remove('on'); desfaz.f(); }; e.append(b); }
    e.classList.add('on'); clearTimeout(this._a); this._a = setTimeout(() => e.classList.remove('on'), desfaz ? 9000 : 4500);
  },
  selo() {
    const e = $('#selo'), n = Object.keys(Store.sujo).length; if (!e) return;
    const [t, m] = Store.modo === 'conta' ? (Store.erro ? ['Gravação pendente', 'al'] : n ? ['Salvando…', ''] : ['Salvo na sua conta', 'ok']) : Store.modo === 'local' ? ['Salvo neste aparelho', 'ok'] : Store.modo === 'espera' ? ['Sem conexão com seus dados', 'al'] : ['Abrindo seus dados…', ''];
    e.textContent = t; e.dataset.m = m;
  },
  modal(tit, html, larga) { const d = $('#dlg'); d.className = larga ? 'larga' : ''; d.innerHTML = `<div class="dtopo"><h2>${tit}</h2>${bi('fechar', 'x', 'Fechar')}</div><div class="dcorpo">${html}</div>`; if (!d.open) d.showModal(); d.scrollTop = 0; return d; },
  fechar() { const d = $('#dlg'); if (d.open) d.close(); },
  confirmar(txt, rot = 'Confirmar') { return new Promise(r => { const d = $('#dconf'); d.innerHTML = `<p>${txt}</p><div class="linha fim"><button type="button" class="bt" id="cnao">Cancelar</button><button type="button" class="bt perigo" id="csim">${rot}</button></div>`; const f = v => { d.close(); r(v); }; $('#cnao').onclick = () => f(false); $('#csim').onclick = () => f(true); d.oncancel = () => r(false); d.showModal(); }); },
  async baixar(nome, dado) {
    try { const dl = window.claude?.use && await claude.use('downloads'); if (!dl) throw {code: 'unavailable'}; await dl.save({filename: nome, data: dado}); return true; }
    catch (e) { if (e?.code === 'declined') return false; if (typeof dado === 'string') this.copiar('O download não está disponível aqui. Copie o conteúdo e salve em um arquivo chamado ' + nome + '.', dado); else this.aviso('O download não está disponível nesta visualização. Abra a página no navegador ou use CSV.'); return false; }
  },
  copiar(t, txt) { this.modal('Copiar conteúdo', `<p>${esc(t)}</p><textarea id="cptxt" class="cod" rows="10" readonly>${esc(txt)}</textarea><div class="linha">${bt('copiar', 'Copiar', {cls: 'pri'})}</div>`); },
  dica(x, y, L) { const t = $('#dica'); if (!L) { t.hidden = true; return; } t.replaceChildren(...L.map((l, i) => Object.assign(document.createElement(i ? 'span' : 'b'), {textContent: l}))); t.hidden = false; t.style.left = lim(x - t.offsetWidth / 2, 8, innerWidth - t.offsetWidth - 8) + 'px'; t.style.top = Math.max(8, y - t.offsetHeight - 14) + 'px'; }
};
A.fechar = () => { IA.ctl?.abort(); UI.fechar(); };
A.copiar = async () => { try { await navigator.clipboard.writeText($('#cptxt').value); UI.aviso('Copiado.'); } catch (e) { $('#cptxt').select(); UI.aviso('Selecionei o texto. Use copiar do teclado.'); } };
const carregar = u => new Promise((ok, no) => { if ($(`script[src="${u}"]`)?.dataset.ok) return ok(); const s = document.createElement('script'); s.src = u; s.onload = () => { s.dataset.ok = 1; ok(); }; s.onerror = () => { s.remove(); no({msg: 'Não foi possível carregar o leitor de arquivos. Verifique a conexão.'}); }; document.head.append(s); });
