/* Navegação, cronômetro, eventos e ciclo da página. */
const MENU = [['dashboard', 'Dashboard'], ['concurso', 'Meu Concurso'], ['registro', 'Registro Diário'], ['questoes', 'Questões'], ['revisoes', 'Revisões'], ['resumos', 'Resumos'], ['planejamento', 'Planejamento de Hoje'], ['simulados', 'Simulados'], ['discursivas', 'Discursivas'], ['desempenho', 'Desempenho'], ['calendario', 'Calendário'], ['configuracoes', 'Configurações']];
const App = {
  v: {}, suj: {}, sm: null, di: null, re: null, imp: null,        // v: filtros e abas · suj: campos digitados e ainda não salvos
  rota: () => { const h = location.hash.slice(1); return V[h] ? h : 'dashboard'; },
  ir(r) { if (this.rota() !== r) location.hash = r; else this.tela(); },
  limpar() { this.sm = this.di = this.re = this.imp = null; },
  pode() { if (Store.pronto) return true; UI.aviso('Seus dados ainda estão carregando. Tente em instantes.'); return false; },
  tema() { const t = Store.cfg.tema, r = document.documentElement; if (t === 'auto') delete r.dataset.tema; else r.dataset.tema = t; },
  tela(mantem) {
    const r = this.rota(), el = $('#tela'), at = document.activeElement, id = mantem && at?.id && el.contains(at) ? at.id : null, y = scrollY, sel = id && /^(text|search|textarea|url)$/.test(at.type) ? [at.selectionStart, at.selectionEnd] : null, ab = mantem ? $$('details', el).map(d => d.open) : [];
    UI.dica(); Gr.L = []; if (!mantem) this.suj = {};
    try { el.innerHTML = !Store.pronto && Store.modo !== 'espera' ? '<div class="abre"><h1 tabindex="-1">Abrindo seus dados</h1><p>Carregando seus registros.</p></div>' : (Store.modo === 'espera' ? '<div class="faixa al"><p>Sem conexão com seus dados. Você pode consultar a última cópia deste aparelho. Para registrar, aguarde a conexão ou recarregue a página.</p></div>' : '') + V[r](); }
    catch (e) { console.error(e); el.innerHTML = vazioH('Esta tela não pôde ser exibida. Seus dados continuam salvos.', bt('recuperar', 'Voltar ao início', {cls: 'pri'})); }
    Gr.desenhar();
    for (const k in this.suj) { const c = document.getElementById(k); if (c && el.contains(c) && c.type !== 'file') { if (c.type === 'checkbox') c.checked = this.suj[k]; else { const a = c.value; c.value = this.suj[k]; if (c.value !== String(this.suj[k])) c.value = a; } } }
    if (mantem) { const D = $$('details', el); if (D.length === ab.length) D.forEach((d, i) => { if (ab[i] && !d.open) d.open = true; }); scrollTo(0, y); if (id) { const n = document.getElementById(id); n?.focus({preventScroll: true}); if (sel && n?.setSelectionRange) try { n.setSelectionRange(...sel); } catch (e) { /* sem seleção */ } } } else scrollTo(0, 0);
    $$('.mi[data-r]').forEach(a => a.dataset.r === r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const n = Store.pronto ? Motor.revs().hoje.length : 0; $$('.badge').forEach(b => { b.textContent = n > 99 ? '99+' : n; b.hidden = !n; }); $('#cnome').textContent = Conc.at.nome; $('#ccargo').textContent = Conc.at.cargo || 'Cadastre o cargo'; document.body.classList.toggle('emprova', !!(this.sm && S().sim[this.sm.id] && !S().sim[this.sm.id].fim)); UI.selo();
  }
};
A.ir = e => { App.limpar(); fechaMenu(); App.ir(e.dataset.r); }; A.recuperar = () => { App.limpar(); App.v = {}; App.suj = {}; App.ir('dashboard'); };
A.aba = e => { App.v[e.dataset.k] = e.dataset.v; if (e.dataset.k === 'rt') App.v.rdl = 0; if (/^a[A-Z]/.test(e.dataset.k)) App.suj = {}; App.tela(true); };
const fechaMenu = () => document.body.classList.remove('menu'); A.menu = () => document.body.classList.toggle('menu');

/* Cronômetro: continua mesmo se a página fechar */
const Timer = {
  on: null, ler() { try { this.on = JSON.parse(localStorage.getItem('plataforma-timer') || 'null'); } catch (e) { /* sem cópia */ } }, grava() { try { this.on ? localStorage.setItem('plataforma-timer', JSON.stringify(this.on)) : localStorage.removeItem('plataforma-timer'); } catch (e) { /* segue */ } this.tela(); },
  seg() { const o = this.on; return o ? o.ac + (o.ini ? (Date.now() - o.ini) / 1000 : 0) : 0; },
  comecar(d, a, tp) { if (this.on) return UI.aviso('Já há um cronômetro ligado. Encerre-o antes de começar outro.'); this.on = {d, a, tp, c: Conc.id, ini: Date.now(), ac: 0, dia: hoje()}; this.grava(); UI.aviso('Cronômetro ligado. Ao terminar, conclua o bloco no plano.'); },
  cancelar() { this.parar(1); },
  parar(quieto) { const o = this.on; if (!o || !App.pode()) return; const m = Math.round(this.seg() / 60), min = Math.min(m, 720); this.on = null; this.grava(); if (min >= 1) { const id = uid('s'); Store.por('ses', id, {id, c: o.c, dia: o.dia, d: o.d, a: o.a, min, tp: 'cronômetro', cr: Date.now()}); const pd = 'pl-' + Plano.id(hoje()), B = structuredClone(Plano.hoje()), i = B.findIndex(b => b.ok && b.ses && b.d === o.d && b.a === o.a); if (i >= 0 && S().ses[B[i].ses]) { Store.tirar('ses', B[i].ses); delete B[i].ses; Plano.guardar(B); } if (!quieto) { App.tela(true); UI.aviso(`${hm(min)} registrados em ${nomeD(o.d)}.${m > 720 ? ' O cronômetro ficou ligado por muito tempo: confira em Horas de estudo.' : ''}`); } } else if (!quieto) UI.aviso('Menos de um minuto. Nada foi registrado.'); },
  tela() { const e = $('#timer'), o = this.on; e.hidden = !o; if (o) e.innerHTML = `<span><b id="tseg">${mmss(this.seg())}</b><small>${esc(curtoD(o.d))}</small></span>${bt('tPausa', o.ini ? 'Pausar' : 'Retomar', {cls: 'peq'})}${bt('tFim', 'Encerrar', {cls: 'peq pri'})}`; }
};
A.tPausa = () => { const o = Timer.on; if (o.ini) { o.ac = Timer.seg(); o.ini = 0; } else o.ini = Date.now(); Timer.grava(); }; A.tFim = () => Timer.parar();

const mi = ([r, n]) => `<a href="#${r}" class="mi" data-a="ir" data-r="${r}">${ic(r)}<span>${n}</span>${r === 'revisoes' ? '<em class="badge" hidden></em>' : ''}</a>`;
$('#menu').innerHTML = MENU.map(mi).join(''); $('#baixo').innerHTML = [['dashboard', 'Início'], ['planejamento', 'Hoje'], ['registro', 'Registrar'], ['revisoes', 'Revisões']].map(mi).join('') + `<button type="button" class="mi" data-a="menu">${ic('menu')}<span>Menu</span></button>`;

document.addEventListener('click', ev => { const e = ev.target.closest('[data-a]'); if (!e || e.disabled) return; if (e.tagName === 'A') ev.preventDefault(); A[e.dataset.a]?.(e, ev); });
document.addEventListener('input', ev => { const e = ev.target; if (e.id && $('#tela').contains(e) && !['dtxt', 'rstxt', 'rstit'].includes(e.id) && e.type !== 'file') App.suj[e.id] = e.type === 'checkbox' ? e.checked : e.value; if (e.dataset?.i) A[e.dataset.i]?.(e, ev); });
document.addEventListener('change', ev => { const e = ev.target; if (e.dataset?.c) { if (/^(cd|qed|qid|cpri|dfd|rvd|ff|fq|it-|qi-|qm-|te-)/.test(e.id)) delete App.suj[e.id]; A[e.dataset.c]?.(e, ev); } });
document.addEventListener('submit', ev => { ev.preventDefault(); A[ev.target.dataset.s]?.(ev.target, ev); });
document.addEventListener('toggle', ev => { if (ev.target.dataset?.t) App.v[ev.target.dataset.t] = ev.target.open; if (ev.target.open) $$('[data-g]', ev.target).forEach(e => Gr.um(e, Gr.L[e.dataset.g])); }, true);
document.addEventListener('keydown', ev => { if (ev.ctrlKey || ev.metaKey || ev.altKey || /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName) || $('dialog[open]')) return; if (ev.key === 'Escape') return fechaMenu(); const x = App.sm && App.rota() === 'simulados' && S().sim[App.sm.id]; if (!x || x.fim) return; const i = 'abcde'.indexOf(ev.key.toLowerCase()); if (i >= 0 && ev.key.length === 1 && i < Q.de(x.qs[x.i || 0]).a.length) A.spA({dataset: {v: i}}); else if (ev.key === 'ArrowRight' && (x.i || 0) < x.qs.length - 1) A.spN({dataset: {v: (x.i || 0) + 1}}); else if (ev.key === 'ArrowLeft' && x.i) A.spN({dataset: {v: x.i - 1}}); });
$('#dlg').addEventListener('close', () => IA.ctl?.abort());
addEventListener('hashchange', () => { if (App.di && $('#dtxt')) dAgora(); rAgora(); const r = App.rota(); if (r !== 'simulados') App.sm = null; if (r !== 'discursivas') App.di = null; if (r !== 'resumos') App.re = null; if (r !== 'registro') App.imp = null; fechaMenu(); App.tela(); $('#tela h1')?.focus({preventScroll: true}); });
const saindo = () => { if (App.di && $('#dtxt')) dAgora(); rAgora(); if (Store.pronto) Store.sair(); };
addEventListener('pagehide', saindo); document.addEventListener('visibilitychange', () => document.hidden && saindo());
addEventListener('claude:export', e => { try { if (App.rota() === 'registro') e.detail.setRows('#lreg', Arq.linhasR().map(l => Object.fromEntries(Arq.CABR.map((c, i) => [c, String(l[i] ?? '')])))); } catch (x) { /* segue */ } });
Gr.ro = new ResizeObserver(L => L.forEach(x => Gr.um(x.target, Gr.L[x.target.dataset.g])));

