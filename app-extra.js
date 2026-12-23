/* Instalar o app, lembrar do backup e manter duas abas em acordo. */
const Extra = {
  ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, por(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* segue */ } },
  instalado: () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  itens: () => Object.keys(COLS).filter(k => !['cfg', 'pl'].includes(k)).reduce((n, k) => n + Object.keys(S()[k]).length, 0),
  faixas() {
    const o = [], n = this.itens(), u = this.ler('plataforma-backup'), ios = /iphone|ipad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!this.instalado() && !this.ler('plataforma-sem-convite') && (APP.instalar || ios)) o.push(`<div class="faixa"><p>${APP.instalar ? 'Instale para abrir como app, até sem internet.' : 'Para instalar, toque em Compartilhar e em “Adicionar à Tela de Início”. Faça isso antes de registrar: no iPhone, os dados do Safari não passam para o app.'}</p><div class="linha">${APP.instalar ? bt('exInst', 'Instalar', {cls: 'peq pri'}) : ''}${bt('exNao', 'Agora não', {cls: 'peq'})}</div></div>`);
    if (n > 4 && (!u || entre(u, hoje()) >= 7)) o.push(`<div class="faixa"><p>${u ? `Seu último backup foi há ${entre(u, hoje())} dias.` : 'Você ainda não fez backup.'} Os registros estão só neste aparelho.</p>${bt('bkExp', 'Baixar backup', {cls: 'peq pri'})}</div>`);
    return o.join('');
  }
};
const dash0 = V.dashboard; V.dashboard = () => { const h = dash0(), i = h.indexOf('</header>') + 9; return h.slice(0, i) + Extra.faixas() + h.slice(i); };
const bk0 = A.bkExp; A.bkExp = async () => { if (await bk0()) { Extra.por('plataforma-backup', hoje()); App.tela(true); } };
A.exInst = async () => { const p = APP.instalar; if (!p) return; APP.instalar = null; await p.prompt(); App.tela(true); }; A.exNao = () => { Extra.por('plataforma-sem-convite', '1'); App.tela(true); };
APP.avisar = () => { if (App.rota() === 'dashboard') App.tela(true); };
addEventListener('storage', e => { if (e.key !== CHAVE || !e.newValue) return; try { Store.S = Object.assign(vazio(), JSON.parse(e.newValue).S); Store.aviso(); } catch (x) { /* ignora cópia inválida */ } });
