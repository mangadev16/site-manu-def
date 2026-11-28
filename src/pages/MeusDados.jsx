import React, { useState, useEffect } from "react";

import { auth, db } from "../firebase";

import { doc, onSnapshot, getDoc, collection, query, orderBy, updateDoc } from "firebase/firestore";

import { useNavigate } from "react-router-dom";

import { Calendar, Clock, ClipboardList, ChevronDown, ChevronUp, PlusCircle, FileText, Download, Wifi, MessageCircle, XCircle, AlertTriangle } from "lucide-react";

import Header from "./Header";



// ─── CONFIG BREVO ──────────────────────────────────────────────────

const BREVO_API_KEY = import.meta.env.VITE_BREVO_API_KEY;

const BREVO_REMETENTE_EMAIL = "clinicamanubernardo@gmail.com";

const BREVO_REMETENTE_NOME  = "Consultório Manuela Bernardo";

const EMAIL_MANUELA         = "clinicamanubernardo@gmail.com"; // e-mail que recebe o aviso

// ─────────────────────────────────────────────────────────────────────



const notificarCancelamentoManuela = async ({ nomeCliente, emailCliente, servico, modalidade, data, horario }) => {

  const html = `

    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#fff5f5;border-radius:24px;overflow:hidden;">

      <div style="background:#dc2626;padding:28px 24px 20px;text-align:center;">

        <h1 style="color:white;font-size:22px;font-weight:900;margin:0;">❌ Consulta Cancelada pelo Cliente</h1>

      </div>

      <div style="padding:24px;">

        <p style="color:#374151;font-size:14px;font-weight:600;margin:0 0 16px;">O cliente abaixo cancelou a consulta pelo sistema.</p>

        <div style="background:white;border-radius:14px;padding:18px;border:1px solid #fecaca;margin-bottom:16px;">

          <table style="width:100%;border-collapse:collapse;font-size:13px;">

            <tr style="border-bottom:1px solid #f3f4f6;">

              <td style="padding:8px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Cliente</td>

              <td style="padding:8px 0;color:#111827;font-weight:800;text-align:right;">${nomeCliente}</td>

            </tr>

            <tr style="border-bottom:1px solid #f3f4f6;">

              <td style="padding:8px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">E-mail</td>

              <td style="padding:8px 0;color:#111827;font-weight:800;text-align:right;">${emailCliente}</td>

            </tr>

            <tr style="border-bottom:1px solid #f3f4f6;">

              <td style="padding:8px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Serviço</td>

              <td style="padding:8px 0;color:#111827;font-weight:800;text-align:right;">${servico || "Consulta"}</td>

            </tr>

            <tr style="border-bottom:1px solid #f3f4f6;">

              <td style="padding:8px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Modalidade</td>

              <td style="padding:8px 0;color:#111827;font-weight:800;text-align:right;">${modalidade || "—"}</td>

            </tr>

            <tr style="border-bottom:1px solid #f3f4f6;">

              <td style="padding:8px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Data</td>

              <td style="padding:8px 0;color:#111827;font-weight:800;text-align:right;">${data}</td>

            </tr>

            <tr>

              <td style="padding:8px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Horário</td>

              <td style="padding:8px 0;color:#111827;font-weight:800;text-align:right;">${horario}</td>

            </tr>

          </table>

        </div>

        <p style="color:#9ca3af;font-size:11px;text-align:center;margin:0;">O horário já foi liberado automaticamente no sistema.</p>

      </div>

    </div>`;



  await fetch("https://api.brevo.com/v3/smtp/email", {

    method: "POST",

    headers: { "accept": "application/json", "api-key": BREVO_API_KEY, "content-type": "application/json" },

    body: JSON.stringify({

      sender:      { name: BREVO_REMETENTE_NOME, email: BREVO_REMETENTE_EMAIL },

      to:          [{ email: EMAIL_MANUELA, name: "Manuela Bernardo" }],

      subject:     `❌ Cancelamento — ${nomeCliente} · ${servico || "Consulta"} em ${data} às ${horario}`,

      htmlContent: html,

    }),

  });

};



/* ── Campos exatos do PreConsulta.jsx atual ─────────────────── */

