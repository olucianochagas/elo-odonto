export interface OrganizationInviteEmailInput {
  recipientEmail: string;
  organizationName: string;
  inviterName: string;
  roleLabel: string;
  inviteUrl: string;
  expiresInDays: number;
}

export function buildOrganizationInviteEmail(
  input: OrganizationInviteEmailInput,
): { subject: string; html: string; text: string } {
  const subject = `Convite para acessar ${input.organizationName} no Elô Odonto`;

  const text = [
    `Olá!`,
    ``,
    `${input.inviterName} convidou você para integrar a equipe da clínica ${input.organizationName} no Elô Odonto como ${input.roleLabel}.`,
    ``,
    `Para aceitar o convite e configurar seu acesso, abra o link abaixo:`,
    input.inviteUrl,
    ``,
    `Este convite expira em ${input.expiresInDays} dias.`,
    ``,
    `Elô Odonto — Conectando o cuidado ao crescimento.`,
  ].join("\n");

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
          <strong style="font-size:18px;letter-spacing:-0.01em;">Elô Odonto</strong>
          <div style="font-size:12px;opacity:0.9;margin-top:4px;">Conectando o cuidado ao crescimento</div>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <h1 style="font-size:20px;margin:0 0 12px;">Você foi convidado para uma clínica</h1>
          <p style="font-size:14px;line-height:1.6;margin:0 0 16px;">
            <strong>${escapeHtml(input.inviterName)}</strong> convidou você para fazer parte da equipe de
            <strong>${escapeHtml(input.organizationName)}</strong> com o perfil de
            <strong>${escapeHtml(input.roleLabel)}</strong>.
          </p>
          <p style="margin:24px 0;">
            <a href="${escapeHtml(input.inviteUrl)}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:8px;">
              Aceitar convite
            </a>
          </p>
          <p style="font-size:12px;color:#475569;line-height:1.5;margin:0;">
            Este convite expira em ${input.expiresInDays} dias. Caso não reconheça este envio, ignore este e-mail com segurança.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}
