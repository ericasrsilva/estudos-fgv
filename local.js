/* Versão independente: faz no próprio aparelho o que, dentro do Claude, era feito pela plataforma. */
window.APP = {instalar: null, avisar: null};
(() => {
  /* Baixar ou compartilhar arquivos */
  const downloads = {async save({filename, data}) {
    const b = data instanceof Blob ? data : new Blob([data], {type: /json$/.test(filename) ? 'application/json' : 'text/plain;charset=utf-8'}), f = new File([b], filename, {type: b.type || 'application/octet-stream'});
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [f]})) try { await navigator.share({files: [f]}); return {status: 'saved'}; } catch (e) { if (e.name === 'AbortError') throw {code: 'declined'}; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return {status: 'saved'};
  }};
  /* PDF do edital: fica no aparelho e é entregue pelo sw.js */
  const assets = {
    async upload(f) { if (!window.caches || !navigator.serviceWorker?.controller) throw {message: 'Feche e abra o app uma vez antes de anexar o PDF.'}; const id = 'edital-' + Date.now() + '.pdf', url = new URL('arquivo/' + id, location.href.split('#')[0]).href; await (await caches.open('arquivos')).put(url, new Response(f, {headers: {'Content-Type': 'application/pdf'}})); return {id, url}; },
    async delete(id) { const c = await caches.open('arquivos'); for (const r of await c.keys()) if (r.url.endsWith('/' + id)) await c.delete(r); }
  };
  /* IA: o app monta o pedido, você cola no Claude e traz a resposta de volta */
  const pedir = (texto, signal, json) => new Promise((ok, no) => {
    const d = document.createElement('dialog'); d.className = 'larga';
    d.innerHTML = `<div class="dtopo"><h2>Usar a IA</h2></div><div class="dcorpo"><p><b>1.</b> Copie o pedido e cole em uma conversa nova do <a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a>.</p><textarea id="ia-p" class="cod" rows="5" readonly aria-label="Pedido"></textarea><div class="linha"><button type="button" class="bt pri" id="ia-c">Copiar pedido</button></div><p style="margin-top:20px"><b>2.</b> Copie a resposta inteira e cole aqui.</p><textarea id="ia-r" rows="7" aria-label="Resposta da IA"></textarea><p id="ia-e" class="ruim" role="alert"></p><div class="linha"><button type="button" class="bt pri" id="ia-o">Usar resposta</button><button type="button" class="bt" id="ia-x">Cancelar</button></div></div>`;
    document.body.append(d); const $ = s => d.querySelector(s), sai = () => { signal?.removeEventListener('abort', canc); d.close(); d.remove(); }, canc = () => { sai(); no({code: 'cancelled'}); };
    $('#ia-p').value = texto; signal?.addEventListener('abort', canc); d.oncancel = e => { e.preventDefault(); if (!$('#ia-r').value.trim()) canc(); else $('#ia-e').textContent = 'Há uma resposta colada. Toque em Usar resposta ou em Cancelar.'; }; $('#ia-x').onclick = canc;
    $('#ia-c').onclick = async () => { try { await navigator.clipboard.writeText(texto); } catch (e) { $('#ia-p').select(); document.execCommand('copy'); } $('#ia-c').textContent = 'Copiado'; };
    $('#ia-o').onclick = () => { const t = $('#ia-r').value.trim(); if (!t) return $('#ia-e').textContent = 'Cole a resposta primeiro.'; if (!json) { sai(); return ok(t); } const v = lerJson(t); if (v === undefined) return $('#ia-e').textContent = 'Não consegui ler essa resposta. Confira se copiou tudo, do primeiro ao último colchete ou chave.'; sai(); ok(v); };
    d.showModal();
  });
  const lerJson = t => { const c = t.match(/```(?:json)?\s*([\s\S]*?)```/)?.[1], T = [c, t].filter(Boolean); for (const x of T) { const i = x.search(/[[{]/), f = Math.max(x.lastIndexOf('}'), x.lastIndexOf(']')); for (const y of [x, x.slice(i, f + 1)]) try { const v = JSON.parse(y); if (v && typeof v === 'object') return v; } catch (e) { /* tenta o próximo */ } } };
  const sample = async (p, o = {}) => ({text: await pedir(p, o.signal, false)}); sample.json = (p, o = {}) => pedir(p + '\n\nEntregue o JSON em um único bloco de código, sem texto fora dele.', o.signal, true); sample.limits = async () => ({webSearch: false, images: false});
  window.claude = {use: async n => ({downloads, assets, sample})[n] || null};
  /* Instalação e uso sem internet */
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('sem modo offline', e)));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); APP.instalar = e; APP.avisar?.(); }); addEventListener('appinstalled', () => { APP.instalar = null; APP.avisar?.(); });
  navigator.storage?.persist?.().catch(() => {});
})();