const CAMPOS_LEGIVEL = {

  sexo: "Sexo",

  objetivos: "Objetivos",

  objetivoOutro: "Outro objetivo",

  nutricionistaAntes: "Consultou nutricionista antes?",

  tentouMudarHabitos: "Tentou mudar hábitos?",

  dificuldadeMudanca: "Dificuldade para mudança",

  usouRecurso: "Usou recurso de controle de peso?",

  qualRecurso: "Qual recurso?",

  pesoAtual: "Peso atual (kg)",

  altura: "Altura (cm)",

  descricaoObjetivo: "Descrição do objetivo",

  problemaSaude: "Problema de saúde",

  historicoDencas: "Histórico familiar de doenças",

  medicamentos: "Medicamentos em uso",

  examesRecentes: "Exames laboratoriais recentes?",

  pesaComFrequencia: "Frequência que se pesa",

  familiaAcimaPeso: "Familiares acima do peso",

  cargaHoraria: "Carga horária de trabalho",

  rotinaTrab: "Rotina de trabalho",

  localTrabRecursos: "Recursos no trabalho",

  quemPrepara: "Quem prepara as refeições",

  disposicao: "Disposição diária (1–5)",

  sintomasCansaco: "Sintomas frequentes",

  qualidadeSono: "Qualidade do sono",

  horarioSono: "Horário de dormir/acordar",

  estressada: "Frequentemente estressado(a)?",

  reacaoEstresse: "Reação ao estresse",

  nivelEstresse: "Nível de estresse (1–5)",

  memoria: "Qualidade da memória",

  praticaAtividade: "Pratica atividade física?",

  qualAtividade: "Qual atividade?",

  motivoNaoAtividade: "Por que não pratica?",

  frequenciaAtividade: "Frequência de atividade",

  horarioAtividade: "Horário da atividade",

  desempenhoAtividade: "Desempenho na atividade",

  alimentacao: "Como avalia a alimentação",

  horarioFome: "Horário de maior fome",

  alergiaAlimentar: "Alergia ou intolerância",

  consumoAgua: "Consumo de água",

  alcool: "Consumo de álcool",

  fumante: "É fumante?",

  restauranteFreq: "Frequência em restaurantes/delivery",

  suplementacao: "Usa suplementação?",

  qualSuplemento: "Qual suplementação?",

  intestino: "Funcionamento intestinal",

  sintomasCorporais: "Sintomas corporais",

  cicloRegular: "Ciclo menstrual regular?",

  fluxo: "Fluxo menstrual",

  colicasIntensas: "Cólicas intensas?",

  endometriose: "Endometriose?",

  sop: "SOP?",

  sintomasTPM: "Sintomas de TPM",

  contraceptivo: "Método contraceptivo",

  motivacao: "Nível de motivação (1–5)",

  importancia: "Importância da mudança",

};



const SECOES_MAPA = {

  "Objetivos": ["sexo","objetivos","objetivoOutro","nutricionistaAntes","tentouMudarHabitos","dificuldadeMudanca","usouRecurso","qualRecurso","pesoAtual","altura","descricaoObjetivo"],

  "Histórico de Saúde": ["problemaSaude","historicoDencas","medicamentos","examesRecentes","pesaComFrequencia","familiaAcimaPeso"],

  "Estilo de Vida": ["cargaHoraria","rotinaTrab","localTrabRecursos","quemPrepara","disposicao","sintomasCansaco","qualidadeSono","horarioSono","estressada","reacaoEstresse","nivelEstresse","memoria","praticaAtividade","qualAtividade","motivoNaoAtividade","frequenciaAtividade","horarioAtividade","desempenhoAtividade"],

  "Hábitos Alimentares": ["alimentacao","horarioFome","alergiaAlimentar","consumoAgua","alcool","fumante","restauranteFreq","suplementacao","qualSuplemento"],

  "Sintomas": ["intestino","sintomasCorporais"],

  "Saúde Feminina": ["cicloRegular","fluxo","colicasIntensas","endometriose","sop","sintomasTPM","contraceptivo"],

  "Motivação": ["motivacao","importancia"],

};



const formatarValor = (val) => {

  if (!val || (Array.isArray(val) && val.length === 0)) return null;

  if (Array.isArray(val)) return val.join(" · ");

  return String(val);

};



