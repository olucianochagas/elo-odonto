export interface AppointmentReminderEmailInput {
  recipientEmail: string;
  patientName: string;
  organizationName: string;
  dentistName: string;
  startsAtFormatted: string;
  appointmentTypeLabel: string;
  chairName?: string | null;
}

export function buildAppointmentReminderEmail(
  input: AppointmentReminderEmailInput,
): { subject: string; html: string; text: string } {
  const subject = `Lembrete de consulta — ${input.organizationName}`;

  const text = [
    `Olá, ${input.patientName}!`,
    ``,
    `Este é um lembrete da sua consulta em ${input.organizationName}:`,
    `- Procedimento: ${input.appointmentTypeLabel}`,
    `- Profissional: ${input.dentistName}`,
    `- Data e horário: ${input.startsAtFormatted}`,
    input.chairName ? `- Consultório: ${input.chairName}` : null,
    ``,
    `Caso precise reagendar, entre em contato com nossa recepção.`,
    ``,
    `Elô Odonto — Conectando o cuidado ao crescimento.`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const escapeHtml = (value: string) =>
    value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  const html = `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background:#0f766e;color:#ffffff;padding:20px 24px;">
          <strong style="font-size:18px;letter-spacing:-0.01em;">${escapeHtml(input.organizationName)}</strong>
          <div style="font-size:12px;opacity:0.9;margin-top:4px;">Elô Odonto — Conectando o cuidado ao crescimento</div>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <h1 style="font-size:20px;margin:0 0 12px;">Lembrete da sua consulta</h1>
          <p style="font-size:14px;line-height:1.6;margin:0 0 16px;">
            Olá, <strong>${escapeHtml(input.patientName)}</strong>! Confirmamos os detalhes do seu próximo atendimento:
          </p>
          <ul style="font-size:14px;line-height:1.8;padding-left:20px;margin:0 0 20px;">
            <li><strong>Procedimento:</strong> ${escapeHtml(input.appointmentTypeLabel)}</li>
            <li><strong>Profissional:</strong> ${escapeHtml(input.dentistName)}</li>
            <li><strong>Data e horário:</strong> ${escapeHtml(input.startsAtFormatted)}</li>
            ${input.chairName ? `<li><strong>Consultório:</strong> ${escapeHtml(input.chairName)}</li>` : ""}
          </ul>
          <p style="font-size:12px;color:#475569;line-height:1.5;margin:0;">
            Precisa reagendar? Responda a este e-mail ou fale diretamente com a recepção.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}
