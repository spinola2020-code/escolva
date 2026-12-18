/* Faixa de simulação, troca de perfil, impressão e GPS simulados. */
(function () {
  "use strict";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* GPS simulado (o ambiente de teste bloqueia a localização real) */
  const fake = { getCurrentPosition(ok) { setTimeout(() => ok({ coords: { latitude: -23.5505, longitude: -46.6333, accuracy: 22 } }), 600); } };
  try { Object.defineProperty(navigator, "geolocation", { value: fake, configurable: true }); } catch (e) { }
  /* Impressão simulada: mostra a prévia do que sairia na impressora */
  window.print = function () {
    const pa = document.getElementById("printarea"); if (!pa) return;
    let m = document.getElementById("sim-prev"); if (m) m.remove();
    m = document.createElement("div"); m.id = "sim-prev";
    m.style.cssText = "position:fixed;inset:0;z-index:200;background:rgba(10,20,40,.7);overflow:auto;padding:16px";
    m.innerHTML = '<div style="max-width:720px;margin:0 auto;background:#fff;color:#111;border-radius:14px;padding:16px"><p style="margin:0 0 10px;font:600 14px system-ui"><b>Prévia da impressão (simulação).</b> Na versão real abre a janela de impressão ou "Salvar em PDF".</p><button id="sim-prev-x" style="font:600 14px system-ui;padding:8px 14px;border-radius:10px;border:1px solid #0b6b57;background:#0b6b57;color:#fff;cursor:pointer">Fechar prévia</button><div style="margin-top:12px"></div></div>';
    m.firstChild.lastChild.innerHTML = pa.innerHTML;
    m.querySelectorAll("figure,.pslide").forEach(x => x.style.cssText += ";margin:0 0 12px;border:1px solid #ccc;display:block");
    m.querySelectorAll("img").forEach(i => i.style.maxWidth = "100%");
    document.body.appendChild(m);
    document.getElementById("sim-prev-x").onclick = () => m.remove();
  };
  function faixa() {
    const S = window.__SIM, atual = S.cur();
    const bar = document.createElement("div"); bar.id = "sim-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Controles da simulação");
    bar.style.cssText = "background:#7a3b00;color:#fff;font:600 13px system-ui;padding:8px 12px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:center;text-align:center";
    const lista = S.list();
    bar.innerHTML = `<span>SIMULAÇÃO · dados fictícios · nada é enviado a servidor · senha de qualquer conta: <b>simulacao</b></span>
<label style="display:flex;gap:6px;align-items:center;color:#fff">Entrar como <select id="sim-p" style="font:600 13px system-ui;padding:4px 6px;border-radius:8px"><option value="">escolha…</option>${lista.map(p => `<option value="${p.id}" ${p.id === atual ? "selected" : ""}>${esc(p.nome)}${p.admin ? " (coordenação)" : p.papel === "professor" ? " (professor)" : ""}</option>`).join("")}</select></label>
<button id="sim-r" style="font:600 13px system-ui;padding:4px 10px;border-radius:8px;border:0;cursor:pointer">Reiniciar dados</button>`;
    document.body.insertBefore(bar, document.body.firstChild);
    document.getElementById("sim-p").onchange = e => { if (e.target.value) S.persona(e.target.value); };
    document.getElementById("sim-r").onclick = () => S.reset();
  }
  /* getSession do app define o usuário; a faixa lê depois do boot */
  addEventListener("load", () => setTimeout(faixa, 400));
})();
