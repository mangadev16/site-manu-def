import React, { useState, useEffect } from "react";

// ─── CONFIG BREVO ─────────────────────────────────────────────────────
// 1. Crie conta em https://app.brevo.com → Settings → API Keys → Create
// 2. Em Senders, adicione e verifique o e-mail remetente
// 3. Substitua os valores abaixo:
const BREVO_API_KEY = import.meta.env.VITE_BREVO_API_KEY;
const BREVO_REMETENTE_EMAIL = "clinicamanubernardo@gmail.com"; /**amiltonaj05@gmail.com */
const BREVO_REMETENTE_NOME  = "Consultório Manuela Bernardo";
// ─────────────────────────────────────────────────────────────────────

// ─── LOCALIZAÇÃO DO CONSULTÓRIO (usada no e-mail de confirmação presencial) ─
const NOME_CONSULTORIO      = "Clínica Gurgel Carrilho";
const ENDERECO_CONSULTORIO  = "R. Dr. Horácio, 623 - Lagoa Nova, Natal - RN, 59054-640";
const LINK_MAPA_CONSULTORIO = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(NOME_CONSULTORIO + ', ' + ENDERECO_CONSULTORIO)}`;
// ─────────────────────────────────────────────────────────────────────

// ─── Helpers de Calendário ────────────────────────────────────────────────
const _calDts = (data, horario, duracaoMin) => {
  const [dia, mes, ano] = data.split('/').map(Number);
  const [h, m] = horario.split(':').map(Number);
  const pad = (n) => String(n).padStart(2, '0');
  const totalFim = h * 60 + m + duracaoMin;
  const hFim = Math.floor(totalFim / 60) % 24;
  const mFim = totalFim % 60;
  return {
    compacto: ano + pad(mes) + pad(dia) + 'T' + pad(h) + pad(m) + '00',
    compFim:  ano + pad(mes) + pad(dia) + 'T' + pad(hFim) + pad(mFim) + '00',
    isoInicio: ano + '-' + pad(mes) + '-' + pad(dia) + 'T' + pad(h) + ':' + pad(m) + ':00',
    isoFim:    ano + '-' + pad(mes) + '-' + pad(dia) + 'T' + pad(hFim) + ':' + pad(mFim) + ':00',
    uid: 'consulta-' + ano + pad(mes) + pad(dia) + pad(h) + pad(m),
  };
};

const gerarLinkGCal = (data, horario, titulo, local, duracaoMin) => {
  const d = _calDts(data, horario, duracaoMin);
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + '&text=' + encodeURIComponent(titulo)
    + '&dates=' + d.compacto + '/' + d.compFim
    + '&ctz=America%2FSao_Paulo'
    + '&location=' + encodeURIComponent(local)
    + '&details=' + encodeURIComponent('Consulta no Consultório Manuela Bernardo confirmada.');
};

const gerarLinkOutlook = (data, horario, titulo, local, duracaoMin) => {
  const d = _calDts(data, horario, duracaoMin);
  return 'https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent'
    + '&startdt=' + encodeURIComponent(d.isoInicio)
    + '&enddt=' + encodeURIComponent(d.isoFim)
    + '&subject=' + encodeURIComponent(titulo)
    + '&location=' + encodeURIComponent(local)
    + '&body=' + encodeURIComponent('Consulta no Consultório Manuela Bernardo');
};

const gerarICSBase64 = (data, horario, titulo, local, duracaoMin) => {
  const d = _calDts(data, horario, duracaoMin);
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Consultorio Manuela Bernardo//PT',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    'UID:' + d.uid + '@clinica-manu',
    'DTSTART;TZID=America/Sao_Paulo:' + d.compacto,
    'DTEND;TZID=America/Sao_Paulo:' + d.compFim,
    'SUMMARY:' + titulo,
    'LOCATION:' + local,
    'DESCRIPTION:Consulta no Consultório Manuela Bernardo confirmada.',
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Sua consulta começa em 1 hora',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  try { return btoa(unescape(encodeURIComponent(ics))); } catch (e) { return btoa(ics); }
};
// ─────────────────────────────────────────────────────────────────────────

/**
 * Converte "dd/mm/yyyy" + "HH:MM" para string ISO UTC
 * que o Brevo aceita nos atributos de data (ex: "2025-07-14T10:00:00+00:00").
 * A data é tratada como horário de Brasília (UTC-3).
 */
const converterDataBrevo = (dataStr, horarioStr) => {
  const [dia, mes, ano] = dataStr.split("/").map(Number);
  const [hora, min]     = horarioStr.split(":").map(Number);
  // Brasília = UTC-3, então somamos 3h para obter UTC
  const utc = new Date(Date.UTC(ano, mes - 1, dia, hora + 3, min));
  return utc.toISOString();
};

/**
 * Cria ou atualiza o contato no Brevo com o atributo DATA_CONSULTA.
 * Isso permite que a automação de lembretes dispare automaticamente.
 *
 * COMO CONFIGURAR NO BREVO:
 * 1. Contacts → Contact attributes → Add attribute
 *    Nome: DATA_CONSULTA | Tipo: Date
 * 2. Automations → Create workflow
 *    Gatilho: "Date-based" → campo: DATA_CONSULTA
 *    Regras: enviar email 48h antes, 24h antes e 12h antes
 *    Template de cada email: crie em Email → Templates
 */
// ── "Adicionar ao Calendário" (Google Calendar link + arquivo .ics) ────
/**
 * Formata uma data para o padrão exigido pelo Google Calendar / ICS:
 * "YYYYMMDDTHHMMSSZ" (UTC).
 */
const formatarDataCalendario = (date) =>
  date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

/**
 * Monta o link "Adicionar ao Google Calendar". Funciona em qualquer
 * navegador/celular direto pelo e-mail (abre o Google Agenda já preenchido).
 */
const gerarLinkGoogleCalendar = ({ titulo, descricao, local, inicioISO, fimISO }) => {
  const params = new URLSearchParams({
    action:   "TEMPLATE",
    text:     titulo,
    dates:    `${formatarDataCalendario(new Date(inicioISO))}/${formatarDataCalendario(new Date(fimISO))}`,
    details:  descricao,
    location: local,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

/**
 * Gera o conteúdo de um arquivo .ics (padrão universal de calendário).
 * Anexado ao e-mail de confirmação, ao ser aberto no celular o evento é
 * adicionado direto no app nativo (Agenda Google, Calendário do iPhone,
 * Outlook etc.), sem precisar do Google Calendar especificamente.
 */
const gerarICS = ({ titulo, descricao, local, inicioISO, fimISO }) => {
  const escapar = (txt) => String(txt).replace(/([,;])/g, "\\$1");
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Consultorio Manuela Bernardo//Agendamento//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@consultoriomanuelabernardo`,
    `DTSTAMP:${formatarDataCalendario(new Date())}`,
    `DTSTART:${formatarDataCalendario(new Date(inicioISO))}`,
    `DTEND:${formatarDataCalendario(new Date(fimISO))}`,
    `SUMMARY:${escapar(titulo)}`,
    `DESCRIPTION:${escapar(descricao)}`,
    `LOCATION:${escapar(local)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return linhas.join("\r\n");
};
// ────────────────────────────────────────────────────────────────────

const registrarContatoBrevo = async ({ nomeCliente, emailCliente, dataStr, horarioStr, servico }) => {
  const dataISO = converterDataBrevo(dataStr, horarioStr);

  await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: {
      "accept":       "application/json",
      "api-key":      BREVO_API_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      email:      emailCliente,
      updateEnabled: true, // atualiza se já existir
      attributes: {
        FIRSTNAME:      nomeCliente,
        DATA_CONSULTA:  dataISO,
        SERVICO:        servico,
      },
    }),
  });
};

// ── Lembretes automáticos agendados via Brevo scheduledAt ──────────
const enviarLembretes = async ({ nomeCliente, emailCliente, servico, modalidade, data, horario, dataConsultaISO }) => {
  const isOnline = modalidade === "Online";
  const whatsappBloco = isOnline ? `
    <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:14px;margin-bottom:16px;">
      <p style="margin:0 0 8px;color:#1e40af;font-weight:800;font-size:13px;">🌐 Consulta Online</p>
      <p style="margin:0 0 10px;color:#1d4ed8;font-size:12px;">Combine o link da chamada pelo WhatsApp antes do horário.</p>
      <a href="https://wa.me/5584999977974" style="display:inline-block;background:#25D366;color:white;font-weight:800;font-size:12px;padding:9px 18px;border-radius:9px;text-decoration:none;">💬 Falar no WhatsApp</a>
    </div>` : `
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:14px;margin-bottom:16px;">
      <p style="margin:0;color:#166534;font-weight:700;font-size:12px;">📍 <strong>Presencial</strong> — compareça ao consultório no horário marcado.</p>
    </div>`;

  const htmlLembrete = (label) => `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#f8fafc;border-radius:24px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#508461,#76AB7A);padding:28px 24px 20px;text-align:center;">
        <p style="color:#CBEF6C;font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 6px;">Nutrição ● Farmácia ● Acupuntura</p>
        <h1 style="color:white;font-size:22px;font-weight:900;margin:0;">⏰ Lembrete de Consulta</h1>
        <p style="color:rgba(255,255,255,0.85);font-size:13px;margin:6px 0 0;font-weight:600;">Sua consulta é em ${label}</p>
      </div>
      <div style="padding:24px;">
        <p style="color:#374151;font-size:14px;font-weight:600;margin:0 0 16px;">Olá, <strong>${nomeCliente}</strong>! Só passando para lembrar da sua consulta.</p>
        <div style="background:white;border-radius:14px;padding:18px;border:1px solid #e5e7eb;margin-bottom:16px;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <tr style="border-bottom:1px solid #f3f4f6;">
              <td style="padding:8px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Serviço</td>
              <td style="padding:8px 0;color:#111827;font-weight:800;text-align:right;">${servico}</td>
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
        ${whatsappBloco}
        <p style="color:#9ca3af;font-size:11px;text-align:center;margin:0;">Consultório Manuela Bernardo · Nutrição, Farmácia e Acupuntura</p>
      </div>
    </div>`;

  const dataConsulta = new Date(dataConsultaISO);
  const agora = new Date();

  await Promise.all([
    { horas: 48, label: "48 horas" },
    { horas: 24, label: "24 horas" },
    { horas: 12, label: "12 horas" },
  ].map(({ horas, label }) => {
    const scheduledAt = new Date(dataConsulta.getTime() - horas * 60 * 60 * 1000);
    if (scheduledAt <= agora) return Promise.resolve(); // já passou, não agenda
    return fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "accept": "application/json", "api-key": BREVO_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({
        sender:      { name: BREVO_REMETENTE_NOME, email: BREVO_REMETENTE_EMAIL },
        to:          [{ email: emailCliente, name: nomeCliente }],
        subject:     `⏰ Lembrete — sua consulta de ${servico} é em ${label}!`,
        htmlContent: htmlLembrete(label),
        scheduledAt: scheduledAt.toISOString(),
      }),
    });
  }));
};
// ────────────────────────────────────────────────────────────────────

// ── Lembretes para preencher o formulário pré-consulta (48h/24h/12h antes) ──
// Retorna um objeto { h48, h24, h12 } com os messageId da Brevo de cada e-mail
// agendado, para que possam ser cancelados depois caso o cliente responda o
// formulário antes da data marcada de envio (ver PreConsulta.jsx).
const agendarLembretesFormulario = async ({ nomeCliente, emailCliente, servico, data, horario, dataConsultaISO }) => {
  const linkFormulario = `${window.location.origin}/pre-consulta`;

  const htmlLembreteForm = (label) => `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#f8fafc;border-radius:24px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#6b5e8b,#a090c9);padding:28px 24px 20px;text-align:center;">
        <p style="color:#e9defc;font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 6px;">Nutrição ● Farmácia ● Acupuntura</p>
        <h1 style="color:white;font-size:22px;font-weight:900;margin:0;">📋 Falta pouco para sua consulta!</h1>
        <p style="color:rgba(255,255,255,0.85);font-size:13px;margin:6px 0 0;font-weight:600;">Sua consulta é em ${label}</p>
      </div>
      <div style="padding:24px;">
        <p style="color:#374151;font-size:14px;font-weight:600;margin:0 0 16px;">Olá, <strong>${nomeCliente}</strong>! Notamos que você ainda não respondeu o formulário de pré-consulta.</p>
        <div style="background:white;border-radius:14px;padding:18px;border:1px solid #e5e7eb;margin-bottom:16px;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <tr style="border-bottom:1px solid #f3f4f6;">
              <td style="padding:8px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Serviço</td>
              <td style="padding:8px 0;color:#111827;font-weight:800;text-align:right;">${servico}</td>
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
        <div style="background:#f5f3fa;border:1px solid #ded6f0;border-radius:12px;padding:16px;margin-bottom:16px;text-align:center;">
          <p style="margin:0 0 12px;color:#4a3f66;font-size:12px;font-weight:600;">Responder leva poucos minutos e ajuda a nutricionista a preparar seu atendimento com mais precisão.</p>
          <a href="${linkFormulario}" style="display:inline-block;background:#6b5e8b;color:white;font-weight:800;font-size:12px;padding:10px 22px;border-radius:9px;text-decoration:none;">Preencher formulário</a>
        </div>
        <p style="color:#9ca3af;font-size:11px;text-align:center;margin:0;">Consultório Manuela Bernardo · Nutrição, Farmácia e Acupuntura</p>
      </div>
    </div>`;

  const dataConsulta = new Date(dataConsultaISO);
  const agora = new Date();

  const janelas = [
    { chave: "h48", horas: 48, label: "48 horas" },
    { chave: "h24", horas: 24, label: "24 horas" },
    { chave: "h12", horas: 12, label: "12 horas" },
  ];

  const resultados = await Promise.all(janelas.map(async ({ chave, horas, label }) => {
    const scheduledAt = new Date(dataConsulta.getTime() - horas * 60 * 60 * 1000);
    if (scheduledAt <= agora) return null; // já passou, não agenda

    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "accept": "application/json", "api-key": BREVO_API_KEY, "content-type": "application/json" },
        body: JSON.stringify({
          sender:      { name: BREVO_REMETENTE_NOME, email: BREVO_REMETENTE_EMAIL },
          to:          [{ email: emailCliente, name: nomeCliente }],
          subject:     `📋 Não esqueça — formulário pré-consulta (consulta em ${label})`,
          htmlContent: htmlLembreteForm(label),
          scheduledAt: scheduledAt.toISOString(),
        }),
      });
      const json = await resp.json().catch(() => null);
      return json?.messageId ? { chave, messageId: json.messageId } : null;
    } catch {
      return null;
    }
  }));

  const ids = {};
  resultados.forEach((r) => { if (r) ids[r.chave] = r.messageId; });
  return ids;
};
// ────────────────────────────────────────────────────────────────────

const enviarEmailConfirmacao = async ({ nomeCliente, emailCliente, servico, modalidade, data, horario, valor }) => {
  const isOnline   = modalidade === "Online";
  const duracaoMin = 60; // duração padrão da consulta de confirmação
  const tituloEvento = 'Consulta de ' + servico + ' — ' + (isOnline ? 'Online' : 'Presencial');
  const localEvento  = isOnline ? 'Online (link via WhatsApp)' : NOME_CONSULTORIO + ' · ' + ENDERECO_CONSULTORIO;

  // Links pré-computados (sem template literals aninhados)
  const linkGCal   = gerarLinkGCal(data, horario, tituloEvento, localEvento, duracaoMin);
  const linkOutlook = gerarLinkOutlook(data, horario, tituloEvento, localEvento, duracaoMin);
  const icsBase64  = gerarICSBase64(data, horario, tituloEvento, localEvento, duracaoMin);

  // Bloco de localização / WhatsApp (pré-computado, sem backtick aninhado no template)
  const blocoModalidade = isOnline
    ? '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:14px;padding:16px;margin-bottom:20px;">'
        + '<p style="margin:0 0 10px;color:#1e40af;font-weight:800;font-size:13px;">🌐 Consulta Online — próximo passo</p>'
        + '<p style="margin:0 0 12px;color:#1d4ed8;font-size:12px;font-weight:600;">Entre em contato pelo WhatsApp para combinar o link da chamada antes da sua consulta.</p>'
        + '<a href="https://wa.me/5584999977974" style="display:inline-block;background:#25D366;color:white;font-weight:800;font-size:13px;padding:10px 20px;border-radius:10px;text-decoration:none;">💬 Falar no WhatsApp — +55 (84)99997-7974</a>'
        + '</div>'
    : '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:14px;padding:16px;margin-bottom:20px;">'
        + '<p style="margin:0 0 6px;color:#166534;font-weight:800;font-size:13px;">📍 Consulta Presencial</p>'
        + '<p style="margin:0 0 2px;color:#166534;font-weight:700;font-size:12px;">' + NOME_CONSULTORIO + '</p>'
        + '<p style="margin:0 0 12px;color:#166534;font-size:12px;">' + ENDERECO_CONSULTORIO + '</p>'
        + '<a href="' + LINK_MAPA_CONSULTORIO + '" style="display:inline-block;background:#166534;color:white;font-weight:800;font-size:12px;padding:9px 18px;border-radius:9px;text-decoration:none;">🗺️ Ver no Google Maps</a>'
        + '</div>';

  // Bloco "Adicionar ao Calendário" (igual para online e presencial)
  const blocoCalendario = '<div style="background:#f0f4ff;border:1px solid #c7d2fe;border-radius:14px;padding:16px;margin-bottom:20px;text-align:center;">'
    + '<p style="margin:0 0 6px;color:#3730a3;font-weight:800;font-size:13px;">📅 Salvar no Calendário do celular</p>'
    + '<p style="margin:0;color:#4338ca;font-size:12px;font-weight:600;">Toque no arquivo <strong>consulta.ics</strong> em anexo neste e-mail para adicionar a consulta automaticamente ao calendário do seu celular (iPhone ou Android).</p>'
    + '</div>';

  const htmlEmail = '<div style="font-family:\'Nunito\',Arial,sans-serif;max-width:520px;margin:0 auto;background:#f8fafc;border-radius:24px;overflow:hidden;">'
    + '<div style="background:linear-gradient(135deg,#508461,#76AB7A);padding:32px 24px 24px;text-align:center;">'
    + '<p style="color:#CBEF6C;font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 6px;">Nutrição ● Farmácia ● Acupuntura</p>'
    + '<h1 style="color:white;font-size:26px;font-weight:900;margin:0;">Consulta Confirmada! ✅</h1>'
    + '</div>'
    + '<div style="padding:28px 24px;">'
    + '<p style="color:#374151;font-size:15px;font-weight:600;margin:0 0 20px;">Olá, <strong>' + nomeCliente + '</strong>! Seu horário foi reservado com sucesso.</p>'
    + '<div style="background:white;border-radius:16px;padding:20px;border:1px solid #e5e7eb;margin-bottom:20px;">'
    + '<table style="width:100%;border-collapse:collapse;font-size:13px;">'
    + '<tr style="border-bottom:1px solid #f3f4f6;"><td style="padding:10px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Serviço</td><td style="padding:10px 0;color:#111827;font-weight:800;text-align:right;">' + servico + '</td></tr>'
    + '<tr style="border-bottom:1px solid #f3f4f6;"><td style="padding:10px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Modalidade</td><td style="padding:10px 0;text-align:right;"><span style="background:' + (isOnline ? '#eff6ff' : '#f0fdf4') + ';color:' + (isOnline ? '#2563eb' : '#16a34a') + ';font-weight:800;font-size:11px;padding:3px 10px;border-radius:99px;">' + (isOnline ? '🌐 Online' : '📍 Presencial') + '</span></td></tr>'
    + '<tr style="border-bottom:1px solid #f3f4f6;"><td style="padding:10px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Data</td><td style="padding:10px 0;color:#111827;font-weight:800;text-align:right;">' + data + '</td></tr>'
    + '<tr style="border-bottom:1px solid #f3f4f6;"><td style="padding:10px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Horário</td><td style="padding:10px 0;color:#111827;font-weight:800;text-align:right;">' + horario + '</td></tr>'
    + '<tr><td style="padding:10px 0;color:#9ca3af;font-weight:700;text-transform:uppercase;font-size:10px;">Valor</td><td style="padding:10px 0;color:#111827;font-weight:800;text-align:right;">R$ ' + valor + ',00</td></tr>'
    + '</table>'
    + '</div>'
    + blocoModalidade
    + blocoCalendario
    + '<p style="color:#9ca3af;font-size:11px;text-align:center;margin:0;">Consultório Manuela Bernardo · Nutrição, Farmácia e Acupuntura</p>'
    + '</div>'
    + '</div>';

  await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "accept":       "application/json",
      "api-key":      BREVO_API_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender:      { name: BREVO_REMETENTE_NOME, email: BREVO_REMETENTE_EMAIL },
      to:          [{ email: emailCliente, name: nomeCliente }],
      subject:     '✅ Consulta confirmada — ' + servico + ' em ' + data + ' às ' + horario,
      htmlContent: htmlEmail,
      attachment:  [{ content: icsBase64, name: 'consulta.ics' }],
    }),
  });
};

import { auth, db } from "../firebase";

import {

  doc, updateDoc, arrayUnion, collection, query, where, getDocs, addDoc, setDoc, getDoc,

} from "firebase/firestore";

import { useNavigate, useLocation } from "react-router-dom";

import {

  ArrowLeft, ChevronLeft, ChevronRight, CheckCircle2,

  PlusCircle, RotateCcw, Clock, Wifi, MapPin, AlertTriangle, MessageCircle, Info

} from "lucide-react";

import Header from "./Header";

import ModalPreConsulta from "../components/ModalPreConsulta";
import ModalTermosConsulta from "../components/ModalTermosConsulta";



const DURACAO = "1h30";

const VALOR   = 200;

const SERVICO_PADRAO = "Consulta";



const Agendamento = () => {

  const navigate = useNavigate();

  const location = useLocation();

  const [etapa, setEtapa] = useState(1);

  const [dataSelecionada, setDataSelecionada] = useState(new Date());

  const [horarioSelecionado, setHorarioSelecionado] = useState(null);

  const [mesAtual, setMesAtual] = useState(new Date());

  const [horariosOcupados, setHorariosOcupados] = useState([]);

  const [modalidadeSelecionada, setModalidadeSelecionada] = useState(null); // "Online" | "Presencial"

  const [salvando, setSalvando] = useState(false);

  const [showPreConsulta, setShowPreConsulta] = useState(false);
  const [showTermos, setShowTermos] = useState(false);
  const [showPreConsultaFinal, setShowPreConsultaFinal] = useState(false);
  const [horariosBloquadosDia, setHorariosBloquadosDia] = useState([]);



  const nomeCompleto = auth.currentUser?.displayName || "Usuário";

  const nomeUsuario  = nomeCompleto.includes("|") ? nomeCompleto.split("|")[0] : nomeCompleto;



  useEffect(() => {

    const isMobile = window.innerWidth < 1024;

    if (isMobile) {

      document.body.style.overflow  = "hidden";

      document.body.style.position  = "fixed";

      document.body.style.width     = "100%";

    }

    return () => {

      document.body.style.overflow  = "auto";

      document.body.style.position  = "static";

    };

  }, []);



  // Verifica pré-consulta ao entrar na página
  useEffect(() => {
    const verificar = async () => {
      const user = auth.currentUser;
      if (!user) return;

      // Se já mostramos o popup de termos uma vez neste dispositivo, não mostra de novo sozinho
      const chaveVisto = `termosConsultaVisto_${user.uid}`;
      if (localStorage.getItem(chaveVisto)) return;

      const snap = await getDoc(doc(db, "preConsulta", user.uid));
      // Quem nunca agendou vê os termos primeiro
      if (!snap.exists()) {
        setShowTermos(true);
        localStorage.setItem(chaveVisto, "1");
      }
    };
    verificar();
  }, []);



  /* ── Slots de 30 min por dia da semana ─────────────────────── */

  const obterSlotsDoDia = (data) => {

    const diaDaSemana = data.getDay();

    const manha = ["08:00","08:30","09:00","09:30","10:00","10:30","11:00","11:30"];

    const tarde  = ["14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30"];

    switch (diaDaSemana) {

      case 1: case 4: return [...manha];

      case 2: case 3: case 5: return [...manha, ...tarde];

      default: return [];

    }

  };



  /* ── Buscar horários ocupados ao mudar de data ─────────────── */

  useEffect(() => {

    const buscar = async () => {

      try {

        const dataString = dataSelecionada.toLocaleDateString("pt-BR");

        const q = query(collection(db, "agendamentos"), where("data", "==", dataString));

        const snap = await getDocs(q);

        const slots = obterSlotsDoDia(dataSelecionada);

        let blocos = [];



        snap.docs.forEach((d) => {

          const ag = d.data();

          if (ag.status === "cancelado" || ag.status === "cancelado-pelo-cliente") return;

          const idx = slots.indexOf(ag.horario);

          if (idx === -1) return;

          // 1h30 ocupa 3 slots de 30min

          const chunks = ag.duracao === "1h30" ? 3 : 2;

          for (let i = 0; i < chunks; i++) {

            if (idx + i < slots.length) blocos.push(slots[idx + i]);

          }

        });



        setHorariosOcupados([...new Set(blocos)]);

        // Buscar horários bloqueados pela Manuela
        const dataStringBloq = dataSelecionada.toLocaleDateString("pt-BR");
        try {
          const snapBloq = await getDoc(doc(db, "horariosBloquados", dataStringBloq));
          setHorariosBloquadosDia(snapBloq.exists() ? snapBloq.data().horarios || [] : []);
        } catch { setHorariosBloquadosDia([]); }

      } catch (e) {

        console.error("Erro ao buscar horários:", e);

      }

    };

    buscar();

  }, [dataSelecionada]);



  /* ── Finalizar agendamento ─────────────────────────────────── */

  const finalizarAgendamento = async () => {

    try {

      const user = auth.currentUser;

      if (!user)              return alert("Usuário não logado.");

      if (!modalidadeSelecionada) return alert("Selecione a modalidade de atendimento.");

      if (!horarioSelecionado) return alert("Selecione um horário.");



      const dataString = dataSelecionada.toLocaleDateString("pt-BR");

      const slots = obterSlotsDoDia(dataSelecionada);

      const idx   = slots.indexOf(horarioSelecionado);



      // 1h30 precisa de 3 slots livres consecutivos

      for (let i = 0; i < 3; i++) {

        if (idx + i >= slots.length || horariosOcupados.includes(slots[idx + i])) {

          alert("Este horário ou os blocos seguintes já estão ocupados. Escolha outro.");

          return;

        }

      }



      setSalvando(true);



      const novoAgendamento = {

        servico:       SERVICO_PADRAO,

        modalidade:    modalidadeSelecionada,

        duracao:       DURACAO,

        valor:         VALOR,

        tipoConsulta:  "Primeira consulta",

        data:      dataString,

        horario:   horarioSelecionado,

        status:    "pendente",

        timestamp: new Date(),

        userId:    user.uid,

        userName:  user.displayName ? user.displayName.split("|")[0] : "Cliente",

        email:     user.email || "",

      };



      const docRef = await addDoc(collection(db, "agendamentos"), novoAgendamento);

      const userRef = doc(db, "usuarios", user.uid);

      await setDoc(userRef, { agendamentos: arrayUnion({ ...novoAgendamento, id: docRef.id }) }, { merge: true });

      // ── Enviar e-mail de confirmação + lembretes via Brevo ──────
      let precisaPreencherForm = false;
      try {
        const nomeCliente = user.displayName ? user.displayName.split("|")[0] : "Cliente";

        // Data/hora exata da consulta em UTC (Brasília = UTC-3, somamos 3h)
        const [dia, mes, ano] = dataString.split("/").map(Number);
        const [hh, mm] = horarioSelecionado.split(":").map(Number);
        const dataConsultaISO = new Date(Date.UTC(ano, mes - 1, dia, hh + 3, mm)).toISOString();

        await enviarEmailConfirmacao({
          nomeCliente,
          emailCliente: user.email,
          servico:      SERVICO_PADRAO,
          modalidade:   modalidadeSelecionada,
          data:         dataString,
          horario:      horarioSelecionado,
          valor:        VALOR,
        });

        // Verifica se o cliente já respondeu o formulário de pré-consulta
        // para decidir qual lembrete agendar: o que cobra o formulário, ou o simples.
        const snapPcReminders = await getDoc(doc(db, "preConsulta", user.uid));
        precisaPreencherForm = !snapPcReminders.exists();

        if (precisaPreencherForm) {
          const idsLembretes = await agendarLembretesFormulario({
            nomeCliente,
            emailCliente: user.email,
            servico:      SERVICO_PADRAO,
            data:         dataString,
            horario:      horarioSelecionado,
            dataConsultaISO,
          });
          await setDoc(userRef, { lembretesFormularioIds: idsLembretes }, { merge: true });
        } else {
          await enviarLembretes({
            nomeCliente,
            emailCliente:    user.email,
            servico:         SERVICO_PADRAO,
            modalidade:      modalidadeSelecionada,
            data:            dataString,
            horario:         horarioSelecionado,
            dataConsultaISO,
          });
        }
      } catch (emailErr) {
        console.warn("E-mail não enviado:", emailErr.message);
      }
      // ────────────────────────────────────────────────────────────



      // Pequena pausa para o loading ser perceptível

      await new Promise(r => setTimeout(r, 800));



      setSalvando(false);
      setEtapa(5);

      // Abre formulário de pré-consulta se ainda não foi respondido
      if (precisaPreencherForm) setShowPreConsultaFinal(true);

    } catch (e) {

      console.error("Erro:", e);

      setSalvando(false);

      alert("Erro ao finalizar: " + e.message);

    }

  };



  /* ── Helpers de calendário ─────────────────────────────────── */

  const mudarMes  = (dir) => setMesAtual(new Date(mesAtual.getFullYear(), mesAtual.getMonth() + dir, 1));

  const irParaHoje = () => { const h = new Date(); setMesAtual(h); setDataSelecionada(h); };

  const diasNoMes  = new Date(mesAtual.getFullYear(), mesAtual.getMonth() + 1, 0).getDate();

  const primeiroDia = new Date(mesAtual.getFullYear(), mesAtual.getMonth(), 1).getDay();

  const slotsDisponiveis = obterSlotsDoDia(dataSelecionada);



  /* ── Verificar se um slot está disponível para 1h30 ────────── */

  const slotLivre = (hora) => {

    const idx = slotsDisponiveis.indexOf(hora);

    for (let i = 0; i < 3; i++) {

      const slot = slotsDisponiveis[idx + i];

      if (idx + i >= slotsDisponiveis.length || horariosOcupados.includes(slot) || horariosBloquadosDia.includes(slot))

        return false;

    }

    return true;

  };



  /* ── Render ────────────────────────────────────────────────── */

  return (

    <div className="min-h-screen w-full bg-gray-50 font-sans flex flex-col overflow-hidden lg:overflow-visible">

      <style>{`

        @keyframes spin-slow { to { transform: rotate(360deg); } }

        @keyframes pulse-dot { 0%,100% { opacity:.3; transform: scale(.8); } 50% { opacity:1; transform: scale(1); } }

        .spin-slow  { animation: spin-slow 1.2s linear infinite; }

        .dot-1 { animation: pulse-dot 1.2s ease-in-out infinite; }

        .dot-2 { animation: pulse-dot 1.2s ease-in-out .2s infinite; }

        .dot-3 { animation: pulse-dot 1.2s ease-in-out .4s infinite; }

      `}</style>



      <Header nomeUsuario={nomeUsuario} />

      <button
        onClick={() => setShowTermos(true)}
        className="fixed top-20 right-4 lg:right-8 z-40 w-9 h-9 rounded-full bg-white border border-emerald-200 shadow-md flex items-center justify-center text-emerald-600 hover:bg-emerald-50 transition-colors"
        aria-label="Informações sobre a consulta"
        title="Informações sobre a consulta"
      >
        <Info size={18} />
      </button>



      <main className="flex-1 overflow-y-auto lg:overflow-visible p-4 lg:p-10 flex flex-col items-center">

        <div className="w-full max-w-md lg:max-w-2xl bg-white rounded-[35px] shadow-xl border border-emerald-50">



          {/* LOADING — entre confirmar e sucesso */}

          {salvando && (

            <div className="flex flex-col items-center justify-center py-20 px-6 gap-6">

              {/* Anel giratório */}

              <div className="relative w-20 h-20">

                <div className="absolute inset-0 rounded-full border-4 border-emerald-100" />

                <div

                  className="spin-slow absolute inset-0 rounded-full border-4 border-transparent border-t-emerald-600"

                />

                <div className="absolute inset-0 flex items-center justify-center">

                  <div className="w-8 h-8 bg-emerald-50 rounded-full flex items-center justify-center">

                    <CheckCircle2 size={18} className="text-emerald-400" />

                  </div>

                </div>

              </div>



              <div className="text-center space-y-1">

                <p className="font-black text-gray-800 text-base">Confirmando agendamento</p>

                <p className="text-gray-400 text-sm">Aguarde um momento...</p>

              </div>



              {/* Três pontinhos */}

              <div className="flex gap-2">

                <div className="dot-1 w-2 h-2 bg-emerald-400 rounded-full" />

                <div className="dot-2 w-2 h-2 bg-emerald-400 rounded-full" />

                <div className="dot-3 w-2 h-2 bg-emerald-400 rounded-full" />

              </div>

            </div>

          )}



          {/* ETAPAS — ocultas durante o loading */}

          {!salvando && (<>



          {/* ETAPA 1: CALENDÁRIO */}

          {etapa === 1 && (

            <div className="p-6">

              <div className="flex items-center justify-between mb-6 bg-emerald-50 p-2 rounded-2xl">

                <div className="flex gap-1">

                  <button onClick={() => mudarMes(-1)} className="p-2 hover:bg-white rounded-xl text-emerald-700"><ChevronLeft size={20} /></button>

                  <button onClick={() => mudarMes(1)}  className="p-2 hover:bg-white rounded-xl text-emerald-700"><ChevronRight size={20} /></button>

                </div>

                <h3 className="font-bold text-emerald-900 uppercase text-xs tracking-widest">

                  {mesAtual.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}

                </h3>

                <button onClick={irParaHoje} className="flex items-center gap-1 bg-white px-3 py-2 rounded-xl text-[10px] font-black uppercase text-emerald-600 shadow-sm hover:shadow-md">

                  <RotateCcw size={12} /> Hoje

                </button>

              </div>



              <div className="grid grid-cols-7 gap-1 mb-4">

                {["D","S","T","Q","Q","S","S"].map((d, i) => (

                  <div key={i} className="text-center text-[10px] font-black text-emerald-200 py-2">{d}</div>

                ))}

              </div>



              <div className="grid grid-cols-7 gap-1 mb-4">

                {[...Array(primeiroDia)].map((_, i) => <div key={`e-${i}`} />)}

                {[...Array(diasNoMes)].map((_, i) => {

                  const dia  = i + 1;

                  const data = new Date(mesAtual.getFullYear(), mesAtual.getMonth(), dia);

                  const isSel   = data.toDateString() === dataSelecionada.toDateString();

                  const isHoje  = data.toDateString() === new Date().toDateString();

                  const isFds   = data.getDay() === 0 || data.getDay() === 6;

                  return (

                    <button

                      key={dia}

                      onClick={() => !isFds && setDataSelecionada(data)}

                      disabled={isFds}

                      className={`h-10 w-10 mx-auto rounded-xl flex items-center justify-center font-bold text-sm transition-all

                        ${isFds    ? "text-gray-300 cursor-not-allowed"

                        : isSel    ? "bg-emerald-600 text-white shadow-lg scale-110"

                        :            "text-gray-600 hover:bg-emerald-50"}

                        ${isHoje && !isSel && !isFds ? "border-2 border-emerald-200 text-emerald-600" : ""}`}

                    >

                      {dia}

                    </button>

                  );

                })}

              </div>



              <button

                onClick={() => setEtapa(2)}

                className="w-full mt-4 bg-emerald-600 text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-emerald-700 active:scale-95"

              >

                Escolher Serviço

              </button>

            </div>

          )}



          {/* ETAPA 2: MODALIDADE + SERVIÇO */}

          {etapa === 2 && (() => {

            const podeContinuar = modalidadeSelecionada;

            return (

            <div className="p-6 space-y-5 lg:p-8">

              <button onClick={() => setEtapa(1)} className="flex items-center gap-2 text-emerald-600 font-bold text-sm">

                <ArrowLeft size={16} /> Voltar ao calendário

              </button>

              <div className="max-w-sm mx-auto w-full space-y-5">



              {/* MODALIDADE */}

              <div className="space-y-2">

                <h3 className="font-bold text-gray-800">Tipo de atendimento:</h3>

                <div className="grid grid-cols-2 gap-3">

                  {[

                    {

                      id: "Online",

                      icon: <Wifi size={22} className="text-sky-500" />,

                      cor: "bg-sky-50",

                      borderSel: "border-sky-500",

                      dot: "bg-sky-500",

                      desc: "Qualquer dia disponível",

                      bloqueado: false,

                    },

                    {

                      id: "Presencial",

                      icon: <MapPin size={22} className="text-emerald-600" />,

                      cor: "bg-emerald-50",

                      borderSel: "border-emerald-600",

                      dot: "bg-emerald-600",

                      desc: "Qualquer dia disponível",

                      bloqueado: false,

                    },

                  ].map((m) => {

                    const sel = modalidadeSelecionada === m.id;

                    if (m.bloqueado) {

                      return (

                        <div

                          key={m.id}

                          className="p-4 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 flex flex-col items-center gap-2 text-center cursor-not-allowed select-none opacity-60"

                        >

                          <div className="p-2.5 rounded-xl bg-white/70">

                            {m.icon}

                          </div>

                          <span className="font-bold text-gray-400 text-sm">{m.id}</span>

                          <span className="text-[10px] text-gray-400 font-semibold leading-tight">{m.desc}</span>

                        </div>

                      );

                    }

                    return (

                      <button

                        key={m.id}

                        onClick={() => setModalidadeSelecionada(m.id)}

                        className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 text-center transition-all

                          ${sel ? `${m.borderSel} bg-white shadow-md` : `border-gray-100 ${m.cor}`}`}

                      >

                        <div className={`p-2.5 rounded-xl ${sel ? "bg-white shadow-sm" : "bg-white/70"}`}>

                          {m.icon}

                        </div>

                        <span className="font-bold text-gray-800 text-sm">{m.id}</span>

                        <span className="text-[10px] text-gray-400 font-semibold leading-tight">{m.desc}</span>

                        {sel && <div className={`w-2.5 h-2.5 rounded-full ${m.dot}`} />}

                      </button>

                    );

                  })}

                </div>



              </div>

              </div>{/* fim wrapper */}



              {/* Duração / valor */}

              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-center gap-3">

                <Clock size={18} className="text-emerald-600 shrink-0" />

                <div>

                  <p className="font-bold text-emerald-800 text-sm">1 hora e 30 minutos</p>

                  <p className="text-emerald-600 text-xs font-semibold">R$ {VALOR},00 por consulta</p>

                </div>

              </div>



              <button

                disabled={!podeContinuar}

                onClick={() => setEtapa(3)}

                className="w-full mt-1 bg-emerald-600 text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"

              >

                Ver Horários Disponíveis

              </button>

            </div>

            );

          })()}



          {/* ETAPA 3: HORÁRIOS */}

          {etapa === 3 && (

            <div className="p-6">

              <button onClick={() => setEtapa(2)} className="flex items-center gap-2 text-emerald-600 font-bold mb-4 text-sm">

                <ArrowLeft size={16} /> Voltar

              </button>



              <div className="bg-emerald-50 p-4 rounded-2xl text-center mb-5 border border-emerald-100">

                <p className="text-emerald-800 font-bold">

                  {dataSelecionada.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}

                </p>

                <p className="text-xs text-emerald-600 mt-0.5 font-semibold">

                  {modalidadeSelecionada} · 1h30 · R$ {VALOR},00

                </p>

              </div>



              <h3 className="font-bold text-gray-800 mb-4">Horários disponíveis:</h3>



              {slotsDisponiveis.length > 0 ? (

                <div className="grid grid-cols-3 gap-2.5">

                  {slotsDisponiveis.map(hora => {

                    const livre = slotLivre(hora);

                    return (

                      <button

                        key={hora}

                        disabled={!livre}

                        onClick={() => { setHorarioSelecionado(hora); setEtapa(4); }}

                        className={`p-3.5 rounded-2xl font-bold border text-xs transition-all

                          ${!livre

                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60"

                            : horarioSelecionado === hora

                              ? "bg-emerald-600 border-emerald-600 text-white shadow-lg"

                              : "bg-white border-emerald-50 text-gray-700 hover:border-emerald-200"}`}

                      >

                        {!livre ? "Ocupado" : hora}

                      </button>

                    );

                  })}

                </div>

              ) : (

                <p className="text-center text-gray-500 py-6">Nenhum horário disponível para este dia.</p>

              )}

            </div>

          )}



          {/* ETAPA 4: CONFIRMAÇÃO */}

          {etapa === 4 && (

            <div className="p-6 space-y-4">

              <button onClick={() => setEtapa(3)} className="flex items-center gap-2 text-emerald-600 font-bold mb-2 text-sm">

                <ArrowLeft size={16} /> Voltar

              </button>

              <div className="bg-white border border-emerald-100 rounded-2xl p-6 text-center space-y-4 shadow-sm">

                <h2 className="font-bold text-gray-800 text-lg uppercase tracking-tight">Confirmar Agendamento</h2>

                <div className="flex flex-col gap-2 text-gray-600 text-sm text-left bg-gray-50 p-4 rounded-xl">

                  <p className="flex justify-between border-b border-gray-200 pb-2 items-center">

                    <span className="font-bold">Modalidade:</span>

                    <span className={`flex items-center gap-1.5 font-bold text-xs px-2.5 py-1 rounded-full ${modalidadeSelecionada === "Online" ? "bg-sky-50 text-sky-600" : "bg-emerald-50 text-emerald-700"}`}>

                      {modalidadeSelecionada === "Online" ? <Wifi size={12} /> : <MapPin size={12} />}

                      {modalidadeSelecionada}

                    </span>

                  </p>

                  <p className="flex justify-between border-b border-gray-200 pb-2"><span className="font-bold">Duração:</span> 1 hora e 30 minutos</p>

                  <p className="flex justify-between border-b border-gray-200 pb-2"><span className="font-bold">Valor:</span> R$ {VALOR},00</p>

                  <p className="flex justify-between border-b border-gray-200 pb-2"><span className="font-bold">Data:</span> {dataSelecionada.toLocaleDateString("pt-BR")}</p>

                  <p className="flex justify-between pb-2"><span className="font-bold">Horário:</span> {horarioSelecionado}</p>

                </div>

              </div>

              <button

                onClick={finalizarAgendamento}

                className="w-full bg-emerald-600 text-white font-bold rounded-2xl p-4 hover:bg-emerald-700 shadow-md"

              >

                Confirmar e Finalizar

              </button>

            </div>

          )}



          {/* ETAPA 5: SUCESSO */}

          {etapa === 5 && (

            <div className="p-6 text-center py-8 space-y-3 animate-in fade-in zoom-in duration-500">

              <div className="flex justify-center">

                <div className="bg-emerald-100 p-6 rounded-full">

                  <CheckCircle2 size={80} className="text-emerald-600" />

                </div>

              </div>

              <div>

                <h2 className="text-3xl font-bold text-gray-800">Agendado!</h2>

                <p className="text-gray-600">Seu horário foi reservado com sucesso.</p>

              </div>

              <div className="bg-white border border-emerald-100 rounded-3xl p-6 shadow-sm">

                <p className="text-emerald-800 font-bold text-lg">{SERVICO_PADRAO}</p>

                <p className="text-gray-500">{dataSelecionada.toLocaleDateString("pt-BR")} às {horarioSelecionado}</p>

                <div className="flex items-center justify-center gap-2 mt-2.5">

                  <span className={`flex items-center gap-1.5 font-bold text-xs px-3 py-1 rounded-full ${modalidadeSelecionada === "Online" ? "bg-sky-50 text-sky-600" : "bg-emerald-50 text-emerald-700"}`}>

                    {modalidadeSelecionada === "Online" ? <Wifi size={12} /> : <MapPin size={12} />}

                    {modalidadeSelecionada}

                  </span>

                  <span className="text-emerald-600 font-bold text-xs uppercase tracking-wide">1h30 · R$ {VALOR},00</span>

                </div>

              </div>



              {modalidadeSelecionada === "Online" && (

                <div className="bg-sky-50 border border-sky-100 rounded-2xl p-4 space-y-3">

                  <div className="flex items-start gap-2.5">

                    <div>

                      <p className="text-sky-800 text-[17px] mt-0.5 leading-relaxe">

                        Fique Tranquilo(a)! Você Receberá o Link Momentos Antes da Consulta.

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

                    +55 (84) 99997-7974

                  </a>

                </div>

              )}



              <button

                onClick={() => navigate("/dashboard")}

                className="w-full bg-emerald-600 text-white font-bold rounded-2xl p-4 hover:bg-emerald-700 shadow-lg"

              >

                Voltar para o Início

              </button>

            </div>

          )}



          {/* fim das etapas */}

          </>)}



        </div>

      </main>



      <ModalTermosConsulta
        isOpen={showTermos}
        onClose={() => setShowTermos(false)}
        onConfirm={() => setShowTermos(false)}
      />

      <ModalPreConsulta
        isOpen={showPreConsultaFinal}
        onClose={() => setShowPreConsultaFinal(false)}
      />

    </div>

  );

};



export default Agendamento;