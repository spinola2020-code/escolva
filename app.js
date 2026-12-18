"use strict";
/* MAKIGUTI TSB v2. Sem script embutido na página (CSP), sem senha fixa, sem dados de login no código.
   Autenticação, permissões e correção ficam no servidor (Supabase: Auth + RLS + funções). */
const CFG = window.MAKIGUTI_CONFIG || {};
const CONFIGURED = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && !/COLE_AQUI/.test(CFG.SUPABASE_URL + CFG.SUPABASE_ANON_KEY));
const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = d => d ? new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "";
const live = m => { const l = $("#live"); if (l) { l.textContent = ""; setTimeout(() => l.textContent = m, 30); } };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};

/* ---------- ícones ---------- */
const P = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 20a4 4 0 0 1-4-4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  tool: '<path d="M14 6a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9"/><path d="M14 6l-2-2"/>',
  repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  arrow: '<path d="M9 5l7 7-7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5 7-5s7 1.5 7 5M17 4.5a3.5 3.5 0 0 1 0 7M22 20c0-3-2-4.5-4.5-4.9"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  print: '<path d="M7 8V3h10v5M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>'
};
const ico = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

/* ---------- estado ---------- */
let sb = null, RECOV = false;
let S = fresh();
function fresh() { return { user: null, perfil: null, turmas: [], disc: [], aulas: [], mats: [], ativs: [], tent: [], prog: new Set(), modulos: [], profs: [], avals: [], notas: [], recados: [], loc: null }; }
const isProf = () => S.perfil && S.perfil.papel === "professor";
const dcls = d => d && d.slug === "biosseguranca" ? "bio" : "mat";
const discById = id => S.disc.find(d => d.id === id);
const turmaNome = id => (S.turmas.find(t => t.id === id) || {}).nome || "";
const first = s => String(s || "").trim().split(/\s+/)[0] || "";

/* ---------- acesso ao servidor ---------- */
async function q(p) { const r = await p; if (r.error) throw r.error; return r.data; }
function msgErro(e) {
  const m = String((e && (e.message || e.error_description)) || e || "");
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(m)) return "Sem conexão com o servidor. Verifique a internet e tente de novo.";
  if (/perfil_incompleto/.test(m)) return "Complete seu nome e sua turma em Conta antes de enviar.";
  if (/fora_do_prazo/.test(m)) return "Esta atividade está fora do prazo de envio.";
  if (/atividade_indisponivel/.test(m)) return "Esta atividade não está disponível agora.";
  if (/apenas_alunos/.test(m)) return "Somente alunos enviam atividades.";
  if (/resposta_muito_longa/.test(m)) return "Uma das respostas passou do limite de 5.000 caracteres.";
  if (/chat_desligado/.test(m)) return "O professor desligou o chat desta turma.";
  if (/muito_rapido/.test(m)) return "Devagar: espere alguns segundos para enviar outra mensagem.";
  if (/conta_suspensa|conta_inativa/.test(m)) return "Seu acesso está suspenso. Procure seu professor.";
  if (/limite_de_arquivos|arquivos_invalidos/.test(m)) return "Limite de 5 arquivos por envio.";
  if (/Bucket not found|storage/i.test(m) && /not found|exceeded|size|mime/i.test(m)) return "Não foi possível guardar o arquivo (tamanho ou tipo não aceito).";
  if (/nao_autenticado|JWT|not authenticated/i.test(m)) return "Sua sessão expirou. Entre novamente.";
  if (/ainda_nao_e_hora/.test(m)) return "Este item ainda não está agendado para revisão.";
  if (/row-level security|permission denied|42501/i.test(m)) return "Você não tem permissão para esta ação.";
  if (/rate limit|over_email_send_rate_limit|too many/i.test(m)) return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  return "Não foi possível concluir. Tente novamente. (" + m.slice(0, 120) + ")";
}
async function loadAll() {
  const uid = S.user.id;
  const [perfil, turmas, disc, aulas, mats, ativs, tent, prog, modulos, profs, avals, notas] = await Promise.all([
    q(sb.from("perfis").select("*").eq("id", uid).maybeSingle()),
    q(sb.from("turmas").select("*").order("nome")),
    q(sb.from("disciplinas").select("*").order("nome")),
    q(sb.from("aulas").select("*").order("ordem")),
    q(sb.from("materiais").select("*").order("criado_em")),
    q(sb.from("atividades").select("*").order("criado_em")),
    q(sb.from("tentativas_resumo").select("*").order("enviada_em", { ascending: false }).limit(1000)),
    q(sb.from("progresso_aulas").select("aula_id").eq("aluno_id", uid)),
    q(sb.from("modulos").select("*").order("ordem")),
    q(sb.from("professores_lista").select("*")),
    q(sb.from("avaliacoes").select("*")),
    q(sb.from("notas").select("*"))
  ]);
  S.perfil = perfil; S.turmas = turmas; S.disc = disc; S.aulas = aulas; S.mats = mats; S.ativs = ativs; S.tent = tent;
  S.prog = new Set(prog.map(x => x.aula_id));
  S.modulos = modulos; S.profs = profs; S.avals = avals; S.notas = notas;
  await Promise.all([loadRecados(), loadLoc()]);
}
async function loadRecados() { S.recados = await q(sb.from("recados").select("*").order("criado_em", { ascending: false }).limit(30)); }
async function loadLoc() { const r = await q(sb.from("localizacoes_prof").select("*").limit(1)); S.loc = r[0] || null; }
const modNome = id => (S.modulos.find(m => m.id === id) || {}).nome || "sem módulo";
const profNome = id => (S.profs.find(p => p.id === id) || {}).nome || "";
const fmtN = n => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function discVisiveis() { return S.disc.filter(d => d.ativo !== false && (isProf() || !S.perfil.modulo_id || d.modulo_id === S.perfil.modulo_id)); }