let diaAberto = hoje();
setInterval(() => {
  if (Timer.on?.ini) { const t = $('#tseg'); if (t) t.textContent = mmss(Timer.seg()); }
  const d = $('#drel'), y = App.di && S().dsc[App.di.id]; if (d && y) { const r = y.p.min * 60 - dSeg(y); d.textContent = r >= 0 ? mmss(r) + ' restantes' : mmss(-r) + ' além do tempo'; d.className = r < 0 ? 't-r' : ''; }
  const x = App.sm && S().sim[App.sm.id]; if (x && !x.fim && x.desde) { const g = Sim.gasto(x), e = $('#srel'); if (e) { e.textContent = mmss(x.dur ? x.dur - g : g); e.classList.toggle('t-r', !!x.dur && x.dur - g < 300); } if (x.dur && g >= x.dur) { $('#dconf').open && $('#dconf').close(); simFecha(); UI.aviso('Tempo encerrado. O simulado foi corrigido.'); } }
  if (hoje() !== diaAberto && !document.activeElement?.closest?.('#tela, dialog')) { diaAberto = hoje(); Plano.abrir(); App.tela(true); }
}, 1000);

/* Dados novos chegam da conta: redesenha sem atrapalhar quem está escrevendo */
let pend, abriu = false; Store.ouvintes.push(() => { clearTimeout(pend); pend = setTimeout(() => { App.tema(); UI.selo(); Timer.tela(); if (Store.pronto) Plano.abrir(); const a = document.activeElement; if (abriu && ($('dialog[open]') || (App.di && $('#dtxt')) || $('#rstxt') || $('.gera') || (a && $('#tela').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)))) return; App.tela(abriu); abriu = Store.pronto; }, 60); });
const hot = window.claude?.hot, comecar = d => { if (d?.App) for (const k of ['v', 'suj', 'sm', 'di', 're']) if (d.App[k]) App[k] = d.App[k]; abriu = !!d?.App; Timer.ler(); Store.iniciar(); App.tema(); Timer.tela(); App.tela(true); IA.iniciar(); };
hot?.snapshot?.(() => { if (App.di && $('#dtxt')) dAgora(); rAgora(); return JSON.parse(JSON.stringify({App: {v: App.v, suj: App.suj, sm: App.sm, di: App.di, re: App.re}})); });
if (hot?.ready) hot.ready(comecar); else comecar(hot?.data);
