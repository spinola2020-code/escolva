/* ESCOVA · VERSÃO DE SIMULAÇÃO
   Substitui o Supabase por um banco em memória com dados FICTÍCIOS, só para testar telas e fluxos.
   Nada sai do navegador. Não use com dados reais. A versão definitiva usa o Supabase de verdade (web/). */
(function () {
  "use strict";
  const MIN = 60e3, H = 36e5, D = 864e5;
  const iso = ms => new Date(Date.now() + ms).toISOString();
  let seq = 0;
  const uid = () => "sim-" + (++seq).toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  const clone = x => JSON.parse(JSON.stringify(x));
  const SENHA = "simulacao";

  /* ---------- dados fictícios ---------- */
  function seed() {
    const T = {};
    T.turmas = [{ id: "t-mat", nome: "Matutino" }, { id: "t-ves", nome: "Vespertino" }, { id: "t-not", nome: "Noturno" }];
    T.modulos = [{ id: "m2", nome: "Módulo II", ordem: 2, ativo: true }, { id: "m3", nome: "Módulo III", ordem: 3, ativo: true }];
    T.disciplinas = [
      { id: "d-bio", slug: "biosseguranca", nome: "Biossegurança Odontológica", modulo_id: "m2", ativo: true },
      { id: "d-mat", slug: "materiais", nome: "Materiais e Equipamentos Odontológicos", modulo_id: "m2", ativo: true },
      { id: "d-m3", slug: "modulo-iii-exemplo", nome: "Disciplina do Módulo III (exemplo)", modulo_id: "m3", ativo: true }
    ];
    const P = (id, email, nome, extra) => Object.assign({ id, email, nome, papel: "aluno", turma_id: null, professor_id: null, modulo_id: "m2", ativo: true, admin: false, chat_ativo: false, suspenso_em: null, motivo_suspensao: null, criado_em: iso(-60 * D) }, extra);
    T.perfis = [
      P("p1", "rogerio@simulacao.invalid", "Rogério Spínola", { papel: "professor", admin: true, chat_ativo: true, modulo_id: null }),
      P("p2", "waldnei@simulacao.invalid", "Waldnei Soares", { papel: "professor", chat_ativo: true, modulo_id: null }),
      P("s1", "aluna01@simulacao.invalid", "Aluna Teste 01", { turma_id: "t-mat", professor_id: "p1" }),
      P("s2", "aluno02@simulacao.invalid", "Aluno Teste 02", { turma_id: "t-mat", professor_id: "p1" }),
      P("s3", "aluna03@simulacao.invalid", "Aluna Teste 03", { turma_id: "t-ves", professor_id: "p1" }),
      P("s4", "aluno04@simulacao.invalid", "Aluno Teste 04", { turma_id: "t-not", professor_id: "p1", ativo: false, suspenso_em: iso(-2 * D), motivo_suspensao: "Exemplo de suspensão feita pelo professor" }),
      P("s5", "aluna05@simulacao.invalid", "Aluna Teste 05", { turma_id: "t-not", professor_id: "p2" }),
      P("s6", "aluno06@simulacao.invalid", "Aluno Teste 06", { turma_id: "t-mat", professor_id: "p2" }),
      P("s7", "aluna07@simulacao.invalid", "Aluna Teste 07", { turma_id: "t-ves", professor_id: "p2" }),
      P("s8", "aluno08@simulacao.invalid", "Aluno Teste 08", { turma_id: "t-not", professor_id: "p2" })
    ];
    T.autorizados = [{ email: "nova.professora@simulacao.invalid", nome: "Professora Nova (aguardando 1º acesso)", admin: false }];

    /* conteúdo por professor (cada um tem a sua área) */
    T.aulas = []; T.materiais = []; T.atividades = []; T.questoes = []; T.gabaritos = [];
    const aula = (id, p, d, ordem, titulo, ref, tipo, pub) => T.aulas.push({ id, professor_id: p, disciplina_id: d, ordem, titulo, tipo: tipo || "texto", referencia: ref || null, publicada: pub });
    const mat = (id, p, d, titulo, tipo, url, path, pub) => T.materiais.push({ id, professor_id: p, disciplina_id: d, titulo, tipo, url: url || null, arquivo_path: path || null, publicado: pub, criado_por: p, criado_em: iso(-5 * D) });
    aula("a1-p1", "p1", "d-bio", 1, "Aula 1 · Visão Geral da Biossegurança Odontológica", "aula1", "texto", true);
    aula("a2-p1", "p1", "d-bio", 2, "Aula 2 (exemplo, em rascunho)", null, "texto", false);
    aula("a3-p1", "p1", "d-mat", 1, "Manual Prático de Materiais, Equipamentos e Instrumentais (e-book)", "ebook", "texto", true);
    aula("a4-p1", "p1", "d-mat", 2, "Aula de exemplo com link externo", "https://example.com", "link", true);
    aula("a1-p2", "p2", "d-bio", 1, "Aula 1 · Visão Geral da Biossegurança Odontológica", "aula1", "texto", true);
    aula("a2-p2", "p2", "d-bio", 2, "Aula 2 do Prof. Waldnei (exemplo)", "https://example.com", "link", true);
    aula("a3-p2", "p2", "d-mat", 1, "Manual Prático de Materiais, Equipamentos e Instrumentais (e-book)", "ebook", "texto", true);
    mat("mt1-p1", "p1", "d-bio", "Link de exemplo (Prof. Rogério)", "link", "https://example.com", null, true);
    mat("mt2-p1", "p1", "d-bio", "Foto de exemplo enviada pelo professor", "imagem", null, "seed/foto-exemplo.svg", true);
    mat("mt3-p1", "p1", "d-mat", "PDF de exemplo", "pdf", null, "seed/pdf-exemplo.svg", true);
    mat("mt4-p1", "p1", "d-mat", "Vídeo de exemplo (rascunho)", "video", null, "seed/video-exemplo.svg", false);
    mat("mt1-p2", "p2", "d-bio", "Link de exemplo (Prof. Waldnei)", "link", "https://example.com", null, true);
    mat("mt2-p2", "p2", "d-mat", "Foto de exemplo do Prof. Waldnei", "imagem", null, "seed/foto-exemplo.svg", true);

    const at = (id, p, d, titulo, tipo, instr, abre, fecha, pub) => T.atividades.push({ id, professor_id: p, disciplina_id: d, titulo, tipo, instrucoes: instr, publicada: pub, abre_em: abre, fecha_em: fecha, criado_em: iso(-6 * D) });
    const q = (id, ativ, ordem, tipo, enun, alts, correta, fb, extra) => { T.questoes.push(Object.assign({ id, atividade_id: ativ, ordem, tipo, enunciado: enun, alternativas: alts, validada: true, origem: "manual", fonte: null }, extra)); if (correta !== null && correta !== undefined) T.gabaritos.push({ questao_id: id, correta, feedback: fb || "Questão de exemplo, sem conteúdo odontológico." }); };
    const EX = "Questão de exemplo da simulação. ";
    const ALT = ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D", "Alternativa E"];
    for (const [p, suf] of [["p1", "1"], ["p2", "2"]]) {
      at("q-bio-" + suf, p, "d-bio", "Questionário de exemplo (Biossegurança)", "quiz", "Atividade de exemplo. As questões não trazem conteúdo odontológico real.", null, iso(7 * D), true);
      q("qa-" + suf, "q-bio-" + suf, 1, "multipla_escolha", EX + "Marque a alternativa B.", ALT, 1, "A resposta correta era a B.");
      q("qb-" + suf, "q-bio-" + suf, 2, "verdadeiro_falso", EX + "Esta questão pertence a uma simulação. Verdadeiro ou falso?", null, true, "Verdadeiro: é uma simulação.");
      q("qc-" + suf, "q-bio-" + suf, 3, "multipla_escolha", EX + "Marque a alternativa D.", ALT, 3, "A resposta correta era a D.");
      q("qd-" + suf, "q-bio-" + suf, 4, "discursiva", EX + "Escreva uma frase qualquer. O professor corrige depois.", null, null);
      at("q-mat-" + suf, p, "d-mat", "Questionário de exemplo (Materiais)", "quiz", "Atividade de exemplo.", null, iso(10 * D), true);
      q("qe-" + suf, "q-mat-" + suf, 1, "multipla_escolha", EX + "Marque a alternativa A.", ALT, 0, "A resposta correta era a A.");
      q("qf-" + suf, "q-mat-" + suf, 2, "verdadeiro_falso", EX + "Esta questão tem gabarito falso.", null, false, "Falso, por definição do exemplo.");
      at("des-" + suf, p, "d-bio", "Desafio de concurso (exemplo)", "desafio", "Cinco questões sorteadas do banco. Responda sem consultar.", null, null, true);
      for (let i = 1; i <= 8; i++) q("qg" + i + "-" + suf, "des-" + suf, i, "multipla_escolha", EX + `Banco do desafio nº ${i}. Marque a alternativa ${"ABCDE"[i % 5]}.`, ALT, i % 5, `A resposta correta era a ${"ABCDE"[i % 5]}.`);
      at("ent-" + suf, p, "d-bio", "Entrega: foto ou PDF da atividade impressa", "entrega", "Imprima a atividade, responda à mão e envie uma foto ou PDF.", null, iso(5 * D), true);
      at("cas-" + suf, p, "d-mat", "Estudo de caso de exemplo", "estudo_de_caso", "Responda com suas palavras.", null, iso(14 * D), true);
      q("qh-" + suf, "cas-" + suf, 1, "discursiva", EX + "Descreva em poucas linhas o que você faria.", null, null);
      at("rasc-" + suf, p, "d-mat", "Atividade em rascunho (exemplo)", "quiz", "Ainda não publicada.", null, null, false);
      q("qi-" + suf, "rasc-" + suf, 1, "multipla_escolha", EX + "Rascunho de IA aguardando validação.", ALT, 2, "Exemplo.", { validada: false, origem: "ia", fonte: "Trecho de exemplo do texto-base." });
    }

    /* envios, devolutivas, anexos */
    T.tentativas = []; T.respostas = []; T.devolutivas = []; T.anexos_tentativa = []; T.revisoes = []; T.progresso_aulas = []; T.fila_chaves = {};
    const tent = (id, aluno, ativ, ago, resp, auto) => { T.tentativas.push({ id, aluno_id: aluno, atividade_id: ativ, enviada_em: iso(-ago), autoavaliacao: auto || null, chave: id }); for (const [qid, r] of Object.entries(resp)) { const g = T.gabaritos.find(x => x.questao_id === qid); T.respostas.push({ tentativa_id: id, questao_id: qid, resposta: r, correta: g ? g.correta === r : null }); } };
    tent("tt1", "s1", "q-bio-1", 3 * D, { "qa-1": 1, "qb-1": true, "qc-1": 0, "qd-1": "Resposta de exemplo da Aluna 01." }, 2);
    tent("tt2", "s2", "q-bio-1", 2 * D, { "qa-1": 1, "qb-1": false, "qc-1": 3, "qd-1": "Outra resposta de exemplo." }, 3);
    tent("tt3", "s1", "ent-1", 1 * D, {});
    tent("tt4", "s3", "q-mat-1", 5 * H, { "qe-1": 0, "qf-1": false });
    tent("tt5", "s5", "q-bio-2", 2 * D, { "qa-2": 1, "qb-2": true, "qc-2": 3, "qd-2": "Resposta de exemplo do Aluno 05." }, 1);
    tent("tt6", "s6", "ent-2", 4 * H, {});
    tent("tt7", "s7", "q-mat-2", 3 * D, { "qe-2": 2, "qf-2": true });
    T.devolutivas.push({ id: "dv1", tentativa_id: "tt1", professor_id: "p1", texto: "Boa participação. Revise a questão 3 (feedback de exemplo).", status: "corrigida", criada_em: iso(-2 * D) });
    T.devolutivas.push({ id: "dv2", tentativa_id: "tt3", professor_id: "p1", texto: "Recebi a foto. Estou conferindo (exemplo).", status: "em_correcao", criada_em: iso(-5 * H) });
    T.devolutivas.push({ id: "dv3", tentativa_id: "tt5", professor_id: "p2", texto: "Parabéns pelo esforço (exemplo).", status: "corrigida", criada_em: iso(-1 * D) });
    T.anexos_tentativa.push({ id: "ax1", tentativa_id: "tt3", aluno_id: "s1", caminho: "seed/entrega-aluna01-1.svg", nome_arquivo: "foto-atividade-1.jpg", tipo: "image/jpeg", tamanho: 412000, criado_em: iso(-1 * D) });
    T.anexos_tentativa.push({ id: "ax2", tentativa_id: "tt3", aluno_id: "s1", caminho: "seed/entrega-aluna01-2.svg", nome_arquivo: "foto-atividade-2.jpg", tipo: "image/jpeg", tamanho: 388000, criado_em: iso(-1 * D) });
    T.anexos_tentativa.push({ id: "ax3", tentativa_id: "tt6", aluno_id: "s6", caminho: "seed/entrega-aluno06.svg", nome_arquivo: "atividade.pdf", tipo: "application/pdf", tamanho: 640000, criado_em: iso(-4 * H) });
    T.revisoes.push({ aluno_id: "s1", questao_id: "qc-1", proxima_em: iso(-1 * H), caixa: 1 }, { aluno_id: "s1", questao_id: "qb-1", proxima_em: iso(-2 * H), caixa: 1 });
    T.progresso_aulas.push({ aluno_id: "s1", aula_id: "a1-p1" }, { aluno_id: "s5", aula_id: "a3-p2" });

    /* notas: 2 bimestres, até 3 métodos por bimestre */
    T.avaliacoes = []; T.notas = [];
    const av = (id, p, d, b, o, nome, max, div) => T.avaliacoes.push({ id, professor_id: p, disciplina_id: d, bimestre: b, ordem: o, metodo: nome, valor_maximo: max, divulgada: div });
    av("av1", "p1", "d-bio", 1, 1, "Prova", 6, true); av("av2", "p1", "d-bio", 1, 2, "Atividade 1", 2, true); av("av3", "p1", "d-bio", 1, 3, "Atividade 2", 2, true);
    av("av4", "p1", "d-bio", 2, 1, "Prova", 6, true); av("av5", "p1", "d-bio", 2, 2, "Atividade 1", 2, true); av("av6", "p1", "d-bio", 2, 3, "Atividade 2", 2, false);
    av("av7", "p1", "d-mat", 1, 1, "Prova", 6, true); av("av8", "p1", "d-mat", 1, 2, "Atividade 1", 2, true); av("av8b", "p1", "d-mat", 1, 3, "Atividade 2", 2, true);
    av("av9", "p2", "d-bio", 1, 1, "Prova", 6, true); av("av10", "p2", "d-bio", 1, 2, "Atividade 1", 2, true); av("av11", "p2", "d-bio", 1, 3, "Atividade 2", 2, true);
    av("av12", "p2", "d-mat", 1, 1, "Prova", 6, true); av("av12b", "p2", "d-mat", 1, 2, "Atividade 1", 2, true); av("av12c", "p2", "d-mat", 1, 3, "Atividade 2", 2, true);
    const nt = (a, al, n, obs) => T.notas.push({ avaliacao_id: a, aluno_id: al, nota: n, observacao: obs || null, lancada_em: iso(-3 * D) });
    [["s1", [5, 2, 1.5]], ["s2", [4, 1.5, 2]], ["s3", [4.5, 2, 2]], ["s4", [3, 1, 1]]].forEach(([al, v]) => { nt("av1", al, v[0]); nt("av2", al, v[1]); nt("av3", al, v[2], al === "s1" ? "Ótima participação (exemplo)." : null); });
    nt("av4", "s1", 4.5); nt("av4", "s2", 3.5); nt("av5", "s1", 2);
    nt("av7", "s1", 5); nt("av8", "s1", 2); nt("av8b", "s1", 1.5); nt("av7", "s2", 4.5); nt("av8", "s2", 1.5); nt("av8b", "s2", 2);
    [["s5", [4.5, 2, 1.5]], ["s6", [5, 2, 2]], ["s7", [3.5, 1.5, 2]], ["s8", [4, 2, 1]]].forEach(([al, v]) => { nt("av9", al, v[0]); nt("av10", al, v[1]); nt("av11", al, v[2]); nt("av12", al, v[0]); nt("av12b", al, v[1]); nt("av12c", al, v[2]); });

    /* chat, recados, localização */
    const msg = (p, t, a, ago, txt) => { const u = T.perfis.find(x => x.id === a); return { id: uid(), professor_id: p, turma_id: t, autor_id: a, autor_nome: nomeCurto(u), texto: txt, criado_em: iso(-ago) }; };
    T.mensagens_chat = [
      msg("p1", "t-mat", "s1", 50 * MIN, "Bom dia, turma! Alguém tem o link do e-book? (mensagem de exemplo)"),
      msg("p1", "t-mat", "s2", 46 * MIN, "Está em Disciplinas > Materiais. (mensagem de exemplo)"),
      msg("p1", "t-mat", "s2", 40 * MIN, "Lembrem do desafio de concurso desta semana. (mensagem de exemplo)"),
      msg("p1", "t-mat", "s1", 12 * MIN, "Obrigada! Já abri. (mensagem de exemplo)"),
      msg("p2", "t-not", "s5", 30 * MIN, "Boa noite! Quem vai à aula prática? (mensagem de exemplo)"),
      msg("p2", "t-not", "s8", 22 * MIN, "Eu vou. (mensagem de exemplo)"),
      msg("p2", "t-not", "s5", 15 * MIN, "Chego em 10 minutos. (mensagem de exemplo)")
    ];
    T.recados = [
      { id: "r1", professor_id: "p1", turma_id: null, titulo: "Atividade de exemplo na semana", texto: "Olá, turmas. A atividade de exemplo fecha em 7 dias. (recado de exemplo)", criado_em: iso(-6 * H), expira_em: null },
      { id: "r2", professor_id: "p1", turma_id: "t-mat", titulo: "Aula prática do Matutino", texto: "Tragam o material combinado. (recado de exemplo)", criado_em: iso(-1 * D), expira_em: null },
      { id: "r3", professor_id: "p2", turma_id: null, titulo: "Bem-vindos à área do Prof. Waldnei", texto: "Aqui ficam as aulas e atividades da minha turma. (recado de exemplo)", criado_em: iso(-2 * D), expira_em: null },
      { id: "r4", professor_id: "p2", turma_id: "t-not", titulo: "Noturno: horário da prova", texto: "A prova será na primeira aula. (recado de exemplo)", criado_em: iso(-3 * H), expira_em: null }
    ];
    T.localizacoes_prof = [
      { professor_id: "p1", lat: -23.5505, lng: -46.6333, precisao_m: 25, status: "a_caminho", mensagem: "Trânsito intenso, chego em uns 15 minutos. (exemplo)", enviada_em: iso(-12 * MIN), expira_em: iso(3 * H) },
      { professor_id: "p2", lat: -23.5489, lng: -46.6388, precisao_m: 18, status: "cheguei", mensagem: "Já estou na sala. (exemplo)", enviada_em: iso(-5 * MIN), expira_em: iso(3 * H) }
    ];
    return T;
  }
  const nomeCurto = u => { const p = String(u.nome || "").trim().split(/\s+/); return p.length > 1 ? p[0] + " " + p[1][0] + "." : p[0]; };

  let DB = seed(), CUR = null;
  const PKEY = "escova-sim-persona";
  const mem = {};
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return mem[k] || null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { mem[k] = v; } }, del: k => { try { sessionStorage.removeItem(k); } catch (e) { delete mem[k]; } } };
  const perfil = id => DB.perfis.find(x => x.id === id);
  const session = () => CUR ? { user: { id: CUR, email: perfil(CUR).email }, access_token: "sim" } : null;
  const err = (m, code) => ({ message: m, code: code || "P0001" });
  const ehProf = () => CUR && perfil(CUR).papel === "professor";

  /* ---------- regras de visibilidade (equivalem às regras RLS do banco real) ---------- */
  function atividadeVisivel(a) { const c = perfil(CUR); return c.papel === "professor" ? a.professor_id === CUR : a.professor_id === c.professor_id && a.publicada; }
  function tentVisivel(t) { const c = perfil(CUR); if (t.aluno_id === CUR) return true; if (c.papel !== "professor") return false; const al = perfil(t.aluno_id); return al && al.professor_id === CUR; }
  function vis(tab, r) {
    const c = CUR ? perfil(CUR) : null; if (!c) return false;
    const prof = c.papel === "professor";
    switch (tab) {
      case "turmas": case "modulos": case "disciplinas": return true;
      case "perfis": return r.id === CUR || (prof && r.professor_id === CUR);
      case "aulas": return prof ? r.professor_id === CUR : r.professor_id === c.professor_id && r.publicada;
      case "materiais": return prof ? r.professor_id === CUR : r.professor_id === c.professor_id && r.publicado;
      case "atividades": return atividadeVisivel(r);
      case "questoes": { const a = DB.atividades.find(x => x.id === r.atividade_id); return a && atividadeVisivel(a) && (prof || r.validada); }
      case "gabaritos": { if (!prof) return false; const q = DB.questoes.find(x => x.id === r.questao_id); const a = q && DB.atividades.find(x => x.id === q.atividade_id); return a && a.professor_id === CUR; }
      case "progresso_aulas": case "revisoes": return r.aluno_id === CUR;
      case "avaliacoes": return prof ? r.professor_id === CUR : r.professor_id === c.professor_id && r.divulgada;
      case "notas": { const a = DB.avaliacoes.find(x => x.id === r.avaliacao_id); if (!a) return false; return prof ? a.professor_id === CUR : r.aluno_id === CUR && a.divulgada; }
      case "devolutivas": case "anexos_tentativa": { const t = DB.tentativas.find(x => x.id === r.tentativa_id); return t && tentVisivel(t); }
      case "recados": if (prof) return r.professor_id === CUR; return r.professor_id === c.professor_id && (!r.turma_id || r.turma_id === c.turma_id) && (!r.expira_em || new Date(r.expira_em) > Date.now());
      case "localizacoes_prof": return prof ? r.professor_id === CUR : r.professor_id === c.professor_id && new Date(r.expira_em) > Date.now();
      case "mensagens_chat": return prof ? r.professor_id === CUR : r.professor_id === c.professor_id && r.turma_id === c.turma_id;
      default: return true;
    }
  }
  function view(name) {
    if (name === "professores_lista") return DB.perfis.filter(p => p.papel === "professor" && p.ativo).map(p => ({ id: p.id, nome: p.nome, chat_ativo: p.chat_ativo }));
    if (name === "tentativas_resumo") return DB.tentativas.filter(tentVisivel).map(t => {
      const al = perfil(t.aluno_id), a = DB.atividades.find(x => x.id === t.atividade_id), d = DB.disciplinas.find(x => x.id === a.disciplina_id), tu = DB.turmas.find(x => x.id === al.turma_id);
      const dv = DB.devolutivas.filter(x => x.tentativa_id === t.id).sort((x, y) => y.criada_em.localeCompare(x.criada_em))[0];
      return { id: t.id, aluno_id: t.aluno_id, aluno_nome: al.nome, aluno_email: al.email, turma: tu && tu.nome, atividade_id: t.atividade_id, atividade: a.titulo, disciplina: d.nome, disciplina_id: d.id, enviada_em: t.enviada_em, autoavaliacao: t.autoavaliacao, status: dv ? dv.status : "recebida" };
    });
    return null;
  }
  const rows = tab => view(tab) || DB[tab];

  /* ---------- construtor de consultas ---------- */
  const HAS_PROF = { aulas: 1, materiais: 1, atividades: 1, avaliacoes: 1, recados: 1 };
  class Qb {
    constructor(t) { this.t = t; this.fl = []; this.op = "select"; this.ord = null; this.lim = null; this.mode = "many"; this.ret = false; this.body = null; this.conf = null; }
    select() { if (this.op !== "select") this.ret = true; return this; }
    insert(b) { this.op = "insert"; this.body = b; return this; }
    upsert(b, o) { this.op = "upsert"; this.body = b; this.conf = o && o.onConflict; return this; }
    update(b) { this.op = "update"; this.body = b; return this; }
    delete() { this.op = "delete"; return this; }
    eq(k, v) { this.fl.push(r => r[k] === v); return this; }
    in(k, v) { this.fl.push(r => v.includes(r[k])); return this; }
    lte(k, v) { this.fl.push(r => r[k] <= v); return this; }
    order(k, o) { this.ord = [k, !(o && o.ascending === false)]; return this; }
    limit(n) { this.lim = n; return this; }
    single() { this.mode = "single"; return this; }
    maybeSingle() { this.mode = "maybe"; return this; }
    then(res, rej) { return Promise.resolve().then(() => this.run()).then(res, rej); }
    run() {
      try {
        const t = this.t, V = view(t);
        if (V && this.op !== "select") return { data: null, error: err("permission denied") };
        let out;
        if (this.op === "select") out = rows(t).filter(r => (V ? true : vis(t, r)) && this.fl.every(f => f(r)));
        else if (this.op === "insert" || this.op === "upsert") out = this.ins();
        else {
          const hit = DB[t].filter(r => vis(t, r) && this.fl.every(f => f(r)));
          if (this.op === "update") { hit.forEach(r => { if (t === "notas") this.checkNota(Object.assign({}, r, this.body)); Object.assign(r, this.body); }); out = hit; }
          else { if (t === "mensagens_chat" || t === "materiais" || t === "recados" || t === "questoes" || t === "notas" || t === "recados") { DB[t] = DB[t].filter(r => !hit.includes(r)); } else DB[t] = DB[t].filter(r => !hit.includes(r)); out = hit; }
        }
        if (this.ord) { const [k, asc] = this.ord; out = out.slice().sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (asc ? 1 : -1)); }
        if (this.lim) out = out.slice(0, this.lim);
        out = clone(out);
        const ret = this.op === "select" || this.ret;
        if (this.mode === "single") return out.length ? { data: out[0], error: null } : { data: null, error: err("sem linhas") };
        if (this.mode === "maybe") return { data: out[0] || null, error: null };
        return { data: ret ? out : null, error: null };
      } catch (e) { return { data: null, error: e.message ? e : err(String(e)) }; }
    }
    checkNota(n) { const a = DB.avaliacoes.find(x => x.id === n.avaliacao_id); if (!a) throw err("avaliacao_invalida"); if (a.professor_id !== CUR) throw err("permission denied", "42501"); if (Number(n.nota) > Number(a.valor_maximo)) throw err("nota_acima_do_maximo"); if (!(Number(n.nota) >= 0)) throw err("nota_invalida"); }
    ins() {
      const t = this.t, arr = Array.isArray(this.body) ? this.body : [this.body], res = [], c = perfil(CUR);
      for (const b of arr) {
        let row = Object.assign({}, b);
        if (t === "notas") { this.checkNota(row); const al = perfil(row.aluno_id); if (!al || al.professor_id !== CUR) throw err("permission denied", "42501"); row.lancada_em = iso(0); }
        if (t === "avaliacoes") { if (c.papel !== "professor") throw err("permission denied", "42501"); if (row.bimestre !== 1 && row.bimestre !== 2) throw err("bimestre_invalido"); if (row.ordem < 1 || row.ordem > 3) throw err("metodo_invalido"); }
        if (this.op === "upsert") {
          const keys = String(this.conf || (t === "gabaritos" ? "questao_id" : "id")).split(",");
          const ex = DB[t].find(r => keys.every(k => r[k] === row[k]));
          if (ex) { Object.assign(ex, row); res.push(ex); continue; }
        }
        if (t === "gabaritos" && !(c.papel === "professor")) throw err("permission denied", "42501");
        if (["aulas", "materiais", "atividades", "avaliacoes", "recados", "questoes", "turmas", "modulos", "disciplinas"].includes(t) && c.papel !== "professor") throw err("permission denied", "42501");
        if (["turmas", "modulos", "disciplinas"].includes(t) && !c.admin) throw err("permission denied", "42501");
        if (HAS_PROF[t]) row.professor_id = CUR;
        if (!("id" in row) && !["notas", "gabaritos", "localizacoes_prof", "progresso_aulas"].includes(t)) row.id = uid();
        if (t === "progresso_aulas") { row.aluno_id = CUR; }
        if (t === "recados") row.criado_em = iso(0);
        if (t === "materiais") row.criado_em = iso(0);
        if (t === "atividades") { row.criado_em = iso(0); row.publicada = !!row.publicada; }
        if (t === "modulos") row.ativo = true;
        DB[t].push(row); res.push(row);
      }
      return res;
    }
  }

  /* ---------- funções do servidor (RPC) ---------- */
  const rpcs = {
    enviar_tentativa(a) {
      const c = perfil(CUR); if (c.papel !== "aluno") throw err("apenas_alunos");
      if (!c.nome || !c.turma_id || !c.professor_id) throw err("perfil_incompleto");
      const ex = DB.tentativas.find(t => t.chave === a.p_chave && t.aluno_id === CUR); if (ex) return { tentativa_id: ex.id, enviada_em: ex.enviada_em };
      const at = DB.atividades.find(x => x.id === a.p_atividade); if (!at || !at.publicada || at.professor_id !== c.professor_id) throw err("atividade_indisponivel");
      if (at.fecha_em && new Date(at.fecha_em) < Date.now()) throw err("fora_do_prazo");
      const t = { id: uid(), aluno_id: CUR, atividade_id: at.id, enviada_em: iso(0), autoavaliacao: a.p_autoavaliacao || null, chave: a.p_chave };
      DB.tentativas.push(t);
      for (const [qid, r] of Object.entries(a.p_respostas || {})) {
        const qq = DB.questoes.find(x => x.id === qid && x.atividade_id === at.id && x.validada); if (!qq) continue;
        if (typeof r === "string" && r.length > 5000) throw err("resposta_muito_longa");
        const g = DB.gabaritos.find(x => x.questao_id === qid); const correta = qq.tipo === "discursiva" || !g ? null : g.correta === r;
        DB.respostas.push({ tentativa_id: t.id, questao_id: qid, resposta: r, correta });
        if (correta === false && !DB.revisoes.some(x => x.aluno_id === CUR && x.questao_id === qid)) DB.revisoes.push({ aluno_id: CUR, questao_id: qid, proxima_em: iso(-1 * MIN), caixa: 1 });
      }
      return { tentativa_id: t.id, enviada_em: t.enviada_em };
    },
    resultado_tentativa(a) {
      const t = DB.tentativas.find(x => x.id === a.p_tentativa); if (!t || !tentVisivel(t)) throw err("tentativa_nao_encontrada");
      const rs = DB.respostas.filter(x => x.tentativa_id === t.id).map(r => { const q = DB.questoes.find(x => x.id === r.questao_id), g = DB.gabaritos.find(x => x.questao_id === r.questao_id); return { questao_id: q.id, ordem: q.ordem, tipo: q.tipo, resposta: r.resposta, correta: r.correta, feedback: g ? g.feedback : null }; }).sort((x, y) => x.ordem - y.ordem);
      return { tentativa_id: t.id, enviada_em: t.enviada_em, autoavaliacao: t.autoavaliacao, itens: rs, acertos: rs.filter(x => x.correta === true).length, objetivas: rs.filter(x => x.correta !== null).length };
    },
    responder_revisao(a) {
      const rv = DB.revisoes.find(x => x.aluno_id === CUR && x.questao_id === a.p_questao); if (!rv) throw err("ainda_nao_e_hora");
      const g = DB.gabaritos.find(x => x.questao_id === a.p_questao), ok = g && g.correta === a.p_resposta;
      rv.caixa = ok ? Math.min(5, rv.caixa + 1) : 1; rv.proxima_em = iso((ok ? rv.caixa * 2 : 1) * D);
      return { correta: !!ok, feedback: g ? g.feedback : null, proxima_em: rv.proxima_em };
    },
    definir_acesso_aluno(a) { const al = perfil(a.p_aluno); if (!ehProf() || !al || al.professor_id !== CUR) throw err("permission denied", "42501"); al.ativo = !!a.p_ativo; al.suspenso_em = a.p_ativo ? null : iso(0); al.motivo_suspensao = a.p_ativo ? null : (a.p_motivo || null); return null; },
    definir_modulo_aluno(a) { const al = perfil(a.p_aluno); if (!ehProf() || !al || al.professor_id !== CUR) throw err("permission denied", "42501"); al.modulo_id = a.p_modulo; return null; },
    definir_chat(a) { if (!ehProf()) throw err("apenas_professores", "42501"); perfil(CUR).chat_ativo = !!a.p_ativo; return null; },
    enviar_mensagem(a) {
      const c = perfil(CUR), t = String(a.p_texto || "").trim(); if (c.papel !== "aluno") throw err("apenas_alunos", "42501"); if (!t || t.length > 500) throw err("mensagem_invalida");
      const prof = perfil(c.professor_id); if (!prof || !prof.chat_ativo) throw err("chat_desligado");
      const recentes = DB.mensagens_chat.filter(m => m.autor_id === CUR && Date.now() - new Date(m.criado_em) < 10000).length; if (recentes >= 5) throw err("muito_rapido");
      const m = { id: uid(), professor_id: prof.id, turma_id: c.turma_id, autor_id: CUR, autor_nome: nomeCurto(c), texto: t, criado_em: iso(0) };
      DB.mensagens_chat.push(m); return { id: m.id };
    },
    anexar_arquivos(a) {
      const t = DB.tentativas.find(x => x.id === a.p_tentativa && x.aluno_id === CUR); if (!t) throw err("tentativa_nao_encontrada");
      if (a.p_arquivos.length > 5 || DB.anexos_tentativa.filter(x => x.tentativa_id === t.id).length + a.p_arquivos.length > 5) throw err("limite_de_arquivos");
      a.p_arquivos.forEach(f => { if (!f.caminho.startsWith(CUR + "/")) throw err("caminho_invalido", "42501"); DB.anexos_tentativa.push({ id: uid(), tentativa_id: t.id, aluno_id: CUR, caminho: f.caminho, nome_arquivo: f.nome, tipo: f.tipo, tamanho: f.tamanho, criado_em: iso(0) }); });
      return a.p_arquivos.length;
    },
    compartilhar_localizacao(a) {
      if (!ehProf()) throw err("apenas_professores", "42501");
      const h = Math.max(1, Math.min(6, a.p_horas || 3)); DB.localizacoes_prof = DB.localizacoes_prof.filter(x => x.professor_id !== CUR);
      DB.localizacoes_prof.push({ professor_id: CUR, lat: a.p_lat, lng: a.p_lng, precisao_m: a.p_precisao, status: a.p_status, mensagem: a.p_mensagem, enviada_em: iso(0), expira_em: iso(h * H) }); return null;
    },
    parar_localizacao() { DB.localizacoes_prof = DB.localizacoes_prof.filter(x => x.professor_id !== CUR); return null; },
    listar_professores() {
      if (!perfil(CUR).admin) throw err("apenas_coordenacao", "42501");
      const a = DB.perfis.filter(p => p.papel === "professor").map(p => ({ id: p.id, email: p.email, nome: p.nome, ativo: p.ativo, admin: p.admin, cadastrado: true, alunos: DB.perfis.filter(x => x.professor_id === p.id).length }));
      return a.concat(DB.autorizados.map(x => ({ id: null, email: x.email, nome: x.nome, ativo: true, admin: x.admin, cadastrado: false, alunos: 0 })));
    },
    autorizar_professor(a) { if (!perfil(CUR).admin) throw err("apenas_coordenacao", "42501"); DB.autorizados.push({ email: a.p_email, nome: a.p_nome, admin: !!a.p_admin }); return null; },
    desativar_professor(a) { if (!perfil(CUR).admin) throw err("apenas_coordenacao", "42501"); const p = perfil(a.p_id); if (p) p.ativo = false; return null; },
    reativar_professor(a) { if (!perfil(CUR).admin) throw err("apenas_coordenacao", "42501"); const p = perfil(a.p_id); if (p) p.ativo = true; return null; },
    transferir_alunos(a) { if (!perfil(CUR).admin) throw err("apenas_coordenacao", "42501"); let n = 0; DB.perfis.forEach(p => { if (p.papel === "aluno" && p.professor_id === a.p_de) { p.professor_id = a.p_para; n++; } }); return n; }
  };

  /* ---------- armazenamento de arquivos ---------- */
  const FILES = {};
  const svgBlob = (t, s) => new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="100%" height="100%" fill="#eaf3ff"/><text x="320" y="190" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#0b3d91">${t}</text><text x="320" y="230" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#445">${s}</text></svg>`], { type: "image/svg+xml" });
  const storage = {
    from(bucket) {
      return {
        async upload(path, blob) { if (FILES[bucket + "/" + path]) return { data: null, error: { message: "The resource already exists" } }; FILES[bucket + "/" + path] = blob; return { data: { path }, error: null }; },
        async createSignedUrl(path) { const b = FILES[bucket + "/" + path] || svgBlob("Arquivo de exemplo", "Simulação: aqui abriria o arquivo real"); return { data: { signedUrl: URL.createObjectURL(b) }, error: null }; },
        async remove(paths) { paths.forEach(p => delete FILES[bucket + "/" + p]); return { data: null, error: null }; }
      };
    }
  };

  /* ---------- canal em tempo real (simulado) ---------- */
  function channel() {
    const h = {}; const ch = {
      on(kind, opt, cb) { if (kind === "presence") h.presence = cb; return ch; },
      subscribe(cb) { setTimeout(() => { cb && cb("SUBSCRIBED"); setTimeout(() => h.presence && h.presence(), 50); }, 100); return ch; },
      async track() { return "ok"; },
      presenceState() { const c = perfil(CUR); const outros = DB.perfis.filter(p => p.id !== CUR && p.ativo && (p.professor_id === (c.professor_id || CUR) || p.id === (c.professor_id || CUR)) && p.id !== "s4"); return Object.fromEntries(outros.slice(0, 3).map(p => [p.id, [{ nome: p.papel === "professor" ? "Prof. " + p.nome.split(" ")[0] : p.nome.split(" ")[0] + " " + p.nome.split(" ")[1][0] + "." }]])); }
    };
    return ch;
  }

  /* ---------- autenticação simulada ---------- */
  const listeners = [];
  const auth = {
    async getSession() { const p = ss.get(PKEY); if (p && perfil(p)) CUR = p; return { data: { session: session() } }; },
    async signInWithPassword({ email, password }) {
      const u = DB.perfis.find(p => p.email === String(email).toLowerCase());
      if (!u || password !== SENHA) return { data: {}, error: { message: "Invalid login credentials" } };
      CUR = u.id; ss.set(PKEY, CUR); return { data: { session: session(), user: session().user }, error: null };
    },
    async signUp({ email, password }) {
      email = String(email).toLowerCase(); if (DB.perfis.some(p => p.email === email)) return { data: {}, error: { message: "User already registered" } };
      const aut = DB.autorizados.find(a => a.email === email);
      const id = uid(); DB.perfis.push({ id, email, nome: aut ? aut.nome : null, papel: aut ? "professor" : "aluno", turma_id: null, professor_id: null, modulo_id: null, ativo: true, admin: !!(aut && aut.admin), chat_ativo: false, suspenso_em: null, motivo_suspensao: null, criado_em: iso(0) });
      if (aut) DB.autorizados = DB.autorizados.filter(a => a !== aut);
      CUR = id; ss.set(PKEY, id); return { data: { session: session(), user: session().user }, error: null };
    },
    async signOut() { CUR = null; ss.del(PKEY); listeners.forEach(f => f("SIGNED_OUT")); return { error: null }; },
    async resetPasswordForEmail() { return { data: {}, error: null }; },
    async updateUser() { return { data: {}, error: null }; },
    onAuthStateChange(cb) { listeners.push(cb); return { data: { subscription: { unsubscribe() { } } } }; }
  };

  const client = {
    auth, storage,
    from: t => new Qb(t),
    async rpc(n, a) { try { if (!rpcs[n]) return { data: null, error: err("função inexistente: " + n) }; if (!CUR) return { data: null, error: err("nao_autenticado") }; const c = perfil(CUR); if (!c.ativo) return { data: null, error: err("conta_suspensa") }; return { data: clone(rpcs[n](a || {}) ?? null), error: null }; } catch (e) { return { data: null, error: e.message ? e : err(String(e)) }; } },
    functions: {
      async invoke(nome, { body }) {
        await new Promise(r => setTimeout(r, 900));
        const t = String(body.texto || "").replace(/\s+/g, " ").trim(), trecho = t.slice(0, 160);
        const ALT = ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D", "Alternativa E"];
        const n = Math.min(body.qtd || 5, 5);
        return { data: { questoes: Array.from({ length: n }, (_, i) => ({ enunciado: `[EXEMPLO DA SIMULAÇÃO ${i + 1}] A versão real cria aqui uma questão de concurso baseada no seu texto. Marque a alternativa ${"ABCDE"[i % 5]}.`, alternativas: ALT, correta: i % 5, explicacao: "Explicação de exemplo. Na versão real, a IA explica com base no seu texto.", trecho_fonte: trecho, fonte_confere: i !== 3 })) }, error: null };
      }
    },
    channel, removeChannel() { }
  };
  /* seed de arquivos de exemplo */
  ["foto-exemplo", "pdf-exemplo", "video-exemplo"].forEach(n => FILES["midia/seed/" + n + ".svg"] = svgBlob("Material de exemplo", n.replace("-", " ")));
  ["entrega-aluna01-1", "entrega-aluna01-2", "entrega-aluno06"].forEach(n => FILES["entregas/seed/" + n + ".svg"] = svgBlob("Foto da atividade (exemplo)", n));

  window.supabase = { createClient: () => client };
  window.__SIM = {
    persona(id) { ss.set(PKEY, id); location.reload(); },
    reset() { ss.del(PKEY); DB = seed(); location.reload(); },
    list: () => DB.perfis.map(p => ({ id: p.id, nome: p.nome, papel: p.papel, admin: p.admin })),
    cur: () => CUR
  };
})();