// Converte "dd/mm/yyyy" + "HH:MM" em timestamp, para ordenar as consultas

const timestampAgendamento = (ag) => {

  if (!ag?.data) return 0;

  const [dia, mes, ano] = ag.data.split("/");

  const [hora, minuto] = (ag.horario || "00:00").split(":");

  return new Date(ano, mes - 1, dia, hora || 0, minuto || 0).getTime();

};



const MeusDados = () => {

  const [agendamentos, setAgendamentos] = useState([]);

  const [carregando, setCarregando] = useState(true);

  const [consultaAbertaId, setConsultaAbertaId] = useState(null);

  const [modalCancelamento, setModalCancelamento] = useState(null);

  const [textoCancelamento, setTextoCancelamento] = useState("");

  const [cancelando, setCancelando] = useState(false);

  const [respostasPreConsulta, setRespostasPreConsulta] = useState([]);

  const [respostaExpandidaId, setRespostaExpandidaId] = useState(null);

  const [abaAtiva, setAbaAtiva] = useState("consultas");

  const [secoesAbertas, setSecoesAbertas] = useState({});

  const navigate = useNavigate();

  const nomeCompleto = auth.currentUser?.displayName || "Usuário";

  const nomeUsuario = nomeCompleto.includes("|") ? nomeCompleto.split("|")[0] : nomeCompleto;



  const confirmarCancelamento = async () => {

    if (textoCancelamento.trim() !== "CONFIRMAR") return;

    const ag = modalCancelamento;

    const user = auth.currentUser;

    if (!ag || !user) return;

    try {

      setCancelando(true);

      const userRef = doc(db, "usuarios", user.uid);



      // Atualiza status no array de agendamentos do usuário

      const agSnap = await getDoc(userRef);

      const agsList = agSnap.exists() ? (agSnap.data().agendamentos || []) : [];

      const atualizados = agsList.map((a) =>

        a.data === ag.data && a.horario === ag.horario && a.servico === ag.servico

          ? { ...a, status: "cancelado-pelo-cliente" }

          : a

      );

      await updateDoc(userRef, { agendamentos: atualizados });



      // Libera o horário na coleção global "agendamentos"

      if (ag.id) {

        try { await updateDoc(doc(db, "agendamentos", ag.id), { status: "cancelado-pelo-cliente" }); }

        catch (e) { console.warn("Erro ao liberar horário:", e); }

      }



      // Notifica Manuela por e-mail

      notificarCancelamentoManuela({

        nomeCliente:  nomeUsuario,

        emailCliente: user.email,

        servico:      ag.servico,

        modalidade:   ag.modalidade,

        data:         ag.data,

        horario:      ag.horario,

      }).catch(() => {});



      setModalCancelamento(null);

      setTextoCancelamento("");

    } catch (e) {

      console.error(e);

      alert("Erro ao cancelar: " + e.message);

    } finally {

      setCancelando(false);

    }

  };



  useEffect(() => {

    const user = auth.currentUser;

    if (!user) return;



    // Agendamentos via onSnapshot no doc do usuário

    const unsubAgendamentos = onSnapshot(doc(db, "usuarios", user.uid), (docSnap) => {

      if (docSnap.exists()) {

        const lista = [...(docSnap.data().agendamentos || [])];

        lista.sort((a, b) => timestampAgendamento(b) - timestampAgendamento(a));

        setAgendamentos(lista);

      }

      setCarregando(false);

    });



    // Histórico de pré-consulta: cada envio fica salvo como uma resposta própria

    const qRespostas = query(

      collection(db, "preConsulta", user.uid, "respostas"),

      orderBy("enviadoEm", "desc")

    );

    const unsubRespostas = onSnapshot(qRespostas, async (snap) => {

      const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));



      // Compatibilidade: respostas enviadas antes deste histórico existir

      // ficam só no documento único "preConsulta/{uid}" — inclui como a mais antiga

      try {

        const legadoSnap = await getDoc(doc(db, "preConsulta", user.uid));

        if (legadoSnap.exists()) {

          const legado = legadoSnap.data();

          const dataLegado = legado.enviadoEm?.toDate?.() || legado.enviadoEm;

          const jaExiste = lista.some((r) => {

            const dataR = r.enviadoEm?.toDate?.() || r.enviadoEm;

            return dataLegado && dataR && new Date(dataLegado).getTime() === new Date(dataR).getTime();

          });

          if (!jaExiste) lista.push({ id: "legado", ...legado });

        }

      } catch (e) { /* segue sem o legado em caso de erro */ }



      setRespostasPreConsulta(lista);

    });



    return () => { unsubAgendamentos(); unsubRespostas(); };

  }, []);



  const toggleSecao = (s) => setSecoesAbertas((prev) => ({ ...prev, [s]: !prev[s] }));



  return (

    <div className="fixed inset-0 h-screen w-full bg-gray-50 font-sans flex flex-col overflow-hidden">

      <style>{`

        @keyframes spin-slow { to { transform: rotate(360deg); } }

        @keyframes pulse-dot { 0%,100% { opacity:.3; transform: scale(.8); } 50% { opacity:1; transform: scale(1); } }

        .spin-slow { animation: spin-slow 1.2s linear infinite; }

        .dot-1 { animation: pulse-dot 1.2s ease-in-out infinite; }

        .dot-2 { animation: pulse-dot 1.2s ease-in-out .2s infinite; }

        .dot-3 { animation: pulse-dot 1.2s ease-in-out .4s infinite; }

      `}</style>

      <Header nomeUsuario={nomeUsuario} />



      {carregando ? (

        <div className="flex-1 flex flex-col items-center justify-center gap-6">

          <div className="relative w-20 h-20">

            <div className="absolute inset-0 rounded-full border-4 border-emerald-100" />

            <div className="spin-slow absolute inset-0 rounded-full border-4 border-transparent border-t-emerald-600" />

            <div className="absolute inset-0 flex items-center justify-center">

              <div className="w-8 h-8 bg-emerald-50 rounded-full flex items-center justify-center">

                <Calendar size={16} className="text-emerald-400" />

              </div>

            </div>

          </div>

          <div className="text-center space-y-1">

            <p className="font-black text-gray-800 text-base">Carregando seus dados</p>

            <p className="text-gray-400 text-sm">Aguarde um momento...</p>

          </div>

          <div className="flex gap-2">

            <div className="dot-1 w-2 h-2 bg-emerald-400 rounded-full" />

            <div className="dot-2 w-2 h-2 bg-emerald-400 rounded-full" />

            <div className="dot-3 w-2 h-2 bg-emerald-400 rounded-full" />

          </div>

        </div>

      ) : (



      <main className="flex-1 overflow-y-auto p-4 lg:p-10 flex flex-col items-center">

        <div className="w-full max-w-[640px] space-y-6">



          {/* Abas */}

          <div className="flex gap-2 bg-white border-2 border-gray-100 p-1.5 rounded-2xl">

            {[

              { key: "consultas", label: "Minhas Consultas", icon: <Calendar size={14} /> },

              { key: "questionario", label: "Pré-Consulta", icon: <ClipboardList size={14} /> },

            ].map((aba) => (

              <button

                key={aba.key}

                onClick={() => setAbaAtiva(aba.key)}

                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs transition-all ${

                  abaAtiva === aba.key

                    ? "bg-emerald-500 text-white shadow-sm"

                    : "text-gray-400 hover:text-gray-600"

                }`}

              >

                {aba.icon} {aba.label}

              </button>

            ))}

          </div>



          {/* Aba: Consultas */}

          {abaAtiva === "consultas" && (

            <div className="space-y-4">

              <h2 className="text-2xl font-bold text-[#064e3b]">HISTÓRICO DE CONSULTAS</h2>



              {/* Botão WhatsApp — consulta online mais recente */}

              {(() => {

                const online = [...agendamentos]

                  .filter(ag => ag.modalidade === "Online" && ag.status !== "cancelado")

                  .sort((a, b) => {

                    const toTs = (ag) => ag.timestamp?.toDate?.() || new Date(ag.timestamp || 0);

                    return toTs(b) - toTs(a);

                  })[0];

                if (!online) return null;

                return (

                  <div className="bg-sky-50 border border-sky-100 rounded-2xl p-4 space-y-3">

                    <div className="flex items-start gap-2.5">

                      <Wifi size={15} className="text-sky-500 shrink-0 mt-0.5" />

                      <div>

                        <p className="font-bold text-sky-800 text-sm">Consulta Online</p>

                        <p className="text-sky-600 text-[14.5px] mt-0.5 leading-relaxed">

                          Entre em contato pelo WhatsApp para combinar o link da chamada ({online.data} às {online.horario}).

                        </p>

                      </div>

                    </div>

                    <a

                      href="https://wa.me/5584999977974"

                      target="_blank"

                      rel="noopener noreferrer"

                      className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-bold text-sm text-white transition-all active:scale-95"

                      style={{ backgroundColor: "#25D366" }}

                    >

                      <MessageCircle size={16} />

                      99997-7974

                    </a>

                  </div>

                );

              })()}



              {agendamentos.length === 0 ? (

                <div className="bg-white p-10 rounded-[30px] border-2 border-dashed border-gray-100 text-center text-gray-400">

                  Nenhum agendamento encontrado.

                </div>

              ) : (

                agendamentos.map((ag) => {

                  const chave = ag.id || `${ag.data}-${ag.horario}`;

                  const aberto = consultaAbertaId === chave;

                  const statusNormalizado = (ag.status || "").toLowerCase();

                  const cancelada = statusNormalizado.includes("cancelad");

                  const jaPassou = timestampAgendamento(ag) < Date.now();

                  const pendente = statusNormalizado === "pendente" && !jaPassou;

                  const realizada = !cancelada && jaPassou;

                  return (

                    <div

                      key={chave}

                      className={`bg-white rounded-[35px] border-2 shadow-sm overflow-hidden transition-all hover:shadow-md ${cancelada ? "border-red-100" : "border-emerald-50"}`}

                    >

                      <button

                        onClick={() => setConsultaAbertaId(aberto ? null : chave)}

                        className="w-full p-6 flex justify-between items-center text-left gap-3"

                      >

                        <div className="flex items-center gap-4 min-w-0">

                          <div className={`p-4 rounded-2xl shrink-0 ${cancelada ? "bg-red-50 text-red-400" : ag.modalidade === "Online" ? "bg-sky-50 text-sky-500" : "bg-emerald-50 text-emerald-600"}`}>

                            {cancelada ? <XCircle size={24} /> : ag.modalidade === "Online" ? <Wifi size={24} /> : <Calendar size={24} />}

                          </div>

                          <div className="min-w-0">

                            <h3 className={`font-bold text-lg truncate ${cancelada ? "text-gray-400 line-through" : "text-gray-800"}`}>{ag.servico}</h3>

                            <div className="flex items-center gap-2 text-gray-500 text-sm mt-1 flex-wrap">

                              <Clock size={14} className="text-emerald-400" />

                              <span>{ag.data} às {ag.horario}</span>

                              {ag.modalidade && !cancelada && (

                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ag.modalidade === "Online" ? "bg-sky-50 text-sky-600" : "bg-emerald-50 text-emerald-700"}`}>

                                  {ag.modalidade}

                                </span>

                              )}

                            </div>

                          </div>

                        </div>

                        <div className="flex items-center gap-2 shrink-0">

                          {ag.documentacoes?.length > 0 && !cancelada && (

                            <span className="flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[10px] font-black px-2.5 py-1.5 rounded-full">

                              <FileText size={11} /> {ag.documentacoes.length}

                            </span>

                          )}

                          <span className={`text-[10px] font-black px-4 py-2 rounded-full uppercase ${cancelada ? "bg-red-100 text-red-600" : pendente ? "bg-sky-100 text-sky-700" : "bg-emerald-100 text-emerald-700"}`}>

                            {cancelada ? "Cancelado" : pendente ? "Pendente" : realizada ? "Realizada" : ag.status || "Confirmado"}

                          </span>

                          {pendente && (

                            <button

                              onClick={(e) => { e.stopPropagation(); setModalCancelamento(ag); setTextoCancelamento(""); }}

                              className="p-2 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 transition-all shrink-0"

                              title="Cancelar agendamento"

                            >

                              <XCircle size={18} />

                            </button>

                          )}

                          {aberto ? <ChevronUp size={16} className="text-emerald-500" /> : <ChevronDown size={16} className="text-gray-400" />}

                        </div>

                      </button>



                      {aberto && (

                        <div className="px-6 pb-6 border-t-2 border-emerald-50 pt-4 space-y-3">

                          {ag.documentacoes?.length > 0 ? (

                            [...ag.documentacoes].reverse().map((docItem, i) => (

                              <div key={i} className="bg-emerald-50/60 rounded-2xl p-4 space-y-2">

                                <div className="flex items-center gap-2 flex-wrap">

                                  <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Documentação da nutricionista</p>

                                  {i === 0 && ag.documentacoes.length > 1 && (

                                    <span className="bg-emerald-100 text-emerald-700 text-[9px] font-black px-2 py-0.5 rounded-full uppercase">Mais recente</span>

                                  )}

                                </div>

                                {docItem.texto && (

                                  <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{docItem.texto}</p>

                                )}

                                {docItem.urlPDF && (

                                  <a

                                    href={docItem.urlPDF}

                                    target="_blank"

                                    rel="noopener noreferrer"

                                    className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-2 rounded-xl text-xs transition-all"

                                  >

                                    <Download size={13} /> Baixar PDF

                                  </a>

                                )}

                                <p className="text-[10px] text-gray-400">

                                  Enviado em {new Date(docItem.enviadoEm).toLocaleDateString("pt-BR")} às {new Date(docItem.enviadoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}

                                </p>

                              </div>

                            ))

                          ) : (

                            <p className="text-sm text-gray-400 text-center py-2">A nutricionista ainda não enviou nenhuma documentação para esta consulta.</p>

                          )}

                        </div>

                      )}

                    </div>

                  );

                })

              )}

            </div>

          )}



          {/* Aba: Questionário */}

          {abaAtiva === "questionario" && (

            <div className="space-y-4">

              <div className="flex items-center justify-between gap-3">

                <h2 className="text-2xl font-bold text-[#064e3b]">SUAS RESPOSTAS</h2>

                {respostasPreConsulta.length > 0 && (

                  <button

                    onClick={() => navigate("/pre-consulta?novo=1")}

                    className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-all shrink-0"

                  >

                    <PlusCircle size={14} /> Novo formulário

                  </button>

                )}

              </div>



              {respostasPreConsulta.length === 0 ? (

                <div className="bg-white p-10 rounded-[30px] border-2 border-dashed border-gray-100 text-center space-y-4">

                  <ClipboardList size={40} className="mx-auto text-gray-300" />

                  <p className="text-gray-400">Você ainda não respondeu o questionário de pré-consulta.</p>

                  <button

                    onClick={() => navigate("/pre-consulta")}

                    className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-6 py-3 rounded-2xl text-sm transition-all"

                  >

                    Responder Agora

                  </button>

                </div>

              ) : (

                <div className="space-y-4">

                  <div className="bg-emerald-50 border-2 border-emerald-100 rounded-2xl px-4 py-3 text-xs text-emerald-700 font-bold">

                    {respostasPreConsulta.length === 1

                      ? "✅ Estas respostas são somente para leitura. Se algo mudou, você pode responder um novo formulário antes da próxima consulta."

                      : `✅ Você tem ${respostasPreConsulta.length} questionários respondidos. Acesse o mais recente ou os anteriores abaixo.`}

                  </div>



                  {respostasPreConsulta.map((resposta, idx) => {

                    const expandido = respostaExpandidaId === resposta.id;

                    const dataFormatada = resposta.enviadoEm

                      ? new Date(resposta.enviadoEm?.toDate?.() || resposta.enviadoEm).toLocaleDateString("pt-BR")

                      : "—";

                    return (

                      <div key={resposta.id} className="bg-white rounded-[28px] border-2 border-emerald-50 shadow-sm overflow-hidden">

                        <button

                          onClick={() => setRespostaExpandidaId(expandido ? null : resposta.id)}

                          className="w-full flex items-center justify-between p-5 text-left gap-3"

                        >

                          <div className="flex items-center gap-3 min-w-0">

                            <div className="bg-emerald-50 p-3 rounded-2xl text-emerald-600 shrink-0">

                              <ClipboardList size={18} />

                            </div>

                            <div className="min-w-0">

                              <div className="flex items-center gap-2 flex-wrap">

                                <span className="font-bold text-gray-800 text-sm">Respondido em {dataFormatada}</span>

                                {idx === 0 && respostasPreConsulta.length > 1 && (

                                  <span className="bg-emerald-100 text-emerald-700 text-[9px] font-black px-2 py-0.5 rounded-full uppercase shrink-0">

                                    Mais recente

                                  </span>

                                )}

                              </div>

                              <span className="text-[11px] text-gray-400">Somente leitura</span>

                            </div>

                          </div>

                          {expandido ? <ChevronUp size={16} className="text-emerald-500 shrink-0" /> : <ChevronDown size={16} className="text-gray-400 shrink-0" />}

                        </button>



                        {expandido && (

                          <div className="px-5 pb-5 space-y-3 border-t-2 border-emerald-50 pt-4">

                            {Object.entries(SECOES_MAPA).map(([secao, campos]) => {

                              // Ocultar seção de saúde feminina se o paciente for homem

                              if (secao === "Saúde Feminina" && resposta.sexo === "Masculino") return null;

                              const chave = `${resposta.id}__${secao}`;

                              return (

                                <div key={secao} className="bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden">

                                  <button

                                    onClick={() => toggleSecao(chave)}

                                    className="w-full flex justify-between items-center p-4 text-left"

                                  >

                                    <span className="font-black text-[11px] text-[#064e3b] uppercase tracking-wider">{secao}</span>

                                    {secoesAbertas[chave] ? <ChevronUp size={14} className="text-emerald-500" /> : <ChevronDown size={14} className="text-gray-400" />}

                                  </button>

                                  {secoesAbertas[chave] && (

                                    <div className="px-4 pb-4 space-y-3 border-t border-gray-100 pt-3">

                                      {campos.map((campo) => {

                                        const val = formatarValor(resposta[campo]);

                                        if (!val) return null;

                                        return (

                                          <div key={campo} className="flex flex-col gap-0.5">

                                            <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">

                                              {CAMPOS_LEGIVEL[campo] || campo}

                                            </span>

                                            <span className="text-sm text-gray-700 font-medium">{val}</span>

                                          </div>

                                        );

                                      })}

                                    </div>

                                  )}

                                </div>

                              );

                            })}

                          </div>

                        )}

                      </div>

                    );

                  })}

                </div>

              )}

            </div>

          )}

        </div>

      </main>

      )} {/* fim ternário carregando */}



      {/* ── MODAL CANCELAMENTO ─────────────────────────────────── */}

      {modalCancelamento && (

        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">

          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">

            <div className="flex items-center gap-3">

              <div className="p-2.5 bg-red-50 rounded-2xl">

                <AlertTriangle size={22} className="text-red-500" />

              </div>

              <div>

                <h3 className="font-black text-gray-900 text-base">Cancelar agendamento?</h3>

                <p className="text-xs text-gray-400 mt-0.5">Esta ação não pode ser desfeita.</p>

              </div>

            </div>



            <div className="bg-gray-50 rounded-2xl p-4 text-sm space-y-1">

              <p className="font-bold text-gray-800">{modalCancelamento.servico}</p>

              <p className="text-gray-500">{modalCancelamento.data} às {modalCancelamento.horario}</p>

              {modalCancelamento.modalidade && (

                <p className="text-xs text-gray-400">{modalCancelamento.modalidade}</p>

              )}

            </div>



            <div className="space-y-2">

              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500">

                Digite <span className="text-red-500">CONFIRMAR</span> para prosseguir

              </label>

              <input

                type="text"

                value={textoCancelamento}

                onChange={(e) => setTextoCancelamento(e.target.value)}

                placeholder="CONFIRMAR"

                className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-red-300 transition"

              />

            </div>



            <div className="flex gap-3">

              <button

                onClick={() => { setModalCancelamento(null); setTextoCancelamento(""); }}

                className="flex-1 py-3 rounded-2xl border-2 border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition"

              >

                Voltar

              </button>

              <button

                onClick={confirmarCancelamento}

                disabled={textoCancelamento.trim() !== "CONFIRMAR" || cancelando}

                className="flex-1 py-3 rounded-2xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed transition"

              >

                {cancelando ? "Cancelando..." : "Cancelar consulta"}

              </button>

            </div>

          </div>

        </div>

      )}

      {/* ─────────────────────────────────────────────────────────── */}

    </div>

  );

};



export default MeusDados;