/* ---------- navegação ---------- */
/* Na simulação publicada dentro de um visualizador, a rota fica em memória (o visualizador não aceita #/rota). */
let VR = "";
const hashNow = () => CFG.SIMULACAO ? VR : location.hash;
const setHash = h => { if (CFG.SIMULACAO) { VR = h; if (typeof route === "function" && S.user !== undefined) route(); } else location.hash = h; };
const go = (v, a) => setHash("#/" + v + (a ? "/" + a : ""));
function parse() { const h = hashNow().replace(/^#\/?/, "").split("/"); return { v: h[0] || "home", a: h[1] || "", b: h[2] || "" }; }
const bar = (t, back) => `<div class="bar wrap"><button data-act="back" data-a="${esc(back || "")}" aria-label="Voltar">${ico("left", 20)}</button><h2>${esc(t)}</h2></div>`;
const wait = () => { app.innerHTML = '<main class="wrap" style="padding-top:60px">Carregando…</main>'; };
const fail = (e, retry) => { app.innerHTML = bar("Ops", "home") + `<main class="wrap"><div class="card"><p>${esc(msgErro(e))}</p><button class="btn" data-act="reload">Tentar de novo</button></div></main>`; live("Erro ao carregar"); };

function renderNav(v) {
  const nav = $("#nav");
  if (!S.perfil) { nav.hidden = true; return; }
  nav.hidden = false;
  const stu = [["home", "Início", "home"], ["disc", "Disciplinas", "book"], ["prat", "Atividades", "check"], ["notas", "Notas", "star"], ["conta", "Conta", "user"]];
  const pro = [["pp", "Painel", "list"], ["pc", "Conteúdo", "edit"], ["pa", "Alunos", "users"], ["pn", "Notas", "star"], ["conta", "Conta", "user"]];
  const T = isProf() ? pro : stu;
  const on = { home: "home", disc: "disc", ebook: "disc", aula: "disc", prat: "prat", ativ: "prat", res: "prat", rev: "home", chat: "home", notas: "notas", conta: "conta", priv: "conta", curso: "conta", pn: "pn", pp: "pp", pt: "pp", pc: "pc", pq: "pc", pa: "pa" }[v];
  nav.innerHTML = `<div>` + T.map(t => `<button data-act="nav" data-a="${t[0]}" class="${on === t[0] ? "on" : ""}" ${on === t[0] ? 'aria-current="page"' : ""}>${ico(t[2])}${t[1]}</button>`).join("") + "</div>";
}

async function route() {
  if (!CONFIGURED) return setup();
  const { v, a, b } = parse();
  if (!S.user) return loginView();
  if (!S.perfil) return fail(new Error("Perfil não encontrado. Saia e entre novamente."));
  renderNav(v);
  if (!S.perfil.ativo) return suspensoView();
  if (!isProf() && (!S.perfil.nome || !S.perfil.turma_id || !S.perfil.professor_id || !S.perfil.modulo_id) && v !== "conta" && v !== "priv") return go("conta");
  if (v !== "chat") leaveChat();
  window.scrollTo(0, 0);
  const stu = { home, disc, ebook: ebookView, aula: aulaView, prat, ativ: ativView, res: resView, rev: revView, notas, chat: chatView, conta, priv };
  const pro = { pp: painel, pt: ptView, pc: contView, pq: questView, pa: alunosView, pn: pnView, chat: chatView, curso: cursoView, conta, priv };
  const table = isProf() ? pro : stu;
  if (v === "curso" && !S.perfil.admin) return go("pp");
  const fn = table[v] || (isProf() ? painel : home);
  try { await fn(a, b); } catch (e) { fail(e); }
  const h = app.querySelector("h2,h1"); if (h) live(h.textContent);
}
addEventListener("hashchange", route);

/* ---------- configuração ausente ---------- */
function setup() {
  app.innerHTML = `<main class="wrap login"><div class="card"><h1 style="font-size:22px">Configuração pendente</h1><p>Este aplicativo ainda não está ligado ao banco de dados. Um administrador precisa criar o projeto no Supabase e preencher <code>config.js</code> com a URL e a chave pública do projeto (veja docs/IMPLANTACAO.md).</p><p class="mut">Enquanto isso, nenhum login ou envio funciona. O aplicativo não simula autenticação nem recebimento de atividades.</p></div></main>`;
}

/* ---------- login com e-mail e senha ---------- */
let loginEmail = "", LMODE = "in", LMSG = "", LROLE = "aluno", LCHECK = false;
function logo() { return `<div style="text-align:center;margin-bottom:12px"><img src="escova-logo.png" width="180" height="180" alt="ESCOVA, app educacional do curso de Formação de TSB" style="max-width:60%;height:auto"></div>`; }
function loginView(mode) {
  if (mode) { LMODE = mode; LMSG = ""; }
  $("#nav").hidden = true;
  const up = LMODE === "up", rs = LMODE === "reset", e = esc(loginEmail);
  const prof = LROLE === "professor", titulo = (up ? "Criar conta" : rs ? "Recuperar senha" : "Entrar") + (rs ? "" : prof ? " como professor" : " como aluno");
  app.innerHTML = `<main class="wrap login">${logo()}<div class="card"><h1 style="font-size:22px;margin-bottom:6px">${titulo}</h1>
<p class="mut" style="margin-top:0">ESCOVA · Curso Técnico em Saúde Bucal · EMEPSP Prof. Makiguti</p>
<div class="seg" role="group" aria-label="Quem é você"><button data-act="lrole" data-a="aluno" class="${!prof ? "on" : ""}" aria-pressed="${!prof}">Sou aluno</button><button data-act="lrole" data-a="professor" class="${prof ? "on" : ""}" aria-pressed="${prof}">Sou professor</button></div>
<div class="seg" role="group" aria-label="Acesso"><button data-act="lmode" data-a="in" class="${LMODE === "in" ? "on" : ""}">Entrar</button><button data-act="lmode" data-a="up" class="${up ? "on" : ""}">Criar conta</button></div>
${LMSG ? `<div class="pend" role="status">${esc(LMSG)}</div>` : ""}
<label for="em">E-mail</label><input id="em" type="email" autocomplete="email" inputmode="email" value="${e}" data-enter="lsubmit">
${rs ? "" : `<label for="pw">${up ? "Crie uma senha (mínimo 8 caracteres)" : "Senha"}</label><input id="pw" type="password" autocomplete="${up ? "new-password" : "current-password"}" minlength="8" data-enter="lsubmit">`}
${up ? '<label for="pw2">Repita a senha</label><input id="pw2" type="password" autocomplete="new-password" data-enter="lsubmit">' : ""}
<div id="er" class="err" role="alert"></div>
<button class="btn full" id="bl" data-act="lsubmit">${up ? "Criar conta" : rs ? "Enviar link para criar nova senha" : "Entrar"}</button>
${LMODE === "in" ? '<p style="text-align:center;margin-bottom:0"><button class="btn s o" data-act="lmode" data-a="reset">Esqueci a senha</button></p>' : rs ? '<p style="text-align:center;margin-bottom:0"><button class="btn s o" data-act="lmode" data-a="in">Voltar</button></p>' : ""}
<p class="mut" style="font-size:12px;margin-top:14px">${prof ? "Professores entram com o e-mail autorizado pela coordenação do curso. Outro e-mail não dá acesso de professor." : "Qualquer e-mail pode ser usado. Depois de entrar, você escolhe sua turma e seu professor."} Ao criar a conta, você concorda com o <a href="#/priv">aviso de privacidade</a>.</p></div></main>`;
  const f = $("#em"); if (f && !f.value) f.focus();
}
function recoveryView() {
  $("#nav").hidden = true;
  app.innerHTML = `<main class="wrap login">${logo()}<div class="card"><h1 style="font-size:22px">Nova senha</h1><label for="pw">Nova senha (mínimo 8 caracteres)</label><input id="pw" type="password" autocomplete="new-password" data-enter="newpass"><label for="pw2">Repita a senha</label><input id="pw2" type="password" autocomplete="new-password" data-enter="newpass"><div id="er" class="err" role="alert"></div><button class="btn full" data-act="newpass">Salvar nova senha</button></div></main>`;
}
function suspensoView() {
  $("#nav").hidden = true;
  app.innerHTML = `<main class="wrap login">${logo()}<div class="card"><h1 style="font-size:22px">Acesso suspenso</h1><p>Seu acesso ao ESCOVA está suspenso${S.perfil.motivo_suspensao ? ": " + esc(S.perfil.motivo_suspensao) : ""}.</p><p class="mut">Procure seu professor ou a coordenação do curso.</p><button class="btn o full" data-act="logout">Sair</button></div></main>`;
}
async function entrar(user, checar) {
  S.user = user;
  await loadAll();
  if (checar && S.perfil) {
    const querProf = LROLE === "professor", ehProf = S.perfil.papel === "professor";
    if (querProf !== ehProf) {
      S = fresh(); await sb.auth.signOut();
      const msg = querProf ? "Este e-mail não está autorizado como professor. Peça à coordenação para autorizar e tente de novo. Se você é aluno, escolha \"Sou aluno\"." : "Este e-mail é de professor. Escolha \"Sou professor\" para entrar.";
      if (CFG.SIMULACAO) VR = ""; else location.hash = "";
      loginView("in"); LMSG = msg; loginView(); return;
    }
  }
  const hh = hashNow(); if (!hh || /^#\/?$/.test(hh) || /access_token|type=/.test(hh)) { if (CFG.SIMULACAO) VR = isProf() ? "#/pp" : "#/home"; else location.hash = isProf() ? "#/pp" : "#/home"; }
  route();
}

/* ---------- ações (delegação de eventos, sem onclick inline) ---------- */
const A = {
  lrole(el, a) { loginEmail = ($("#em") || {}).value || loginEmail; LROLE = a; loginView(); },
  lmode(el, a) { loginEmail = ($("#em") || {}).value || loginEmail; loginView(a); },
  async lsubmit(el) {
    const em = $("#em").value.trim().toLowerCase(), pw = $("#pw") ? $("#pw").value : "", er = $("#er");
    loginEmail = em; er.textContent = "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { er.textContent = "Digite um e-mail válido."; return; }
    const redirect = location.origin + location.pathname;
    if (LMODE === "reset") {
      el.disabled = true;
      await sb.auth.resetPasswordForEmail(em, { redirectTo: redirect });
      loginView("in"); LMSG = "Se este e-mail tiver conta, enviamos um link para criar uma nova senha. Veja também o spam."; loginView(); return;
    }
    if (!pw) { er.textContent = "Digite a senha."; return; }
    if (LMODE === "up") {
      if (pw.length < 8) { er.textContent = "A senha precisa ter pelo menos 8 caracteres."; return; }
      if (pw !== $("#pw2").value) { er.textContent = "As senhas não são iguais."; return; }
      el.disabled = true;
      const { data, error } = await sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: redirect } });
      if (error) { el.disabled = false; er.textContent = /already|registered/i.test(error.message) ? "Este e-mail já tem conta. Use Entrar." : msgErro(error); return; }
      if (data.session) { try { await entrar(data.session.user, true); } catch (e) { el.disabled = false; er.textContent = msgErro(e); } return; }
      loginView("in"); LMSG = "Conta criada. Enviamos um link de confirmação para o seu e-mail. Confirme e depois entre com e-mail e senha."; loginView(); return;
    }
    el.disabled = true;
    const { data, error } = await sb.auth.signInWithPassword({ email: em, password: pw });
    if (error || !data.session) {
      el.disabled = false;
      const m = String((error && error.message) || "");
      er.textContent = /not confirmed/i.test(m) ? "Confirme seu e-mail pelo link que enviamos e tente de novo." : /banned/i.test(m) ? "Acesso suspenso. Procure seu professor ou a coordenação." : /rate|too many/i.test(m) ? "Muitas tentativas. Aguarde alguns minutos." : "E-mail ou senha incorretos.";
      return;
    }
    try { await entrar(data.session.user, true); } catch (e) { el.disabled = false; er.textContent = msgErro(e); }
  },
  async newpass(el) {
    const a = $("#pw").value, b = $("#pw2").value, er = $("#er");
    if (a.length < 8) { er.textContent = "A senha precisa ter pelo menos 8 caracteres."; return; }
    if (a !== b) { er.textContent = "As senhas não são iguais."; return; }
    el.disabled = true;
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) { el.disabled = false; er.textContent = msgErro(error); return; }
    RECOV = false; toast("Senha alterada."); const { data } = await sb.auth.getSession(); await entrar(data.session.user);
  },
  async logout() { leaveChat(); await sb.auth.signOut(); S = fresh(); loginEmail = ""; if (CFG.SIMULACAO) VR = ""; else location.hash = ""; loginView("in"); },
  nav(el, a) { go(a === "disc" ? "disc/" + ((discVisiveis()[0] || {}).slug || "") : a); },
  back(el, a) { if (a) go(a); else if (!CFG.SIMULACAO && history.length > 1) history.back(); else go(isProf() ? "pp" : "home"); },
  reload() { route(); },
  open(el, a, b) { go(a, b); },
  /* leitores */
  gp(el, a) { EBp = Math.max(1, Math.min(343, +a || 1)); rd(); },
  ebsec(el, a) { ebSec = a; ebList(); document.querySelectorAll("[data-act=ebsec]").forEach(x => x.classList.toggle("mat", x.dataset.a === a)); document.querySelectorAll("[data-act=ebsec]").forEach(x => x.classList.toggle("o", x.dataset.a !== a)); },
  gs(el, a) { gs(+a); },
  async concluir(el, a) {
    el.disabled = true;
    try {
      if (S.prog.has(a)) { await q(sb.from("progresso_aulas").delete().eq("aula_id", a).eq("aluno_id", S.user.id)); S.prog.delete(a); }
      else { await q(sb.from("progresso_aulas").insert({ aluno_id: S.user.id, aula_id: a })); S.prog.add(a); }
      live("Progresso atualizado"); route();
    } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  /* atividade */
  pick(el, qid, i) { draftSet(qid, i === "true" ? true : i === "false" ? false : +i); const g = el.parentElement; g.querySelectorAll(".opt").forEach(o => { o.classList.remove("sel"); o.setAttribute("aria-checked", "false"); }); el.classList.add("sel"); el.setAttribute("aria-checked", "true"); },
  auto(el, a) { D.auto = +a; draftSave(); document.querySelectorAll("[data-act=auto]").forEach(x => x.classList.toggle("on", x.dataset.a === a)); },
  async enviar(el, a) { await enviar(el, a); },
  /* revisão */
  async revresp(el, qid, i) {
    el.disabled = true;
    try {
      const r = await q(sb.rpc("responder_revisao", { p_questao: qid, p_resposta: i === "true" ? true : i === "false" ? false : +i }));
      REV.done = { ok: r.correta, fb: r.feedback, prox: r.proxima_em }; revDraw();
    } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  revnext() { REV.i++; REV.done = null; revDraw(); },
  /* conta */
  async salvarconta(el) {
    const nome = $("#cn").value.trim().replace(/\s+/g, " "), turma = $("#ct").value, stu = !isProf();
    const mo = stu ? $("#cmo").value : null, pf = stu ? $("#cpf").value : null;
    if (nome.split(" ").length < 2 || nome.length > 120) { $("#er").textContent = "Digite nome e sobrenome."; return; }
    if (!turma) { $("#er").textContent = "Escolha sua turma."; return; }
    if (stu && !mo) { $("#er").textContent = "Escolha seu módulo."; return; }
    if (stu && !pf) { $("#er").textContent = "Escolha seu professor."; return; }
    el.disabled = true; $("#er").textContent = "";
    try {
      const up = { nome, turma_id: turma }; if (stu) { up.modulo_id = mo; if (!S.perfil.professor_id) up.professor_id = pf; }
      await q(sb.from("perfis").update(up).eq("id", S.user.id));
      Object.assign(S.perfil, up); live("Dados salvos"); toast("Dados salvos."); go(isProf() ? "pp" : "home");
    } catch (e) { $("#er").textContent = msgErro(e); }
    el.disabled = false;
  },
  /* professor */
  filtro(el, a) { PF[a] = el.value; painelList(); },
  async csv() { exportCsv(); },
  async devolver(el, a) {
    const texto = $("#dv-t").value.trim(), status = $("#dv-s").value;
    el.disabled = true;
    try {
      await q(sb.from("devolutivas").insert({ tentativa_id: a, professor_id: S.user.id, texto: texto || null, status }));
      const t = S.tent.find(x => x.id === a); if (t) t.status = status;
      toast("Devolutiva registrada."); route();
    } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async addativ(el) {
    const titulo = $("#na-t").value.trim(); if (!titulo) { toast("Informe o título."); return; }
    el.disabled = true;
    try {
      const row = { disciplina_id: $("#na-d").value, titulo, tipo: $("#na-k").value, instrucoes: $("#na-i").value.trim() || null, publicada: false, abre_em: $("#na-ab").value ? new Date($("#na-ab").value).toISOString() : null, fecha_em: $("#na-fe").value ? new Date($("#na-fe").value).toISOString() : null };
      const r = await q(sb.from("atividades").insert(row).select().single());
      S.ativs.push(r); toast("Atividade criada como rascunho."); go("pq", r.id);
    } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async togglepub(el, tabela, id) {
    const campo = tabela === "materiais" ? "publicado" : "publicada";
    const lista = tabela === "materiais" ? S.mats : tabela === "aulas" ? S.aulas : S.ativs;
    const it = lista.find(x => x.id === id); if (!it) return;
    el.disabled = true;
    try { await q(sb.from(tabela).update({ [campo]: !it[campo] }).eq("id", id)); it[campo] = !it[campo]; route(); }
    catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async addmat(el) {
    const titulo = $("#nm-t").value.trim(), url = $("#nm-u").value.trim();
    if (!titulo || !/^https:\/\/[^\s]+$/.test(url)) { toast("Informe título e um link que comece com https://"); return; }
    el.disabled = true;
    try {
      const r = await q(sb.from("materiais").insert({ disciplina_id: $("#nm-d").value, titulo, tipo: $("#nm-k").value, url, publicado: false, criado_por: S.user.id }).select().single());
      S.mats.push(r); toast("Material criado como rascunho."); route();
    } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async delmat(el, id) {
    if (el.dataset.sure !== "1") { el.dataset.sure = "1"; el.textContent = "Confirmar exclusão"; return; }
    try { const m = S.mats.find(x => x.id === id); await q(sb.from("materiais").delete().eq("id", id)); if (m && m.arquivo_path) sb.storage.from("midia").remove([m.arquivo_path]).catch(() => { }); S.mats = S.mats.filter(x => x.id !== id); route(); } catch (e) { toast(msgErro(e)); }
  },
  async addaula(el) {
    const titulo = $("#nu-t").value.trim(), link = $("#nu-u").value.trim(), tipo = link ? "link" : "texto";
    if (!titulo) { toast("Informe o título."); return; }
    if (link && !/^https:\/\/[^\s]+$/.test(link)) { toast("O link precisa começar com https://"); return; }
    el.disabled = true;
    try {
      const d = $("#nu-d").value, ordem = S.aulas.filter(x => x.disciplina_id === d).length + 1;
      const r = await q(sb.from("aulas").insert({ disciplina_id: d, ordem, titulo, tipo, referencia: link || null, publicada: false }).select().single());
      S.aulas.push(r); toast("Aula criada como rascunho."); route();
    } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async addq(el, ativ) {
    const tipo = $("#nq-k").value, enun = $("#nq-e").value.trim(), fb = $("#nq-f").value.trim(), val = $("#nq-v").checked;
    if (!enun) { toast("Informe o enunciado."); return; }
    let alts = null, correta = null;
    if (tipo === "multipla_escolha") {
      alts = $("#nq-a").value.split("\n").map(s => s.trim()).filter(Boolean);
      const n = +$("#nq-c").value;
      if (alts.length < 2) { toast("Informe ao menos duas alternativas, uma por linha."); return; }
      if (val && !(n >= 1 && n <= alts.length)) { toast("Para validar, informe o número da alternativa correta."); return; }
      if (n >= 1 && n <= alts.length) correta = n - 1;
    } else if (tipo === "verdadeiro_falso") {
      const v = $("#nq-vf").value; if (v) correta = v === "true";
      if (val && correta === null) { toast("Para validar, escolha Verdadeiro ou Falso."); return; }
    }
    el.disabled = true;
    try {
      const ordem = (QST.length || 0) + 1;
      const r = await q(sb.from("questoes").insert({ atividade_id: ativ, ordem, tipo, enunciado: enun, alternativas: alts, validada: false }).select().single());
      if (correta !== null) await q(sb.from("gabaritos").insert({ questao_id: r.id, correta, feedback: fb || null }));
      if (val) await q(sb.from("questoes").update({ validada: true }).eq("id", r.id));
      toast(val ? "Questão salva e validada." : "Questão salva como pendente de validação."); route();
    } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async valq(el, id, v) {
    el.disabled = true;
    try {
      if (v === "1") {
        const g = QG[id]; const qq = QST.find(x => x.id === id);
        if (qq && qq.tipo !== "discursiva" && !g) { el.disabled = false; toast("Cadastre o gabarito antes de validar."); return; }
      }
      await q(sb.from("questoes").update({ validada: v === "1" }).eq("id", id)); route();
    } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async delq(el, id) {
    if (el.dataset.sure !== "1") { el.dataset.sure = "1"; el.textContent = "Confirmar exclusão"; return; }
    try { await q(sb.from("questoes").delete().eq("id", id)); route(); } catch (e) { toast(msgErro(e)); }
  },
  async gabq(el, id) {
    const qq = QST.find(x => x.id === id); if (!qq) return;
    let correta = null;
    if (qq.tipo === "multipla_escolha") { const n = +$("#gq-" + id).value; if (!(n >= 1 && n <= qq.alternativas.length)) { toast("Número de alternativa inválido."); return; } correta = n - 1; }
    else { const v = $("#gq-" + id).value; if (!v) { toast("Escolha Verdadeiro ou Falso."); return; } correta = v === "true"; }
    el.disabled = true;
    try { await q(sb.from("gabaritos").upsert({ questao_id: id, correta, feedback: $("#gf-" + id).value.trim() || null })); toast("Gabarito salvo."); route(); }
    catch (e) { el.disabled = false; toast(msgErro(e)); }
  }
};
document.addEventListener("click", ev => {
  const ln = ev.target.closest("a[href^=\"#/\"]"); if (ln && CFG.SIMULACAO) { ev.preventDefault(); setHash(ln.getAttribute("href")); return; }
  const el = ev.target.closest("[data-act]"); if (!el || !A[el.dataset.act]) return;
  ev.preventDefault();
  Promise.resolve(A[el.dataset.act](el, el.dataset.a, el.dataset.b)).catch(e => toast(msgErro(e)));
});
document.addEventListener("change", ev => { const el = ev.target.closest("[data-ch]"); if (el && A[el.dataset.ch]) A[el.dataset.ch](el, el.dataset.a); });
document.addEventListener("input", ev => {
  const el = ev.target;
  if (el.dataset && el.dataset.txt) draftSet(el.dataset.txt, el.value);
  if (el.dataset && el.dataset.in && A[el.dataset.in]) A[el.dataset.in](el, el.dataset.a);
});
document.addEventListener("keydown", ev => {
  if (ev.key === "Enter" && ev.target.dataset && ev.target.dataset.enter) { ev.preventDefault(); A[ev.target.dataset.enter]($("[data-act=" + ev.target.dataset.enter + "]")); }
  if (view() === "aula" && !/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) { if (ev.key === "ArrowRight") gs(AS + 1); if (ev.key === "ArrowLeft") gs(AS - 1); }
});
const view = () => parse().v;
function toast(m) { live(m); let t = $("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); t.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(90px + env(safe-area-inset-bottom,0px));background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:12px;z-index:60;max-width:90%;font-size:14px"; document.body.appendChild(t); } t.textContent = m; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 4500); }

/* ---------- aluno: início ---------- */
const statusTag = s => s === "corrigida" ? '<span class="tag ok">Corrigida</span>' : s === "em_correcao" ? '<span class="tag warn">Em correção</span>' : '<span class="tag n">Recebida</span>';
function aberta(a) { const n = Date.now(); return a.publicada && (!a.abre_em || new Date(a.abre_em) <= n) && (!a.fecha_em || new Date(a.fecha_em) >= n); }
async function home() {
  await Promise.all([loadRecados(), loadLoc()]);
  const feitas = new Set(S.tent.map(t => t.atividade_id)), vis = discVisiveis().map(d => d.id);
  const abertas = S.ativs.filter(a => aberta(a) && vis.includes(a.disciplina_id));
  const desafio = abertas.find(a => a.tipo === "desafio");
  const pend = abertas.filter(a => a.tipo !== "desafio" && !feitas.has(a.id));
  const aulasPub = S.aulas.filter(a => a.publicada && vis.includes(a.disciplina_id)), conc = aulasPub.filter(a => S.prog.has(a.id)).length;
  const pct = aulasPub.length ? Math.round(conc * 100 / aulasPub.length) : 0;
  const ret = S.tent.slice(0, 4), prof = S.profs.find(p => p.id === S.perfil.professor_id) || {};
  const tile = (act, a, b, txt, ic, cls) => `<button class="tile" data-act="${act}" ${a ? `data-a="${a}"` : ""} ${b ? `data-b="${b}"` : ""}><span class="chip ${cls}">${ico(ic)}</span>${txt}</button>`;
  app.innerHTML = `<header class="hero"><div class="wrap"><div class="top"><img src="escova-logo.png" width="72" height="72" alt="ESCOVA" style="border-radius:18px;background:#fff"></div>
<span class="pill" style="margin-top:20px">${esc(modNome(S.perfil.modulo_id))} · Curso Técnico em Saúde Bucal</span><h1>Olá, ${esc(first(S.perfil.nome))}</h1><p>Aulas, atividades, notas e recados da sua turma.</p>
${prof.nome ? `<div class="profs"><span><b>${esc(prof.nome.split(" ").map(x => x[0]).slice(0, 2).join(""))}</b>Prof. ${esc(prof.nome)}</span></div>` : ""}</div></header>
<main class="wrap pull">
${discVisiveis().map(d => `<button class="dcard ${dcls(d)}" data-act="open" data-a="disc" data-b="${esc(d.slug)}"><span class="ic">${ico(dcls(d) === "bio" ? "shield" : "tool", 28)}</span><span><b>${esc(d.nome)}</b><small>${esc(modNome(d.modulo_id))}</small></span><span class="go">${ico("arrow", 22)}</span></button>`).join("")}
<div class="sec">Onde está o professor</div>${locCard()}
<div class="sec">Recados</div>
${S.recados.slice(0, 3).map(r => `<div class="card"><b>${esc(r.titulo)}</b> <span class="mut" style="font-size:12px">${fmt(r.criado_em)}</span><p style="white-space:pre-wrap;margin:6px 0 0">${esc(r.texto)}</p></div>`).join("") || '<div class="card mut">Nenhum recado do professor por enquanto.</div>'}
<div class="sec">Atalhos</div><div class="grid">
${desafio ? tile("open", "ativ", desafio.id, "Desafio de concurso", "spark", "c-sun") : tile("open", "prat", "", "Desafio de concurso (em breve)", "spark", "c-sun")}
${tile("open", "notas", "", "Minhas notas", "star", "c-ok")}
${tile("open", "chat", "", "Chat da turma", "chat", "c-sky")}
${tile("open", "rev", "", "Revisão de erros", "repeat", "c-mat")}</div>
<div class="card" style="margin-top:12px"><b>Seu progresso nas aulas</b><div class="prog" style="margin:10px 0 6px" role="img" aria-label="${pct}% das aulas concluídas"><i style="width:${pct}%"></i></div><span class="mut">${conc} de ${aulasPub.length} aulas concluídas</span></div>
<div class="sec">Para fazer</div>
${pend.length ? pend.map(a => `<button class="tile" style="width:100%;margin-bottom:8px;flex-direction:row;justify-content:space-between;align-items:center" data-act="open" data-a="ativ" data-b="${a.id}"><span>${esc(a.titulo)}<br><small class="mut" style="font-weight:400">${esc((discById(a.disciplina_id) || {}).nome || "")}${a.fecha_em ? " · até " + fmt(a.fecha_em) : ""}</small></span>${ico("arrow", 18)}</button>`).join("") : '<div class="card mut">Nenhuma atividade pendente agora.</div>'}
<div class="sec">Retorno dos professores</div>
${ret.length ? ret.map(t => `<button class="tile" style="width:100%;margin-bottom:8px;flex-direction:row;justify-content:space-between;align-items:center" data-act="open" data-a="res" data-b="${t.id}"><span>${esc(t.atividade)}<br><small class="mut" style="font-weight:400">${fmt(t.enviada_em)}</small></span>${statusTag(t.status)}</button>`).join("") : '<div class="card mut">Você ainda não enviou atividades.</div>'}
</main>`;
}
function locCard() {
  const L = S.loc, nome = profNome(S.perfil.professor_id) || "seu professor";
  if (!L || new Date(L.expira_em) <= Date.now()) return `<div class="card mut">Prof. ${esc(nome)} não está compartilhando localização agora.</div>`;
  const min = Math.max(0, Math.round((Date.now() - new Date(L.enviada_em)) / 60000)), lat = Number(L.lat), lng = Number(L.lng);
  const st = { a_caminho: "Está a caminho", cheguei: "Já chegou", atrasado: "Vai se atrasar", outro: "Atualização" }[L.status] || "Atualização";
  return `<div class="card"><span class="tag ${L.status === "atrasado" ? "warn" : "ok"}">${st}</span> <b>Prof. ${esc(nome)}</b><br><span class="mut" style="font-size:13px">Atualizado há ${min} min${L.precisao_m ? " · precisão de cerca de " + L.precisao_m + " m" : ""}</span>${L.mensagem ? `<p style="margin:8px 0">${esc(L.mensagem)}</p>` : ""}<a class="btn s o" href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}" target="_blank" rel="noopener noreferrer">Ver no mapa</a></div>`;
}
function locControl() {
  const L = S.loc && new Date(S.loc.expira_em) > Date.now() ? S.loc : null;
  return `<div class="card"><h3 style="font-size:16px;margin-bottom:6px">Localização para os alunos</h3><p class="mut" style="font-size:13px;margin:0 0 10px">Envia sua posição atual uma vez, quando você tocar. Some sozinha em 3 horas. Só os seus alunos veem.</p>${L ? `<p style="margin:0 0 10px"><span class="tag ok">Compartilhando</span> desde ${fmt(L.enviada_em)}</p>` : ""}<label for="loc-m">Recado junto (opcional)</label><input id="loc-m" maxlength="200" placeholder="Ex.: trânsito, chego em 15 min"><div class="row"><button class="btn s" data-act="loc" data-a="a_caminho">Estou a caminho</button><button class="btn s" data-act="loc" data-a="atrasado">Vou me atrasar</button><button class="btn s" data-act="loc" data-a="cheguei">Cheguei</button>${L ? '<button class="btn s o" data-act="locstop">Parar de compartilhar</button>' : ""}</div><div id="loc-e" class="err" role="alert"></div></div>`;
}
/* ---------- aluno: disciplina, e-book e aula ---------- */
function disc(slug) {
  const dv = discVisiveis(), d = dv.find(x => x.slug === slug) || dv[0]; if (!d) { app.innerHTML = bar("Disciplinas", "home") + '<main class="wrap"><div class="card">Nenhuma disciplina cadastrada.</div></main>'; return; }
  const c = dcls(d), aulas = S.aulas.filter(a => a.disciplina_id === d.id && (a.publicada || isProf())), mats = S.mats.filter(m => m.disciplina_id === d.id && m.publicado), ats = S.ativs.filter(a => a.disciplina_id === d.id && aberta(a));
  app.innerHTML = bar(d.nome, "home") + `<main class="wrap"><div class="banner ${c}"><span class="pill">2 h-aula semanais</span><h2>${esc(d.nome)}</h2><p>Aulas, materiais e atividades desta disciplina.</p></div>
<div class="seg">${dv.map(x => `<button class="${x.id === d.id ? "on" : ""}" data-act="open" data-a="disc" data-b="${esc(x.slug)}">${esc(x.nome.length > 24 ? x.nome.slice(0, 22) + "…" : x.nome)}</button>`).join("")}</div>
<div class="sec">Aulas</div>
${aulas.map(a => {
    const ver = a.referencia === "aula1" ? `data-act="open" data-a="aula" data-b="${a.id}"` : a.referencia === "ebook" ? 'data-act="open" data-a="ebook"' : "";
    const link = a.tipo === "link" && a.referencia ? `<a class="btn s o" href="${esc(a.referencia)}" target="_blank" rel="noopener noreferrer">Abrir link</a>` : "";
    return `<div class="card"><b>${esc(a.titulo)}</b> ${S.prog.has(a.id) ? '<span class="tag ok">Concluída</span>' : ""}<div class="row" style="margin-top:10px">${ver ? `<button class="btn s ${c === "mat" ? "mat" : ""}" ${ver}>Abrir</button>` : ""}${link}<button class="btn s o" data-act="concluir" data-a="${a.id}">${S.prog.has(a.id) ? "Desmarcar" : "Marcar como concluída"}</button></div></div>`;
  }).join("") || '<div class="card mut">Nenhuma aula publicada ainda.</div>'}
<div class="sec">Materiais</div>
${mats.map(matCard).join("") || '<div class="card mut">Nenhum material publicado ainda.</div>'}
<div class="sec">Atividades</div>
${ats.map(a => `<button class="tile" style="width:100%;margin-bottom:8px;flex-direction:row;justify-content:space-between;align-items:center" data-act="open" data-a="ativ" data-b="${a.id}"><span>${esc(a.titulo)}</span>${ico("arrow", 18)}</button>`).join("") || '<div class="card mut">Nenhuma atividade aberta.</div>'}</main>`;
}
function matCard(m) {
  const link = m.arquivo_path ? `<button class="btn s o" data-act="abrirmat" data-a="${m.id}" style="margin-top:6px">${ico("file", 16)} Abrir ${esc(m.tipo)}</button>` : `<a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:600;display:inline-block;margin-top:6px">Abrir link</a>`;
  return `<div class="card"><span class="tag n">${esc(m.tipo)}</span> <b>${esc(m.titulo)}</b><br>${link}</div>`;
}
let EB = null, ebSec = "all", ebQ = "", EBp = 8;
const SEC = [["all", "Tudo", 8, 342], ["eq", "Equipamentos", 9, 48], ["in", "Instrumentais", 50, 221], ["ma", "Materiais", 223, 341]];
const pimg = n => CFG.PAGE_IMG ? CFG.PAGE_IMG(n) : "p/p-" + String(n).padStart(3, "0") + ".jpg";
async function ebookView() {
  app.innerHTML = bar("E-book", "disc/materiais") + `<main class="wrap"><div class="card" id="rd"></div>
<div class="card"><label for="eq">Pesquisar termo no e-book</label><input id="eq" data-in="ebq" placeholder="Ex.: autoclave, limas, espátula" value="${esc(ebQ)}"><div class="row">${SEC.map(x => `<button class="btn s ${ebSec === x[0] ? "mat" : "o"}" data-act="ebsec" data-a="${x[0]}">${x[1]}</button>`).join("")}</div></div>${printCard("eb")}<div id="ebl"><div class="card">Carregando índice…</div></div></main>`;
  rd();
  if (!EB) { try { EB = await (await fetch("ebook-index.json")).json(); } catch (e) { $("#ebl").innerHTML = '<div class="card">Não foi possível carregar o índice de busca. A leitura página a página continua disponível.</div>'; return; } }
  ebList();
}
A.ebq = el => { ebQ = el.value; ebList(); };
function rd() {
  const el = $("#rd"); if (!el) return;
  el.innerHTML = `<p class="mut" style="margin:0 0 10px;font-size:13px">Manual Prático de Materiais, Equipamentos e Instrumentais em Odontologia. Spínola e Soares, 1ª ed., 2022.</p><img class="pg" src="${pimg(EBp)}" alt="Página ${EBp - 1} do manual"><div class="row" style="margin-top:12px;justify-content:space-between"><button class="btn s o" data-act="gp" data-a="${EBp - 1}">Anterior</button><span class="mut">Página <input id="pgn" type="number" min="1" max="342" value="${EBp - 1}" style="width:72px;display:inline;margin:0;padding:6px" data-ch="gpin" aria-label="Ir para a página"> de 342</span><button class="btn s mat" data-act="gp" data-a="${EBp + 1}">Próxima</button></div>`;
}
A.gpin = el => { EBp = Math.max(1, Math.min(343, (+el.value || 1) + 1)); rd(); };
function ebList() {
  const el = $("#ebl"); if (!el || !EB) return;
  const s = SEC.find(x => x[0] === ebSec), qq = ebQ.trim().toLowerCase();
  let L = EB.filter(p => p[0] >= s[2] && p[0] <= s[3] && p[1]);
  if (qq) L = L.filter(p => (p[1] + " " + p[2]).toLowerCase().includes(qq));
  el.innerHTML = (qq ? `<p class="mut">${L.length} página(s) encontrada(s)</p>` : "") + L.slice(0, 80).map(p => `<button class="tile" style="width:100%;margin-bottom:8px;flex-direction:row;align-items:center;justify-content:space-between" data-act="gp" data-a="${p[0]}"><span>${esc(p[1])}<br><small class="mut" style="font-weight:400">página ${p[0] - 1}</small></span><span style="color:var(--mat)">${ico("arrow", 18)}</span></button>`).join("") + (L.length > 80 ? '<p class="mut">Mostrando 80 resultados. Refine a busca.</p>' : "") + (L.length ? "" : '<div class="card">Nada encontrado.</div>');
}
function printCard(k) {
  if (CFG.PERMITIR_IMPRESSAO === false) return "";
  const eb = k === "eb";
  return `<div class="card"><b>${ico("print", 18)} Imprimir material</b><p class="mut" style="font-size:13px;margin:4px 0 10px">${eb ? "Escolha as páginas do manual (até 20 por vez)." : "Escolha os slides (até 30 por vez)."}</p><div class="row"><div><label for="pf-${k}">De</label><input id="pf-${k}" type="number" min="1" max="${eb ? 342 : 436}" value="${eb ? Math.max(1, EBp - 1) : AS}" style="width:90px"></div><div><label for="pt-${k}">Até</label><input id="pt-${k}" type="number" min="1" max="${eb ? 342 : 436}" value="${eb ? Math.max(1, EBp - 1) : AS}" style="width:90px"></div></div><button class="btn s" data-act="print${k}" style="margin-top:8px">Imprimir ou salvar em PDF</button><div id="pe-${k}" class="err" role="alert"></div></div>`;
}
function printHtml(html, esperar) {
  let pa = $("#printarea"); if (!pa) { pa = document.createElement("div"); pa.id = "printarea"; document.body.appendChild(pa); }
  pa.innerHTML = html;
  const fim = () => { pa.innerHTML = ""; removeEventListener("afterprint", fim); };
  addEventListener("afterprint", fim);
  Promise.all([...pa.querySelectorAll("img")].map(i => i.decode ? i.decode().catch(() => { }) : 0)).then(() => setTimeout(() => window.print(), esperar || 300));
}
function faixa(k, max, lim) {
  const a = Math.max(1, Math.min(max, +$("#pf-" + k).value || 1)), b = Math.max(a, Math.min(max, +$("#pt-" + k).value || a)), er = $("#pe-" + k);
  if (b - a + 1 > lim) { er.textContent = `Escolha no máximo ${lim} por vez.`; return null; }
  er.textContent = ""; return [a, b];
}
A.printeb = () => { const f = faixa("eb", 342, 20); if (!f) return; let h = ""; for (let n = f[0]; n <= f[1]; n++) h += `<figure class="pfig"><img src="${pimg(n + 1)}" alt="Página ${n}"><figcaption>ESCOVA · Manual Prático de Materiais, Equipamentos e Instrumentais em Odontologia, p. ${n}</figcaption></figure>`; printHtml(h); };
A.printsl = () => { const f = faixa("sl", 436, 30); if (!f) return; let h = ""; for (let n = f[0]; n <= f[1]; n++) h += `<div class="pslide" style="background:${gpos(n)} #fff"></div>`; printHtml(h, 900); };
let AI = null, AS = 1, aulaId = "";
const gpos = n => { const i = n - 1, k = i % 4; return `url(g/g-${String(Math.floor(i / 4) + 1).padStart(3, "0")}.jpg) ${(k % 2) * 100}% ${Math.floor(k / 2) * 100}%/200% 200%`; };
async function aulaView(id) {
  aulaId = id;
  app.innerHTML = bar("Aula 1", "disc/biosseguranca") + `<main class="wrap"><div class="card" style="padding:12px"><h3 style="font-size:16px;margin-bottom:10px">Visão Geral da Biossegurança Odontológica</h3><div id="sl"></div></div>
<div class="card"><label for="sj">Ir para um tema</label><select id="sj" data-ch="gsel"><option>Carregando…</option></select><label>Atividades de fixação (slides)</label><div class="row" id="sa"></div>
<p class="mut" style="font-size:13px;margin-bottom:0">As atividades de fixação desta aula aparecem como slides. Os professores podem cadastrar versões interativas, com gabarito, em Atividades.</p></div>
${printCard("sl")}<button class="btn full ${S.prog.has(id) ? "o" : ""}" data-act="concluir" data-a="${id}">${S.prog.has(id) ? "Aula concluída. Desmarcar" : "Marcar aula como concluída"}</button></main>`;
  sl();
  if (!AI) { try { AI = await (await fetch("aula1-index.json")).json(); } catch (e) { $("#sj").innerHTML = "<option>Índice indisponível</option>"; return; } }
  $("#sj").innerHTML = AI.secs.map(x => `<option value="${x[0]}">${x[0]} · ${esc(x[1])}</option>`).join("");
  $("#sa").innerHTML = Object.entries(AI.acts).map(([k, v]) => `<button class="btn s o" data-act="gs" data-a="${v[0]}">${esc(k.replace("Atividade ", "Ativ. "))}</button>`).join("");
}
A.gsel = el => gs(+el.value);
function sl() {
  const el = $("#sl"); if (!el) return;
  el.innerHTML = `<div id="si" class="pg" role="img" aria-label="Slide ${AS}" style="aspect-ratio:16/9;background:${gpos(AS)} #fff"></div><input type="range" min="1" max="436" value="${AS}" aria-label="Slide" data-in="slr" style="margin:12px 0 4px"><div class="row" style="justify-content:space-between"><button class="btn s o" data-act="gs" data-a="${AS - 1}">Anterior</button><span class="mut" id="sn">Slide ${AS} de 436</span><button class="btn s" data-act="gs" data-a="${AS + 1}">Próximo</button></div>`;
}
A.slr = el => { AS = +el.value; const im = $("#si"); if (im) { im.style.background = gpos(AS) + " #fff"; im.setAttribute("aria-label", "Slide " + AS); } $("#sn").textContent = "Slide " + AS + " de 436"; };
function gs(n) { AS = Math.max(1, Math.min(436, n || 1)); sl(); const s = $("#sl"); if (s) s.scrollIntoView({ behavior: "smooth", block: "start" }); }

/* ---------- aluno: atividades ---------- */
function prat() {
  const feitas = {}; S.tent.forEach(t => feitas[t.atividade_id] = (feitas[t.atividade_id] || 0) + 1);
  const L = S.ativs.filter(a => a.publicada);
  app.innerHTML = bar("Atividades", "home") + `<main class="wrap">${L.map(a => { const d = discById(a.disciplina_id) || {}; const ab = aberta(a); return `<div class="card"><span class="tag ${dcls(d)}">${esc(d.nome || "")}</span> <span class="tag n">${esc(TIPO_ATIV[a.tipo] || "Questionário")}</span><p style="margin:10px 0 4px"><b>${esc(a.titulo)}</b></p>${a.fecha_em ? `<div class="mut" style="font-size:13px">Prazo: ${fmt(a.fecha_em)}</div>` : ""}${feitas[a.id] ? `<div class="mut" style="font-size:13px">${feitas[a.id]} envio(s) seu(s)</div>` : ""}<div style="margin-top:10px">${ab ? `<button class="btn s" data-act="open" data-a="ativ" data-b="${a.id}">${feitas[a.id] ? "Fazer de novo" : "Começar"}</button>` : '<span class="tag er">Fora do período</span>'}</div></div>`; }).join("") || '<div class="card mut">Nenhuma atividade publicada ainda.</div>'}
<div class="sec">Meus envios</div>${S.tent.map(t => `<button class="tile" style="width:100%;margin-bottom:8px;flex-direction:row;justify-content:space-between;align-items:center" data-act="open" data-a="res" data-b="${t.id}"><span>${esc(t.atividade)}<br><small class="mut" style="font-weight:400">${fmt(t.enviada_em)}</small></span>${statusTag(t.status)}</button>`).join("") || '<div class="card mut">Nenhum envio ainda.</div>'}</main>`;
}
let D = { chave: "", resp: {}, auto: 0 }, DK = "";
function draftSave() { store.set(DK, D); }
function draftSet(qid, v) { D.resp[qid] = v; draftSave(); }
let QCUR = [];
async function ativView(id) {
  wait();
  const at = S.ativs.find(x => x.id === id); if (!at || !aberta(at)) { app.innerHTML = bar("Atividade", "prat") + '<main class="wrap"><div class="card">Esta atividade não está disponível agora.</div></main>'; return; }
  const todas = await q(sb.from("questoes").select("id,ordem,tipo,enunciado,alternativas").eq("atividade_id", id).order("ordem"));
  DK = "draft:" + S.user.id + ":" + id;
  D = store.get(DK, null) || { chave: crypto.randomUUID(), resp: {}, auto: 0, ids: null };
  FILES = [];
  if (at.tipo === "desafio") {
    const obj = todas.filter(x => x.tipo !== "discursiva");
    if (!D.ids || !D.ids.length) { D.ids = shuffle(obj).slice(0, 5).map(x => x.id); draftSave(); }
    QCUR = D.ids.map(i => obj.find(x => x.id === i)).filter(Boolean);
  } else QCUR = todas;
  const d = discById(at.disciplina_id) || {};
  app.innerHTML = bar(at.titulo, "prat") + `<main class="wrap"><div class="card"><span class="tag ${dcls(d)}">${esc(d.nome || "")}</span>${at.instrucoes ? `<p style="white-space:pre-wrap">${esc(at.instrucoes)}</p>` : ""}${at.tipo === "desafio" ? '<p><span class="tag warn">Desafio de concurso</span> Cinco questões sorteadas. Responda sem consultar.</p>' : ""}<p class="mut" style="font-size:13px;margin:0">Suas respostas ficam guardadas neste aparelho até o envio. O envio só vale quando aparecer a confirmação do servidor.</p></div>
${QCUR.map((x, i) => `<div class="card" role="group" aria-labelledby="qt-${x.id}"><p id="qt-${x.id}" style="margin:0 0 6px"><b>${i + 1}. ${esc(x.enunciado)}</b></p>${x.tipo === "multipla_escolha" ? `<div role="radiogroup" aria-labelledby="qt-${x.id}">${x.alternativas.map((o, k) => `<button class="opt ${D.resp[x.id] === k ? "sel" : ""}" role="radio" aria-checked="${D.resp[x.id] === k}" data-act="pick" data-a="${x.id}" data-b="${k}"><i>${"ABCDEFGH"[k] || k + 1}</i>${esc(o)}</button>`).join("")}</div>` : x.tipo === "verdadeiro_falso" ? `<div role="radiogroup" aria-labelledby="qt-${x.id}">${[["Verdadeiro", true], ["Falso", false]].map(([l, v]) => `<button class="opt ${D.resp[x.id] === v ? "sel" : ""}" role="radio" aria-checked="${D.resp[x.id] === v}" data-act="pick" data-a="${x.id}" data-b="${v}"><i>${v ? "V" : "F"}</i>${l}</button>`).join("")}</div>` : `<label class="sr" for="t-${x.id}">Resposta</label><textarea id="t-${x.id}" rows="5" maxlength="5000" data-txt="${x.id}" placeholder="Escreva sua resposta">${esc(D.resp[x.id] || "")}</textarea>`}</div>`).join("") || (at.tipo === "entrega" ? "" : '<div class="card">Esta atividade ainda não tem questões validadas pelos professores.</div>')}
${at.tipo === "entrega" || QCUR.length ? anexoCard(at.tipo === "entrega") : ""}
${QCUR.length || at.tipo === "entrega" ? `${QCUR.length ? `<div class="card"><b>Como você se sente com este conteúdo?</b><div class="seg" style="margin-top:10px" role="group" aria-label="Autoavaliação">${[[1, "Preciso rever"], [2, "Entendi em parte"], [3, "Domino"]].map(([n, l]) => `<button data-act="auto" data-a="${n}" class="${D.auto === n ? "on" : ""}">${l}</button>`).join("")}</div></div>` : ""}
<div id="er" class="err" role="alert"></div><button class="btn full" id="bsend" data-act="enviar" data-a="${id}">Enviar atividade</button>` : ""}</main>`;
}
let enviando = false;
async function enviar(el, id) {
  if (enviando) return;
  const at = S.ativs.find(x => x.id === id) || {}, er = $("#er"); er.textContent = "";
  if (at.tipo === "entrega" && !FILES.length) { er.textContent = "Anexe ao menos uma foto ou PDF."; return; }
  const faltam = QCUR.filter(x => D.resp[x.id] === undefined || D.resp[x.id] === "").length;
  if (faltam && el.dataset.sure !== "1") { el.dataset.sure = "1"; er.textContent = `${faltam} questão(ões) sem resposta. Toque em enviar de novo para enviar assim mesmo.`; el.textContent = "Enviar mesmo assim"; return; }
  enviando = true; el.disabled = true; el.textContent = "Enviando…";
  try {
    const anex = [];
    for (let i = 0; i < FILES.length; i++) {
      const f = FILES[i], caminho = `${S.user.id}/${D.chave}/${i + 1}-${safeName(f.nome)}`;
      const up = await sb.storage.from("entregas").upload(caminho, f.blob, { contentType: f.tipo, upsert: false });
      if (up.error && !/exist|duplicate/i.test(up.error.message)) throw up.error;
      anex.push({ caminho, nome: f.nome, tipo: f.tipo, tamanho: f.tamanho });
    }
    const r = await q(sb.rpc("enviar_tentativa", { p_atividade: id, p_chave: D.chave, p_autoavaliacao: D.auto || null, p_respostas: D.resp }));
    let aviso = "";
    if (anex.length) { try { await q(sb.rpc("anexar_arquivos", { p_tentativa: r.tentativa_id, p_arquivos: anex })); } catch (e2) { aviso = "A atividade foi recebida, mas os arquivos não foram registrados. Avise seu professor."; } }
    store.del(DK); enviando = false; FILES = [];
    S.tent.unshift({ id: r.tentativa_id, atividade_id: id, atividade: at.titulo || "", enviada_em: r.enviada_em, status: "recebida", aluno_id: S.user.id });
    live("Atividade recebida pelo servidor"); if (aviso) toast(aviso); go("res", r.tentativa_id);
  } catch (e) {
    enviando = false; el.disabled = false; el.textContent = "Tentar enviar de novo";
    er.textContent = msgErro(e) + " Suas respostas continuam guardadas neste aparelho. Nada foi confirmado como enviado.";
  }
}
async function resView(tid) { await detalhe(tid, false); }
async function detalhe(tid, prof) {
  wait();
  const t = (S.tent.find(x => x.id === tid)) || (await q(sb.from("tentativas_resumo").select("*").eq("id", tid).maybeSingle()));
  if (!t) { app.innerHTML = bar("Envio", prof ? "pp" : "prat") + '<main class="wrap"><div class="card">Envio não encontrado.</div></main>'; return; }
  const [r, qs, dv, ax] = await Promise.all([
    q(sb.rpc("resultado_tentativa", { p_tentativa: tid })),
    q(sb.from("questoes").select("id,ordem,tipo,enunciado,alternativas").eq("atividade_id", t.atividade_id).order("ordem")),
    q(sb.from("devolutivas").select("*").eq("tentativa_id", tid).order("criada_em", { ascending: false })),
    q(sb.from("anexos_tentativa").select("id,caminho,nome_arquivo,tamanho").eq("tentativa_id", tid).order("criado_em"))
  ]);
  const por = {}; qs.forEach(x => por[x.id] = x);
  const txt = (x, v) => v === null || v === undefined ? "(sem resposta)" : x.tipo === "multipla_escolha" ? (x.alternativas[v] ?? String(v)) : x.tipo === "verdadeiro_falso" ? (v ? "Verdadeiro" : "Falso") : String(v);
  app.innerHTML = bar(t.atividade, prof ? "pp" : "prat") + `<main class="wrap">
<div class="card">${prof ? `<b>${esc(t.aluno_nome || t.aluno_email)}</b> · ${esc(t.turma || "")}<br>` : ""}<span class="mut">Recebida pelo servidor em ${fmt(r.enviada_em)}</span> ${statusTag(t.status)}${r.objetivas ? `<p style="margin:10px 0 0"><b>${r.acertos} de ${r.objetivas}</b> questões objetivas corretas</p>` : ""}${r.autoavaliacao ? `<p class="mut" style="margin:6px 0 0">Autoavaliação: ${["", "Preciso rever", "Entendi em parte", "Domino"][r.autoavaliacao]}</p>` : ""}</div>
${r.itens.map(i => { const x = por[i.questao_id] || {}; return `<div class="card"><span class="mut" style="font-size:13px">${esc(x.enunciado || "")}</span><div class="opt ${i.correta === true ? "ok" : i.correta === false ? "bad" : ""}" style="margin-top:8px"><span>${esc(txt(x, i.resposta))}</span></div>${i.correta === null ? '<div class="mut" style="font-size:13px">Resposta aberta: aguarda a devolutiva do professor.</div>' : `<div class="fb ${i.correta ? "ok" : "er"}"><b>${i.correta ? "Correto." : "Revise."}</b> ${esc(i.feedback || "")}</div>`}</div>`; }).join("")}
${ax.length ? `<div class="sec">Arquivos enviados</div>${ax.map(x => `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="min-width:0;overflow-wrap:anywhere">${ico("file", 16)} ${esc(x.nome_arquivo)} <small class="mut">${fmtBytes(x.tamanho)}</small></span><button class="btn s o" data-act="abriranexo" data-a="${esc(x.caminho)}">Abrir</button></div>`).join("")}` : ""}
<div class="sec">Devolutivas</div>
${dv.map(d => `<div class="card hist"><span class="mut" style="font-size:13px">${fmt(d.criada_em)} · ${statusTag(d.status)}</span><p style="white-space:pre-wrap;margin:6px 0 0">${esc(d.texto || "(sem texto)")}</p></div>`).join("") || '<div class="card mut">Ainda sem devolutiva.</div>'}
${prof ? `<div class="card"><label for="dv-t">Nova devolutiva (o histórico é mantido)</label><textarea id="dv-t" rows="3" maxlength="4000"></textarea><label for="dv-s">Situação</label><select id="dv-s"><option value="em_correcao">Em correção</option><option value="corrigida">Corrigida</option></select><button class="btn" data-act="devolver" data-a="${tid}">Registrar devolutiva</button></div>` : ""}</main>`;
}

/* ---------- aluno: revisão espaçada ---------- */
let REV = { list: [], i: 0, done: null };
async function revView() {
  wait();
  const due = await q(sb.from("revisoes").select("questao_id,proxima_em").lte("proxima_em", new Date().toISOString()).order("proxima_em"));
  let qs = [];
  if (due.length) qs = await q(sb.from("questoes").select("id,tipo,enunciado,alternativas").in("id", due.map(d => d.questao_id)));
  REV = { list: qs.filter(x => x.tipo !== "discursiva"), i: 0, done: null }; revDraw();
}
function revDraw() {
  const x = REV.list[REV.i];
  let body;
  if (!x) body = '<div class="card">Nenhuma revisão pendente agora. Questões que você errar voltam aqui em 1 dia e, quando acertar, o intervalo aumenta.</div>';
  else {
    const opts = x.tipo === "multipla_escolha" ? x.alternativas.map((o, k) => [o, k, "ABCDEFGH"[k]]) : [["Verdadeiro", true, "V"], ["Falso", false, "F"]];
    body = `<div class="card"><span class="mut" style="font-size:13px">Questão ${REV.i + 1} de ${REV.list.length}</span><p><b>${esc(x.enunciado)}</b></p>${opts.map(([l, v, c]) => `<button class="opt" data-act="revresp" data-a="${x.id}" data-b="${v}" ${REV.done ? "disabled" : ""}><i>${c}</i>${esc(l)}</button>`).join("")}${REV.done ? `<div class="fb ${REV.done.ok ? "ok" : "er"}"><b>${REV.done.ok ? "Correto." : "Revise."}</b> ${esc(REV.done.fb || "")}<br><small>Próxima revisão: ${fmt(REV.done.prox)}</small></div><p><button class="btn" data-act="revnext">${REV.i + 1 < REV.list.length ? "Próxima" : "Concluir"}</button></p>` : ""}</div>`;
  }
  app.innerHTML = bar("Revisão", "home") + `<main class="wrap">${body}</main>`;
}

/* ---------- conta e privacidade ---------- */
function conta() {
  const p = S.perfil, stu = !isProf(), pend = stu && (!p.nome || !p.turma_id || !p.professor_id || !p.modulo_id);
  const travado = !!p.professor_id;
  app.innerHTML = bar("Conta", pend ? "" : isProf() ? "pp" : "home") + `<main class="wrap">${pend ? '<div class="pend">Complete nome, turma, módulo e professor para usar o aplicativo.</div>' : ""}
<div class="card"><label for="cn">Nome completo</label><input id="cn" autocomplete="name" maxlength="120" value="${esc(p.nome || "")}">
<label for="ct">Turma</label><select id="ct"><option value="">Escolha…</option>${S.turmas.map(t => `<option value="${t.id}" ${p.turma_id === t.id ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select>
${stu ? `<label for="cmo">Módulo</label><select id="cmo"><option value="">Escolha…</option>${S.modulos.filter(m => m.ativo || m.id === p.modulo_id).map(m => `<option value="${m.id}" ${p.modulo_id === m.id ? "selected" : ""}>${esc(m.nome)}</option>`).join("")}</select>
<label for="cpf">Meu professor</label><select id="cpf" ${travado ? "disabled" : ""}><option value="">Escolha…</option>${S.profs.map(x => `<option value="${x.id}" ${p.professor_id === x.id ? "selected" : ""}>${esc(x.nome)}</option>`).join("")}</select>
<p class="mut" style="font-size:12px;margin:4px 0 0">${travado ? "Para trocar de professor, procure a coordenação." : "Escolha com cuidado: depois de salvar, só a coordenação troca. Você vê só o conteúdo e as notas do seu professor."}</p>` : ""}
<label>E-mail</label><div class="mut" style="margin:4px 0 12px">${esc(p.email)}</div><label>Perfil</label><div class="mut" style="margin:4px 0 12px">${p.papel === "professor" ? (p.admin ? "Professor e coordenação" : "Professor") : "Aluno"}</div><div id="er" class="err" role="alert"></div><button class="btn full" data-act="salvarconta">Salvar</button></div>
${p.admin ? '<p><button class="btn o full" data-act="open" data-a="curso">Coordenação do curso</button></p>' : ""}
${isProf() ? "" : ""}<p><a href="#/priv">Aviso de privacidade</a></p><button class="btn o full" data-act="logout">Sair</button></main>`;
}
function priv() {
  app.innerHTML = bar("Privacidade", "conta") + `<main class="wrap"><div class="pend"><b>Minuta.</b> Este texto é um rascunho e precisa ser validado pela escola ou mantenedora e pelo encarregado de dados antes do uso com alunos.</div>
<div class="card"><h3>Dados que o aplicativo guarda</h3><p>E-mail, nome, turma, respostas das atividades, autoavaliação, progresso nas aulas, devolutivas dos professores e registros de alterações de conteúdo.</p><h3>Para quê</h3><p>Acompanhar o aprendizado, corrigir atividades e devolver retorno aos alunos.</p><h3>Quem vê</h3><p>O aluno vê só os próprios dados. Professores autorizados veem envios e dados de identificação dos alunos.</p><h3>Seus direitos</h3><p>Você pode pedir acesso, correção ou exclusão dos seus dados à coordenação da escola.</p><h3>Prazo de guarda</h3><p class="mut">Pendente de definição pela instituição.</p></div></main>`;
}

/* ---------- professor ---------- */
const PF = { n: "", t: "", d: "", s: "" };
function filtrar() { return S.tent.filter(x => (!PF.n || (x.aluno_nome || x.aluno_email || "").toLowerCase().includes(PF.n.toLowerCase())) && (!PF.t || x.turma === PF.t) && (!PF.d || x.disciplina_id === PF.d) && (!PF.s || x.status === PF.s)); }
async function painel() {
  await loadLoc();
  S.tent = await q(sb.from("tentativas_resumo").select("*").order("enviada_em", { ascending: false }).limit(1000));
  app.innerHTML = bar("Painel dos professores", "") + `<main class="wrap">${locControl()}<div class="card"><div class="row"><div style="flex:1;min-width:130px"><label for="f-n">Aluno</label><input id="f-n" data-in="filtro" data-a="n" value="${esc(PF.n)}"></div><div style="flex:1;min-width:130px"><label for="f-t">Turma</label><select id="f-t" data-ch="filtro" data-a="t"><option value="">Todas</option>${S.turmas.map(t => `<option ${PF.t === t.nome ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></div><div style="flex:1;min-width:130px"><label for="f-d">Disciplina</label><select id="f-d" data-ch="filtro" data-a="d"><option value="">Todas</option>${S.disc.map(d => `<option value="${d.id}" ${PF.d === d.id ? "selected" : ""}>${esc(d.nome)}</option>`).join("")}</select></div><div style="flex:1;min-width:130px"><label for="f-s">Situação</label><select id="f-s" data-ch="filtro" data-a="s"><option value="">Todas</option>${[["recebida", "Recebida"], ["em_correcao", "Em correção"], ["corrigida", "Corrigida"]].map(([v, l]) => `<option value="${v}" ${PF.s === v ? "selected" : ""}>${l}</option>`).join("")}</select></div></div><button class="btn s o" data-act="csv">Exportar CSV</button> <span class="mut" style="font-size:12px">O arquivo contém dados pessoais. Guarde com cuidado.</span></div><div id="pl"></div></main>`;
  painelList();
}
function painelList() {
  const L = filtrar(), el = $("#pl"); if (!el) return;
  el.innerHTML = `<p class="mut">${L.length} envio(s)</p>` + L.map(t => `<button class="tile" style="width:100%;margin-bottom:8px;flex-direction:row;justify-content:space-between;align-items:center" data-act="open" data-a="pt" data-b="${t.id}"><span><b>${esc(t.aluno_nome || t.aluno_email)}</b> · ${esc(t.turma || "")}<br><small class="mut" style="font-weight:400">${esc(t.disciplina)} — ${esc(t.atividade)} · ${fmt(t.enviada_em)}</small></span>${statusTag(t.status)}</button>`).join("");
}
async function ptView(id) { await detalhe(id, true); }
function exportCsv() {
  const safe = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const rows = filtrar().map(t => [t.aluno_nome, t.aluno_email, t.turma, t.disciplina, t.atividade, t.enviada_em, t.autoavaliacao ?? "", t.status].map(safe).join(";"));
  const txt = "\ufeff" + ["Aluno", "E-mail", "Turma", "Disciplina", "Atividade", "Enviada em", "Autoavaliacao", "Situacao"].map(safe).join(";") + "\n" + rows.join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" })); a.download = "envios-makiguti-tsb.csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
let QST = [], QG = {};
async function questView(id) {
  wait();
  const at = S.ativs.find(x => x.id === id); if (!at) { go("pc"); return; }
  QST = await q(sb.from("questoes").select("*").eq("atividade_id", id).order("ordem"));
  const gs_ = QST.length ? await q(sb.from("gabaritos").select("*").in("questao_id", QST.map(x => x.id))) : [];
  QG = {}; gs_.forEach(g => QG[g.questao_id] = g);
  app.innerHTML = bar(at.titulo, "pc") + `<main class="wrap">${QST.map((x, i) => {
    const g = QG[x.id];
    return `<div class="card"><span class="tag ${x.validada ? "ok" : "warn"}">${x.validada ? "Validada" : "Pendente de validação docente"}</span> ${x.origem === "ia" ? '<span class="tag n">Rascunho de IA</span>' : ""}${x.origem === "ia" && x.fonte ? `<br><small class="mut">Fonte: “${esc(x.fonte)}”</small>` : ""} <span class="tag n">${esc(x.tipo.replace("_", " "))}</span><p style="margin:10px 0"><b>${i + 1}. ${esc(x.enunciado)}</b></p>${(x.alternativas || []).map((o, k) => `<div class="mut">${"ABCDEFGH"[k] || k + 1}) ${esc(o)}${g && g.correta === k ? " ✔" : ""}</div>`).join("")}${x.tipo === "verdadeiro_falso" && g ? `<div class="mut">Gabarito: ${g.correta ? "Verdadeiro" : "Falso"}</div>` : ""}${g && g.feedback ? `<div class="mut" style="margin-top:6px">Feedback: ${esc(g.feedback)}</div>` : ""}
${x.tipo !== "discursiva" ? `<details><summary>${g ? "Alterar gabarito" : "Cadastrar gabarito"}</summary>${x.tipo === "multipla_escolha" ? `<label for="gq-${x.id}">Nº da alternativa correta</label><input id="gq-${x.id}" type="number" min="1" max="${x.alternativas.length}" value="${g ? g.correta + 1 : ""}">` : `<label for="gq-${x.id}">Resposta correta</label><select id="gq-${x.id}"><option value="">Escolha…</option><option value="true" ${g && g.correta === true ? "selected" : ""}>Verdadeiro</option><option value="false" ${g && g.correta === false ? "selected" : ""}>Falso</option></select>`}<label for="gf-${x.id}">Feedback educativo</label><textarea id="gf-${x.id}" rows="2">${esc(g ? g.feedback || "" : "")}</textarea><button class="btn s" data-act="gabq" data-a="${x.id}">Salvar gabarito</button></details>` : ""}
<div class="row" style="margin-top:10px"><button class="btn s ${x.validada ? "o" : ""}" data-act="valq" data-a="${x.id}" data-b="${x.validada ? "0" : "1"}">${x.validada ? "Retirar validação" : "Validar questão"}</button><button class="btn s o" data-act="delq" data-a="${x.id}">Excluir</button></div></div>`;
  }).join("") || '<div class="card mut">Sem questões.</div>'}
${iaCard(id)}<div class="card"><h3 style="font-size:16px">Nova questão</h3><p class="mut" style="font-size:13px">Cadastre só conteúdo revisado por você. O aplicativo não traz gabaritos nem questões prontas.</p><label for="nq-k">Tipo</label><select id="nq-k"><option value="multipla_escolha">Múltipla escolha</option><option value="verdadeiro_falso">Verdadeiro ou falso</option><option value="discursiva">Discursiva</option></select><label for="nq-e">Enunciado</label><textarea id="nq-e" rows="3"></textarea><label for="nq-a">Alternativas (uma por linha, só múltipla escolha)</label><textarea id="nq-a" rows="4"></textarea><label for="nq-c">Nº da alternativa correta (múltipla escolha)</label><input id="nq-c" type="number" min="1"><label for="nq-vf">Resposta correta (verdadeiro ou falso)</label><select id="nq-vf"><option value="">Escolha…</option><option value="true">Verdadeiro</option><option value="false">Falso</option></select><label for="nq-f">Feedback educativo</label><textarea id="nq-f" rows="2"></textarea><label style="display:flex;gap:8px;align-items:center"><input id="nq-v" type="checkbox" style="width:auto;margin:0"> Validada por mim (aparece aos alunos quando a atividade for publicada)</label><button class="btn" data-act="addq" data-a="${id}" style="margin-top:12px">Salvar questão</button></div></main>`;
}

/* ---------- utilitários de arquivo ---------- */
const safeName = n => String(n || "arquivo").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9._-]+/g, "_").slice(-60) || "arquivo";
const fmtBytes = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
const OKIMG = ["image/jpeg", "image/png", "image/webp"];
async function reduzirImagem(f, lado) {
  let bmp = null;
  try { bmp = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch (e) { bmp = null; }
  if (!bmp) { if (f.size > 15 * 1048576) throw new Error("A foto passa de 15 MB."); return { blob: f, nome: f.name, tipo: f.type, tamanho: f.size }; }
  const k = Math.min(1, lado / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error("Não foi possível preparar a foto.");
  return { blob, nome: (f.name || "foto").replace(/\.[^.]+$/, "") + ".jpg", tipo: "image/jpeg", tamanho: blob.size };
}
async function prepararArquivo(f, modo) {
  if (OKIMG.includes(f.type)) return reduzirImagem(f, modo === "prof" ? 2000 : 1600);
  if (f.type === "application/pdf") { if (f.size > 15 * 1048576) throw new Error("O PDF passa de 15 MB."); return { blob: f, nome: f.name, tipo: f.type, tamanho: f.size }; }
  if (modo === "prof" && /^(video\/(mp4|webm|quicktime)|audio\/(mpeg|mp4))$/.test(f.type)) { if (f.size > 100 * 1048576) throw new Error("O arquivo passa de 100 MB."); return { blob: f, nome: f.name, tipo: f.type, tamanho: f.size }; }
  throw new Error(modo === "prof" ? "Use foto, PDF, vídeo (MP4, WebM) ou áudio (MP3, M4A)." : "Use foto (JPG, PNG, WebP) ou PDF.");
}
async function abrirUrl(bucket, path, seg, el) {
  const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, seg);
  if (error || !data) throw error || new Error("Arquivo indisponível.");
  const w = window.open(data.signedUrl, "_blank", "noopener");
  if (!w && el) el.outerHTML = `<a class="btn s" href="${esc(data.signedUrl)}" target="_blank" rel="noopener noreferrer">Abrir agora</a>`;
}

/* ---------- aluno: anexos (foto/PDF) ---------- */
let FILES = [];
function fileList() {
  return FILES.map((f, i) => `<div class="card" style="margin:8px 0;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="min-width:0;overflow-wrap:anywhere">${ico("file", 16)} ${esc(f.nome)} <small class="mut">${fmtBytes(f.tamanho)}</small></span><button class="btn s o" data-act="rmfile" data-a="${i}" aria-label="Remover ${esc(f.nome)}">Remover</button></div>`).join("");
}
function anexoCard(obrig) {
  return `<div class="card"><b>${ico("camera", 18)} Foto ou PDF da atividade ${obrig ? "" : "(opcional)"}</b><p class="mut" style="font-size:13px;margin:4px 0 10px">Fotografe a folha com boa luz, ou escolha um arquivo. Até 5 arquivos. As fotos são reduzidas antes do envio.</p>
<div class="row"><button class="btn s" data-act="pickfile" data-a="fcam">${ico("camera", 16)} Tirar foto</button><button class="btn s o" data-act="pickfile" data-a="ffil">${ico("file", 16)} Escolher foto ou PDF</button></div>
<input id="fcam" type="file" accept="image/*" capture="environment" hidden data-ch="addfiles"><input id="ffil" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple hidden data-ch="addfiles">
<div id="fl" aria-live="polite">${fileList()}</div><div id="fe" class="err" role="alert"></div></div>`;
}

/* ---------- aluno: notas ---------- */
async function notas() {
  wait();
  const [av, nt] = await Promise.all([q(sb.from("avaliacoes").select("*")), q(sb.from("notas").select("*"))]);
  S.avals = av; S.notas = nt;
  const dv = discVisiveis(), meu = S.perfil.professor_id, porAv = {}; nt.forEach(n => porAv[n.avaliacao_id] = n);
  const bloco = (d, b) => {
    const L = av.filter(a => a.disciplina_id === d.id && a.bimestre === b && a.professor_id === meu).sort((x, y) => x.ordem - y.ordem);
    if (!L.length) return `<div class="card"><b>${b}º bimestre</b><p class="mut" style="margin:6px 0 0">O professor ainda não divulgou avaliações deste bimestre.</p></div>`;
    let soma = 0, max = 0, falta = L.length < 3;
    const linhas = L.map(a => { const n = porAv[a.id]; max += Number(a.valor_maximo); if (n) soma += Number(n.nota); else falta = true; return `<tr><td>${esc(a.metodo)}</td><td class="num">${n ? fmtN(n.nota) : "—"} <span class="mut">/ ${fmtN(a.valor_maximo)}</span></td></tr>${n && n.observacao ? `<tr><td colspan="2" class="mut" style="font-size:12px">${esc(n.observacao)}</td></tr>` : ""}`; }).join("");
    return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><b>${b}º bimestre</b>${falta ? '<span class="tag warn">Parcial</span>' : '<span class="tag ok">Completo</span>'}</div><table class="tb"><tbody>${linhas}</tbody><tfoot><tr><td><b>Total do bimestre</b></td><td class="num"><b>${fmtN(soma)}</b> <span class="mut">/ ${fmtN(max)}</span></td></tr></tfoot></table></div>`;
  };
  app.innerHTML = bar("Minhas notas", "home") + `<main class="wrap"><div class="pend">Cada bimestre tem até 3 métodos de avaliação. A nota do bimestre é a soma das notas dos métodos. O professor escolhe quando divulgar cada nota.</div>
${dv.map(d => `<div class="sec">${esc(d.nome)}</div>${bloco(d, 1)}${bloco(d, 2)}`).join("") || '<div class="card mut">Nenhuma disciplina no seu módulo.</div>'}
<p class="mut" style="font-size:12px">A média final dos dois bimestres será calculada conforme a regra definida pela escola. Ela ainda não aparece aqui.</p></main>`;
}

/* ---------- professor: avaliações e lançamento de notas ---------- */
const PN = { disc: "", bim: 1 };
/* Regra do curso: cada bimestre soma 10 pontos (prova 6 + duas atividades de 2). O professor pode ajustar. */
const PADRAO = [["Prova", 6], ["Atividade 1", 2], ["Atividade 2", 2]];
const num = v => { const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : NaN; };
async function pnView(a, b) {
  wait();
  const dv = S.disc.filter(d => d.ativo !== false);
  PN.disc = a || PN.disc || (dv[0] || {}).id; PN.bim = +b || PN.bim || 1;
  const [av, nt, alunos] = await Promise.all([
    q(sb.from("avaliacoes").select("*").eq("professor_id", S.user.id)),
    q(sb.from("notas").select("*")),
    q(sb.from("perfis").select("id,nome,email,turma_id,modulo_id,ativo").eq("papel", "aluno").order("nome"))
  ]);
  S.avals = av; S.notas = nt;
  const d = discById(PN.disc); if (!d) { app.innerHTML = bar("Notas", "pp") + '<main class="wrap"><div class="card">Nenhuma disciplina cadastrada.</div></main>'; return; }
  const al = alunos.filter(x => x.ativo !== false && (!d.modulo_id || x.modulo_id === d.modulo_id));
  const slot = [1, 2, 3].map(o => av.find(x => x.disciplina_id === PN.disc && x.bimestre === PN.bim && x.ordem === o) || null);
  const def = slot.filter(Boolean), nota = {}; nt.forEach(n => nota[n.avaliacao_id + "|" + n.aluno_id] = n);
  app.innerHTML = bar("Notas", "pp") + `<main class="wrap"><div class="card"><div class="row"><div style="flex:1;min-width:160px"><label for="pn-d">Disciplina</label><select id="pn-d" data-ch="pnsel">${dv.map(x => `<option value="${x.id}" ${x.id === PN.disc ? "selected" : ""}>${esc(x.nome)} · ${esc(modNome(x.modulo_id))}</option>`).join("")}</select></div><div style="min-width:120px"><label for="pn-b">Bimestre</label><select id="pn-b" data-ch="pnsel"><option value="1" ${PN.bim === 1 ? "selected" : ""}>1º bimestre</option><option value="2" ${PN.bim === 2 ? "selected" : ""}>2º bimestre</option></select></div></div></div>
<div class="sec">Métodos de avaliação (até 3)</div><div class="pend">Padrão do curso: prova vale 6 e cada uma das duas atividades vale 2, somando 10 no bimestre. O aluno só vê o método depois que você marcar "divulgar".</div>
${def.length ? `<p class="${def.reduce((t, x) => t + Number(x.valor_maximo), 0) === 10 ? "mut" : "err"}" style="margin:0 0 8px">Soma dos valores máximos: <b>${fmtN(def.reduce((t, x) => t + Number(x.valor_maximo), 0))}</b> de 10${def.reduce((t, x) => t + Number(x.valor_maximo), 0) === 10 ? "" : ". Confira: o bimestre deveria somar 10."}</p>` : ""}
${[1, 2, 3].map(o => { const s = slot[o - 1]; return `<div class="card"><b>Método ${o}</b><div class="row"><div style="flex:2;min-width:150px"><label for="am-n-${o}">Nome (ex.: prova, trabalho, seminário)</label><input id="am-n-${o}" maxlength="80" value="${esc(s ? s.metodo : PADRAO[o - 1][0])}"></div><div style="width:110px"><label for="am-v-${o}">Valor máximo</label><input id="am-v-${o}" inputmode="decimal" value="${s ? fmtN(s.valor_maximo) : PADRAO[o - 1][1]}"></div></div><label style="display:flex;gap:8px;align-items:center"><input id="am-d-${o}" type="checkbox" style="width:auto;margin:0" ${s && s.divulgada ? "checked" : ""}> Divulgar aos alunos</label><button class="btn s" data-act="salvaraval" data-a="${o}" style="margin-top:8px">${s ? "Atualizar método" : "Criar método"}</button></div>`; }).join("")}
<div class="sec">Lançar notas · ${al.length} aluno(s) no módulo</div>
${def.length ? `<div class="scroll"><table class="tb"><thead><tr><th>Aluno</th>${def.map(x => `<th>${esc(x.metodo)}<br><small class="mut">máx. ${fmtN(x.valor_maximo)}</small></th>`).join("")}<th>Soma</th></tr></thead><tbody>${al.map(x => { let soma = 0; const cels = def.map(v => { const n = nota[v.id + "|" + x.id]; if (n) soma += Number(n.nota); return `<td><label class="sr" for="nt-${v.id}-${x.id}">Nota de ${esc(x.nome || x.email)} em ${esc(v.metodo)}</label><input class="nt" id="nt-${v.id}-${x.id}" data-nt="1" data-av="${v.id}" data-al="${x.id}" data-max="${v.valor_maximo}" inputmode="decimal" value="${n ? fmtN(n.nota) : ""}"></td>`; }).join(""); return `<tr><td>${esc(x.nome || x.email)}<br><small class="mut">${esc(turmaNome(x.turma_id))}</small></td>${cels}<td class="num"><b>${fmtN(soma)}</b></td></tr>`; }).join("")}</tbody></table></div><div id="nt-e" class="err" role="alert"></div><button class="btn full" data-act="salvarnotas" style="margin-top:12px">Salvar notas</button>` : '<div class="card mut">Crie ao menos um método acima para lançar notas.</div>'}</main>`;
}

/* ---------- coordenação do curso ---------- */
const slugify = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "disciplina";
async function cursoView() {
  wait();
  const [lp, mod, dis, tur] = await Promise.all([q(sb.rpc("listar_professores")), q(sb.from("modulos").select("*").order("ordem")), q(sb.from("disciplinas").select("*").order("nome")), q(sb.from("turmas").select("*").order("nome"))]);
  S.modulos = mod; S.disc = dis; S.turmas = tur;
  const prof = lp.filter(x => x.cadastrado);
  app.innerHTML = bar("Coordenação do curso", "conta") + `<main class="wrap"><div class="pend">Área da coordenação. Alterações valem para todo o curso.</div>
<div class="sec">Módulos</div>${mod.map(m => `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span><b>${esc(m.nome)}</b> ${m.ativo ? "" : '<span class="tag n">Encerrado</span>'}</span><button class="btn s o" data-act="togmod" data-a="${m.id}">${m.ativo ? "Encerrar" : "Reabrir"}</button></div>`).join("")}
<div class="card"><label for="cm-n">Novo módulo (ex.: Módulo IV)</label><input id="cm-n" maxlength="80"><button class="btn s" data-act="addmod" style="margin-top:8px">Cadastrar módulo</button></div>
<div class="sec">Disciplinas</div>${dis.map(d => `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span><b>${esc(d.nome)}</b><br><small class="mut">${esc(modNome(d.modulo_id))} ${d.ativo === false ? "· inativa" : ""}</small></span><button class="btn s o" data-act="togdisc" data-a="${d.id}">${d.ativo === false ? "Reativar" : "Desativar"}</button></div>`).join("")}
<div class="card"><label for="cd-n">Nova disciplina</label><input id="cd-n" maxlength="120"><label for="cd-m">Módulo</label><select id="cd-m">${mod.filter(m => m.ativo).map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join("")}</select><button class="btn s" data-act="adddisc" style="margin-top:8px">Cadastrar disciplina</button></div>
<div class="sec">Turmas</div><div class="card">${tur.map(t => `<span class="tag n" style="margin:2px">${esc(t.nome)}</span>`).join(" ")}<label for="ct-n">Nova turma</label><input id="ct-n" maxlength="60"><button class="btn s" data-act="addturma" style="margin-top:8px">Cadastrar turma</button></div>
<div class="sec">Professores</div>${lp.map(p => `<div class="card"><b>${esc(p.nome || p.email)}</b> ${p.admin ? '<span class="tag bio">Coordenação</span>' : ""} ${!p.cadastrado ? '<span class="tag warn">Aguardando 1º acesso</span>' : p.ativo ? '<span class="tag ok">Ativo</span>' : '<span class="tag er">Afastado</span>'}<br><small class="mut">${esc(p.email)}${p.cadastrado ? " · " + p.alunos + " aluno(s)" : ""}</small>${p.cadastrado && p.id !== S.user.id ? `<div class="row" style="margin-top:8px">${p.ativo ? `<button class="btn s o" data-act="offprof" data-a="${p.id}">Afastar</button>` : `<button class="btn s" data-act="onprof" data-a="${p.id}">Reativar</button>`}</div>` : ""}</div>`).join("")}
<div class="card"><h3 style="font-size:16px">Autorizar novo professor</h3><p class="mut" style="font-size:13px;margin-top:0">A pessoa cria a conta com este e-mail e passa a ser professor automaticamente.</p><label for="cp-e">E-mail</label><input id="cp-e" type="email"><label for="cp-n">Nome</label><input id="cp-n" maxlength="120"><label style="display:flex;gap:8px;align-items:center"><input id="cp-a" type="checkbox" style="width:auto;margin:0"> Também é da coordenação</label><button class="btn s" data-act="addprof" style="margin-top:8px">Autorizar</button></div>
${prof.length > 1 ? `<div class="card"><h3 style="font-size:16px">Passar alunos de um professor para outro</h3><p class="mut" style="font-size:13px;margin-top:0">Use quando um professor sai. O histórico de notas e envios fica com o professor anterior.</p><label for="tr-d">De</label><select id="tr-d">${prof.map(p => `<option value="${p.id}">${esc(p.nome || p.email)} (${p.alunos})</option>`).join("")}</select><label for="tr-p">Para</label><select id="tr-p">${prof.filter(p => p.ativo).map(p => `<option value="${p.id}">${esc(p.nome || p.email)}</option>`).join("")}</select><button class="btn s" data-act="transf" style="margin-top:8px">Transferir alunos</button></div>` : ""}</main>`;
}

/* ---------- chat da turma ---------- */
let CH = { msgs: [], timer: null, chan: null, turma: "", prof: "", online: [] };
function leaveChat() { clearInterval(CH.timer); CH.timer = null; if (CH.chan && sb) { try { sb.removeChannel(CH.chan); } catch (e) { } } CH.chan = null; CH.online = []; }
const hhmm = d => new Date(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
function chatList() {
  const el = $("#chl"); if (!el) return;
  const fim = el.scrollTop + el.clientHeight >= el.scrollHeight - 40;
  el.innerHTML = CH.msgs.map(m => `<div class="msg ${m.autor_id === S.user.id ? "me" : ""}"><b>${esc(m.autor_nome)}</b> <span class="mut">${hhmm(m.criado_em)}</span>${isProf() ? ` <button class="btn s o" style="padding:2px 8px;font-size:11px" data-act="chatdel" data-a="${m.id}" aria-label="Apagar mensagem">Apagar</button>` : ""}<p>${esc(m.texto)}</p></div>`).join("") || '<p class="mut" style="text-align:center">Nenhuma mensagem ainda. Diga olá.</p>';
  if (fim) el.scrollTop = el.scrollHeight;
}
function chatOnline() { const el = $("#cho"); if (el) el.textContent = CH.online.length ? "Online agora: " + [...new Set(CH.online)].join(", ") : "Ninguém online agora."; }
async function chatRefresh() {
  if (!CH.prof || !CH.turma) return;
  try { const r = await q(sb.from("mensagens_chat").select("*").eq("professor_id", CH.prof).eq("turma_id", CH.turma).order("criado_em", { ascending: false }).limit(60)); CH.msgs = r.reverse(); chatList(); } catch (e) { }
}
async function chatView(a) {
  wait(); leaveChat();
  S.profs = await q(sb.from("professores_lista").select("*"));
  CH.prof = isProf() ? S.user.id : S.perfil.professor_id;
  CH.turma = isProf() ? (a || CH.turma || (S.turmas[0] || {}).id) : S.perfil.turma_id;
  const p = S.profs.find(x => x.id === CH.prof) || {}, on = !!p.chat_ativo;
  app.innerHTML = bar("Chat da turma", isProf() ? "pp" : "home") + `<main class="wrap">
<div class="card">${isProf() ? `<div class="row"><div style="flex:1;min-width:140px"><label for="ch-t">Turma</label><select id="ch-t" data-ch="chatturma">${S.turmas.map(t => `<option value="${t.id}" ${t.id === CH.turma ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}</select></div></div><p style="margin:10px 0 0"><span class="tag ${on ? "ok" : "n"}">${on ? "Chat ligado" : "Chat desligado"}</span> <button class="btn s ${on ? "o" : ""}" data-act="chatonoff" data-a="${on ? "0" : "1"}">${on ? "Desligar chat" : "Ligar chat"}</button></p>` : `<b>${esc(turmaNome(CH.turma))}</b> · Prof. ${esc(p.nome || "")}`}
<p class="mut" id="cho" style="font-size:13px;margin:8px 0 0" aria-live="polite"></p></div>
${on ? `<div class="card"><div id="chl" class="chl" role="log" aria-label="Mensagens da turma"></div>
${isProf() ? '<p class="mut" style="font-size:13px;margin:10px 0 0">Você acompanha a conversa e pode apagar mensagens impróprias. Só os alunos escrevem.</p>' : `<label class="sr" for="chm">Mensagem</label><div class="row" style="margin-top:10px;flex-wrap:nowrap"><input id="chm" maxlength="500" placeholder="Escreva uma mensagem" data-enter="chatsend" autocomplete="off"><button class="btn" data-act="chatsend">Enviar</button></div><div id="che" class="err" role="alert"></div>
<p class="mut" style="font-size:12px;margin:8px 0 0">Aparece só seu primeiro nome e a inicial do sobrenome. Seja respeitoso. O professor pode apagar mensagens. As mensagens são apagadas depois de 30 dias.</p>`}</div>` : `<div class="card mut">${isProf() ? "Ligue o chat para que os alunos desta turma conversem." : "O professor ainda não ligou o chat desta turma."}</div>`}</main>`;
  if (!on) return;
  await chatRefresh(); chatOnline();
  CH.timer = setInterval(chatRefresh, 8000);
  try {
    CH.chan = sb.channel(`sala:${CH.prof}:${CH.turma}`, { config: { private: true, presence: { key: S.user.id } } });
    CH.chan.on("postgres_changes", { event: "*", schema: "public", table: "mensagens_chat", filter: `professor_id=eq.${CH.prof}` }, () => chatRefresh())
      .on("presence", { event: "sync" }, () => { const st = CH.chan.presenceState(); CH.online = Object.values(st).map(v => v[0] && v[0].nome).filter(Boolean); chatOnline(); })
      .subscribe(async s => { if (s === "SUBSCRIBED") { try { await CH.chan.track({ nome: isProf() ? "Prof. " + first(S.perfil.nome) : first(S.perfil.nome) }); } catch (e) { } } });
  } catch (e) { }
}

/* ---------- professor: alunos ---------- */
async function alunosView() {
  wait();
  const L = await q(sb.from("perfis").select("id,nome,email,turma_id,modulo_id,ativo,motivo_suspensao,suspenso_em").eq("papel", "aluno").order("nome"));
  app.innerHTML = bar("Alunos", "pp") + `<main class="wrap"><div class="card"><label for="al-q">Buscar aluno</label><input id="al-q" data-in="alq" placeholder="Nome ou e-mail"></div><p class="mut" id="al-c">${L.length} aluno(s) na sua área</p>${L.map(a => `<div class="card alcard" data-t="${esc(((a.nome || "") + " " + a.email).toLowerCase())}"><div style="display:flex;justify-content:space-between;gap:8px"><span style="min-width:0;overflow-wrap:anywhere"><b>${esc(a.nome || "(sem nome)")}</b><br><span class="mut" style="font-size:13px">${esc(a.email)} · ${esc(turmaNome(a.turma_id) || "sem turma")}</span></span>${a.ativo ? '<span class="tag ok" style="align-self:flex-start">Ativo</span>' : '<span class="tag er" style="align-self:flex-start">Suspenso</span>'}</div>
<label for="mo-${a.id}">Módulo</label><select id="mo-${a.id}" data-ch="modalu" data-a="${a.id}">${S.modulos.filter(m => m.ativo || m.id === a.modulo_id).map(m => `<option value="${m.id}" ${a.modulo_id === m.id ? "selected" : ""}>${esc(m.nome)}</option>`).join("")}</select>
${a.ativo ? `<details style="margin-top:10px"><summary>Suspender acesso</summary><label for="mt-${a.id}">Motivo (opcional)</label><input id="mt-${a.id}" maxlength="200"><button class="btn s o" data-act="acesso" data-a="${a.id}" data-b="0" style="margin-top:8px">Suspender este aluno</button></details>` : `<p class="mut" style="font-size:13px;margin:10px 0 6px">${esc(a.motivo_suspensao || "Sem motivo informado.")}</p><button class="btn s" data-act="acesso" data-a="${a.id}" data-b="1">Reativar aluno</button>`}</div>`).join("")}</main>`;
}

/* ---------- professor: conteúdo, arquivos e recados ---------- */
const pubBtn = (tab, it, campo) => `<button class="btn s ${it[campo] ? "" : "o"}" data-act="togglepub" data-a="${tab}" data-b="${it.id}">${it[campo] ? "Publicado. Despublicar" : "Rascunho. Publicar"}</button>`;
const TIPO_ATIV = { quiz: "Questionário", estudo_de_caso: "Estudo de caso", autoavaliacao: "Autoavaliação", desafio: "Desafio de concurso", entrega: "Entrega de foto ou PDF" };
function contView() {
  const dopt = S.disc.filter(d => d.ativo !== false).map(d => `<option value="${d.id}">${esc(d.nome)} · ${esc(modNome(d.modulo_id))}</option>`).join("");
  const topt = '<option value="">Todas as minhas turmas</option>' + S.turmas.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join("");
  app.innerHTML = bar("Conteúdo", "pp") + `<main class="wrap"><div class="pend">Nada do que você cria é visível aos alunos até publicar. Questões só aparecem aos alunos depois de validadas.</div>
<div class="sec">Recados</div>${S.recados.map(r => `<div class="card"><b>${esc(r.titulo)}</b> <span class="mut" style="font-size:12px">${fmt(r.criado_em)} · ${esc(r.turma_id ? turmaNome(r.turma_id) : "todas as turmas")}</span><p style="white-space:pre-wrap;margin:6px 0">${esc(r.texto)}</p><button class="btn s o" data-act="delrecado" data-a="${r.id}">Apagar</button></div>`).join("") || '<div class="card mut">Nenhum recado enviado.</div>'}
<div class="card"><h3 style="font-size:16px">Novo recado</h3><label for="rc-t">Título</label><input id="rc-t" maxlength="120"><label for="rc-x">Mensagem</label><textarea id="rc-x" rows="3" maxlength="1500"></textarea><label for="rc-u">Para</label><select id="rc-u">${topt}</select><label for="rc-e">Some depois de</label><select id="rc-e"><option value="">Não some</option><option value="1">1 dia</option><option value="7">7 dias</option><option value="30">30 dias</option></select><button class="btn" data-act="addrecado" style="margin-top:8px">Enviar recado</button></div>
<div class="sec">Atividades</div>${S.ativs.map(a => `<div class="card"><b>${esc(a.titulo)}</b> <span class="tag n">${esc(TIPO_ATIV[a.tipo] || a.tipo)}</span><br><span class="mut" style="font-size:13px">${esc((discById(a.disciplina_id) || {}).nome || "")}</span><div class="row" style="margin-top:10px">${a.tipo !== "entrega" ? `<button class="btn s mat" data-act="open" data-a="pq" data-b="${a.id}">Questões</button>` : ""}${pubBtn("atividades", a, "publicada")}</div></div>`).join("") || '<div class="card mut">Nenhuma atividade.</div>'}
<div class="card"><h3 style="font-size:16px">Nova atividade</h3><label for="na-t">Título</label><input id="na-t" maxlength="160"><label for="na-d">Disciplina</label><select id="na-d">${dopt}</select><label for="na-k">Tipo</label><select id="na-k">${Object.entries(TIPO_ATIV).map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select><p class="mut" style="font-size:12px;margin:4px 0 0">Desafio de concurso: o aluno recebe 5 questões objetivas sorteadas do seu banco de questões validadas. Entrega: o aluno envia foto ou PDF.</p><label for="na-i">Instruções</label><textarea id="na-i" rows="3"></textarea><label for="na-ab">Abre em (opcional)</label><input id="na-ab" type="datetime-local"><label for="na-fe">Fecha em (opcional)</label><input id="na-fe" type="datetime-local"><button class="btn" data-act="addativ">Criar rascunho</button></div>
<div class="sec">Aulas</div>${S.aulas.map(a => `<div class="card"><b>${esc(a.titulo)}</b><br><span class="mut" style="font-size:13px">${esc((discById(a.disciplina_id) || {}).nome || "")}</span><div style="margin-top:10px">${pubBtn("aulas", a, "publicada")}</div></div>`).join("")}
<div class="card"><h3 style="font-size:16px">Nova aula</h3><label for="nu-t">Título</label><input id="nu-t" maxlength="160"><label for="nu-d">Disciplina</label><select id="nu-d">${dopt}</select><label for="nu-u">Link (opcional, https://)</label><input id="nu-u" inputmode="url"><button class="btn" data-act="addaula">Criar rascunho</button></div>
<div class="sec">Materiais</div>${S.mats.map(m => `<div class="card"><b>${esc(m.titulo)}</b> <span class="tag n">${esc(m.tipo)}</span><br><span class="mut" style="font-size:13px;word-break:break-all">${m.arquivo_path ? "Arquivo guardado no ESCOVA" : esc(m.url)}</span><div class="row" style="margin-top:10px">${pubBtn("materiais", m, "publicado")}<button class="btn s o" data-act="delmat" data-a="${m.id}">Excluir</button></div></div>`).join("") || '<div class="card mut">Nenhum material.</div>'}
<div class="card"><h3 style="font-size:16px">Novo material por link</h3><label for="nm-t">Título</label><input id="nm-t" maxlength="160"><label for="nm-u">Link (https://)</label><input id="nm-u" inputmode="url"><label for="nm-d">Disciplina</label><select id="nm-d">${dopt}</select><label for="nm-k">Tipo</label><select id="nm-k">${["link", "pdf", "slides", "video", "imagem", "documento", "ebook"].map(k => `<option>${k}</option>`).join("")}</select><button class="btn" data-act="addmat">Criar rascunho</button></div>
<div class="card"><h3 style="font-size:16px">Novo material por arquivo</h3><p class="mut" style="font-size:13px;margin-top:0">Foto, PDF, vídeo ou áudio, até 100 MB. Você pode tirar a foto agora.</p><label for="mf-t">Título</label><input id="mf-t" maxlength="160"><label for="mf-d">Disciplina</label><select id="mf-d">${dopt}</select>
<div class="row" style="margin-top:10px"><button class="btn s" data-act="pickfile" data-a="mf-cam">${ico("camera", 16)} Tirar foto</button><button class="btn s o" data-act="pickfile" data-a="mf-f">${ico("file", 16)} Escolher arquivo</button></div><input id="mf-cam" type="file" accept="image/*" capture="environment" hidden data-ch="pickmat"><input id="mf-f" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/mp4" hidden data-ch="pickmat">
<p id="mf-n" class="mut" style="margin:8px 0">Nenhum arquivo escolhido.</p><div id="mf-e" class="err" role="alert"></div><button class="btn" data-act="addmatfile">Enviar e criar rascunho</button></div></main>`;
}

/* ---------- professor: gerador de questões (rascunhos de IA) ---------- */
let IA = [];
function iaDraw() {
  const el = $("#ia-r"); if (!el) return;
  el.innerHTML = IA.length ? IA.map((x, i) => `<div class="card" style="margin:10px 0"><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="ia-c-${i}" ${x.fonte_confere ? "checked" : ""} style="width:auto;margin-top:4px"><span><b>${esc(x.enunciado)}</b></span></label>${x.alternativas.map((o, k) => `<div class="mut">${"ABCDE"[k]}) ${esc(o)}${k === x.correta ? " ✔" : ""}</div>`).join("")}<p style="margin:8px 0 4px"><span class="tag ${x.fonte_confere ? "ok" : "warn"}">${x.fonte_confere ? "Trecho conferido no texto" : "Trecho não localizado: revise"}</span></p><small class="mut">Fonte: “${esc(x.trecho_fonte)}”</small><p class="mut" style="font-size:13px;margin:6px 0 0">${esc(x.explicacao)}</p></div>`).join("") + `<button class="btn full" data-act="salvaria" data-a="${$("#ia-at").value}">Salvar selecionadas como rascunho</button>` : "";
}
const erroFn = async e => { try { const j = await e.context.json(); return j.detalhe || j.erro || msgErro(e); } catch (_) { return msgErro(e); } };
function iaCard(id) {
  return `<div class="card"><h3 style="font-size:16px">${ico("spark", 18)} Gerar rascunhos de questões de concurso</h3><p class="mut" style="font-size:13px;margin-top:0">Cole um trecho do seu material. A IA cria questões de múltipla escolha só com base nele e cita o trecho. Tudo entra como <b>pendente de validação</b>: confira o gabarito antes de validar.</p>
<input type="hidden" id="ia-at" value="${id}"><label for="ia-m">Tema (opcional)</label><input id="ia-m" maxlength="200"><label for="ia-t">Texto-base (de 400 a 24.000 caracteres)</label><textarea id="ia-t" rows="6"></textarea><label for="ia-n">Quantidade</label><select id="ia-n">${[3, 5, 8, 10].map(n => `<option ${n === 5 ? "selected" : ""}>${n}</option>`).join("")}</select><div id="ia-e" class="err" role="alert"></div><button class="btn" data-act="gerarq" style="margin-top:8px">Gerar rascunhos</button><div id="ia-r"></div></div>`;
}

/* ---------- ações adicionais ---------- */
Object.assign(A, {
  pickfile(el, a) { const i = $("#" + a); if (i) i.click(); },
  async addfiles(el) {
    const fe = $("#fe"), fs = [...el.files]; el.value = ""; if (fe) fe.textContent = "";
    for (const f of fs) {
      if (FILES.length >= 5) { if (fe) fe.textContent = "No máximo 5 arquivos."; break; }
      try { FILES.push(await prepararArquivo(f, "aluno")); } catch (e) { if (fe) fe.textContent = e.message; }
    }
    const fl = $("#fl"); if (fl) fl.innerHTML = fileList();
  },
  rmfile(el, a) { FILES.splice(+a, 1); $("#fl").innerHTML = fileList(); },
  async abriranexo(el, a) { try { await abrirUrl("entregas", a, 300, el); } catch (e) { toast(msgErro(e)); } },
  async abrirmat(el, a) { const m = S.mats.find(x => x.id === a); if (!m) return; try { await abrirUrl("midia", m.arquivo_path, 600, el); } catch (e) { toast(msgErro(e)); } },
  /* localização do professor */
  loc(el, a) {
    const er = $("#loc-e"); er.textContent = "";
    if (!navigator.geolocation) { er.textContent = "Este aparelho não oferece localização."; return; }
    el.disabled = true; toast("Obtendo localização…");
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        await q(sb.rpc("compartilhar_localizacao", { p_lat: pos.coords.latitude, p_lng: pos.coords.longitude, p_precisao: Math.round(pos.coords.accuracy || 0), p_status: a, p_mensagem: $("#loc-m").value.trim() || null, p_horas: 3 }));
        await loadLoc(); toast("Localização enviada aos seus alunos."); route();
      } catch (e) { el.disabled = false; er.textContent = msgErro(e); }
    }, err => { el.disabled = false; er.textContent = err.code === 1 ? "Permissão de localização negada. Libere no navegador e tente de novo." : "Não foi possível obter a localização. Tente de novo."; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  },
  async locstop(el) { el.disabled = true; try { await q(sb.rpc("parar_localizacao")); await loadLoc(); toast("Você parou de compartilhar."); route(); } catch (e) { el.disabled = false; toast(msgErro(e)); } },
  /* recados */
  async addrecado(el) {
    const titulo = $("#rc-t").value.trim(), texto = $("#rc-x").value.trim(); if (!titulo || !texto) { toast("Informe título e mensagem."); return; }
    const dias = +$("#rc-e").value; el.disabled = true;
    try { await q(sb.from("recados").insert({ titulo, texto, turma_id: $("#rc-u").value || null, expira_em: dias ? new Date(Date.now() + dias * 864e5).toISOString() : null })); await loadRecados(); toast("Recado enviado."); route(); }
    catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async delrecado(el, id) { if (el.dataset.sure !== "1") { el.dataset.sure = "1"; el.textContent = "Confirmar"; return; } try { await q(sb.from("recados").delete().eq("id", id)); await loadRecados(); route(); } catch (e) { toast(msgErro(e)); } },
  /* material por arquivo */
  async pickmat(el) {
    const n = $("#mf-n"), er = $("#mf-e"); er.textContent = ""; const f = el.files[0]; el.value = ""; if (!f) return;
    try { A._mat = await prepararArquivo(f, "prof"); n.textContent = A._mat.nome + " · " + fmtBytes(A._mat.tamanho); } catch (e) { A._mat = null; er.textContent = e.message; n.textContent = "Nenhum arquivo escolhido."; }
  },
  async addmatfile(el) {
    const titulo = $("#mf-t").value.trim(), f = A._mat, er = $("#mf-e"); er.textContent = "";
    if (!titulo) { er.textContent = "Informe o título."; return; } if (!f) { er.textContent = "Escolha um arquivo."; return; }
    el.disabled = true; el.textContent = "Enviando…";
    try {
      const caminho = `${S.user.id}/${crypto.randomUUID()}-${safeName(f.nome)}`;
      const up = await sb.storage.from("midia").upload(caminho, f.blob, { contentType: f.tipo, upsert: false }); if (up.error) throw up.error;
      const tipo = f.tipo.startsWith("image") ? "imagem" : f.tipo.startsWith("video") ? "video" : f.tipo === "application/pdf" ? "pdf" : "documento";
      const r = await q(sb.from("materiais").insert({ disciplina_id: $("#mf-d").value, titulo, tipo, arquivo_path: caminho, publicado: false, criado_por: S.user.id }).select().single());
      S.mats.push(r); A._mat = null; toast("Arquivo enviado. O material está como rascunho."); route();
    } catch (e) { el.disabled = false; el.textContent = "Enviar e criar rascunho"; er.textContent = msgErro(e); }
  },
  /* notas */
  pnsel() { go("pn", $("#pn-d").value + "/" + $("#pn-b").value); },
  async salvaraval(el, o) {
    const nome = $("#am-n-" + o).value.trim(), max = num($("#am-v-" + o).value);
    if (!nome) { toast("Informe o nome do método."); return; } if (!(max > 0 && max <= 100)) { toast("Valor máximo inválido."); return; }
    el.disabled = true;
    try { await q(sb.from("avaliacoes").upsert({ professor_id: S.user.id, disciplina_id: PN.disc, bimestre: PN.bim, ordem: +o, metodo: nome, valor_maximo: max, divulgada: $("#am-d-" + o).checked }, { onConflict: "professor_id,disciplina_id,bimestre,ordem" })); toast("Método salvo."); route(); }
    catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async salvarnotas(el) {
    const er = $("#nt-e"); er.textContent = ""; const up = [], del = [];
    for (const i of document.querySelectorAll("input[data-nt]")) {
      const old = S.notas.find(n => n.avaliacao_id === i.dataset.av && n.aluno_id === i.dataset.al), v = i.value.trim();
      if (v === "") { if (old) del.push(old); continue; }
      const n = num(v); if (!(n >= 0) || n > Number(i.dataset.max)) { er.textContent = `Nota inválida: "${v}". Use de 0 até ${fmtN(i.dataset.max)}.`; i.focus(); return; }
      if (!old || Number(old.nota) !== n) up.push({ avaliacao_id: i.dataset.av, aluno_id: i.dataset.al, nota: n });
    }
    if (!up.length && !del.length) { toast("Nada para salvar."); return; }
    el.disabled = true;
    try {
      if (up.length) await q(sb.from("notas").upsert(up, { onConflict: "avaliacao_id,aluno_id" }));
      for (const d of del) await q(sb.from("notas").delete().eq("avaliacao_id", d.avaliacao_id).eq("aluno_id", d.aluno_id));
      toast(`${up.length + del.length} nota(s) atualizada(s).`); route();
    } catch (e) { el.disabled = false; er.textContent = msgErro(e); }
  },
  /* alunos */
  alq(el) { const t = el.value.toLowerCase().trim(); let n = 0; document.querySelectorAll(".alcard").forEach(c => { const ok = !t || c.dataset.t.includes(t); c.hidden = !ok; if (ok) n++; }); $("#al-c").textContent = n + " aluno(s) na sua área"; },
  async acesso(el, id, v) {
    const ativo = v === "1"; el.disabled = true;
    try { await q(sb.rpc("definir_acesso_aluno", { p_aluno: id, p_ativo: ativo, p_motivo: ativo ? null : ($("#mt-" + id).value.trim() || null) })); toast(ativo ? "Aluno reativado." : "Acesso do aluno suspenso."); route(); }
    catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async modalu(el, id) { try { await q(sb.rpc("definir_modulo_aluno", { p_aluno: id, p_modulo: el.value })); toast("Módulo do aluno atualizado."); } catch (e) { toast(msgErro(e)); } },
  /* coordenação */
  async addmod(el) { const n = $("#cm-n").value.trim(); if (!n) { toast("Informe o nome."); return; } el.disabled = true; try { await q(sb.from("modulos").insert({ nome: n, ordem: S.modulos.length + 1 })); route(); } catch (e) { el.disabled = false; toast(msgErro(e)); } },
  async togmod(el, id) { const m = S.modulos.find(x => x.id === id); el.disabled = true; try { await q(sb.from("modulos").update({ ativo: !m.ativo }).eq("id", id)); route(); } catch (e) { el.disabled = false; toast(msgErro(e)); } },
  async adddisc(el) {
    const n = $("#cd-n").value.trim(), m = $("#cd-m").value; if (!n || !m) { toast("Informe nome e módulo."); return; }
    let slug = slugify(n); if (S.disc.some(d => d.slug === slug)) slug += "-" + Math.random().toString(36).slice(2, 6);
    el.disabled = true; try { await q(sb.from("disciplinas").insert({ slug, nome: n, modulo_id: m, ativo: true })); route(); } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async togdisc(el, id) { const d = S.disc.find(x => x.id === id); el.disabled = true; try { await q(sb.from("disciplinas").update({ ativo: d.ativo === false }).eq("id", id)); route(); } catch (e) { el.disabled = false; toast(msgErro(e)); } },
  async addturma(el) { const n = $("#ct-n").value.trim(); if (!n) { toast("Informe o nome."); return; } el.disabled = true; try { await q(sb.from("turmas").insert({ nome: n })); route(); } catch (e) { el.disabled = false; toast(msgErro(e)); } },
  async addprof(el) {
    const em = $("#cp-e").value.trim().toLowerCase(), n = $("#cp-n").value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) || !n) { toast("Informe e-mail válido e nome."); return; }
    el.disabled = true; try { await q(sb.rpc("autorizar_professor", { p_email: em, p_nome: n, p_admin: $("#cp-a").checked })); toast("Professor autorizado. Ele já pode criar a conta."); route(); } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  async offprof(el, id) { if (el.dataset.sure !== "1") { el.dataset.sure = "1"; el.textContent = "Confirmar afastamento"; return; } try { await q(sb.rpc("desativar_professor", { p_id: id })); route(); } catch (e) { toast(msgErro(e)); } },
  async onprof(el, id) { try { await q(sb.rpc("reativar_professor", { p_id: id })); route(); } catch (e) { toast(msgErro(e)); } },
  async transf(el) {
    const de = $("#tr-d").value, para = $("#tr-p").value; if (de === para) { toast("Escolha professores diferentes."); return; }
    if (el.dataset.sure !== "1") { el.dataset.sure = "1"; el.textContent = "Confirmar transferência"; return; }
    el.disabled = true; try { const n = await q(sb.rpc("transferir_alunos", { p_de: de, p_para: para })); toast(n + " aluno(s) transferido(s)."); route(); } catch (e) { el.disabled = false; toast(msgErro(e)); }
  },
  /* chat */
  chatturma(el) { go("chat", el.value); },
  async chatonoff(el, a) { el.disabled = true; try { await q(sb.rpc("definir_chat", { p_ativo: a === "1" })); route(); } catch (e) { el.disabled = false; toast(msgErro(e)); } },
  async chatsend(el) {
    const i = $("#chm"), t = i.value.trim(), er = $("#che"); if (!t) return; er.textContent = ""; i.disabled = true;
    try { await q(sb.rpc("enviar_mensagem", { p_texto: t })); i.value = ""; await chatRefresh(); } catch (e) { er.textContent = msgErro(e); }
    i.disabled = false; i.focus();
  },
  async chatdel(el, id) { try { await q(sb.from("mensagens_chat").delete().eq("id", id)); await chatRefresh(); } catch (e) { toast(msgErro(e)); } },
  /* IA */
  async gerarq(el) {
    const texto = $("#ia-t").value.trim(), er = $("#ia-e"); er.textContent = "";
    if (texto.length < 400) { er.textContent = "Cole um texto-base com pelo menos 400 caracteres."; return; }
    el.disabled = true; el.textContent = "Gerando…";
    try {
      const { data, error } = await sb.functions.invoke("gerar-questoes", { body: { texto, qtd: +$("#ia-n").value, tema: $("#ia-m").value.trim() } });
      if (error) throw new Error(await erroFn(error));
      if (data && data.erro) throw new Error(data.detalhe || data.erro);
      IA = (data && data.questoes) || []; if (!IA.length) er.textContent = "A IA não conseguiu montar questões com este texto. Tente um trecho maior.";
      iaDraw();
    } catch (e) { er.textContent = e.message || msgErro(e); }
    el.disabled = false; el.textContent = "Gerar rascunhos";
  },
  async salvaria(el, ativ) {
    const sel = IA.filter((x, i) => $("#ia-c-" + i) && $("#ia-c-" + i).checked); if (!sel.length) { toast("Marque ao menos uma questão."); return; }
    el.disabled = true;
    try {
      let ordem = QST.length;
      for (const x of sel) {
        const r = await q(sb.from("questoes").insert({ atividade_id: ativ, ordem: ++ordem, tipo: "multipla_escolha", enunciado: x.enunciado, alternativas: x.alternativas, validada: false, origem: "ia", fonte: x.trecho_fonte }).select().single());
        await q(sb.from("gabaritos").insert({ questao_id: r.id, correta: x.correta, feedback: x.explicacao }));
      }
      IA = []; toast(sel.length + " rascunho(s) salvos. Confira e valide cada um."); route();
    } catch (e) { el.disabled = false; toast(msgErro(e)); }
  }
});

/* ---------- início ---------- */
async function boot() {
  if (!CONFIGURED) return setup();
  if (!window.supabase) { app.innerHTML = '<main class="wrap login"><div class="card">Não foi possível carregar o aplicativo. Recarregue a página.</div></main>'; return; }
  sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  sb.auth.onAuthStateChange(ev => { if (ev === "PASSWORD_RECOVERY") { RECOV = true; setTimeout(recoveryView, 0); } if (ev === "SIGNED_OUT" && S.user) setTimeout(() => { S = fresh(); loginView("in"); }, 0); });
  try {
    const { data } = await sb.auth.getSession();
    if (RECOV) return recoveryView();
    if (data.session) { S.user = data.session.user; await loadAll(); }
  } catch (e) { S = fresh(); }
  route();
}
if ("serviceWorker" in navigator && location.protocol === "https:") addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { }));
boot();
