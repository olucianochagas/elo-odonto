import "server-only";
import { Resend } from "resend";
import { getServerEnv, isResendConfigured } from "@/shared/config/env";
import {
  buildAppointmentReminderEmail,
  type AppointmentReminderEmailInput,
} from "./templates/appointment-reminder";
import {
  buildOrganizationInviteEmail,
  type OrganizationInviteEmailInput,
} from "./templates/organization-invite";

export interface SendEmailResult {
  delivered: boolean;
  mode: "resend" | "dev_fallback";
  id?: string;
  error?: string;
}

export async function sendOrganizationInviteEmail(
  input: OrganizationInviteEmailInput,
): Promise<SendEmailResult> {
  const { subject, html, text } = buildOrganizationInviteEmail(input);

  if (!isResendConfigured()) {
    console.info("[Elô Odonto][Resend dev fallback] Convite preparado:", {
      to: input.recipientEmail,
      subject,
      inviteUrl: input.inviteUrl,
    });
    return { delivered: true, mode: "dev_fallback" };
  }

  const env = getServerEnv();
  const resend = new Resend(env.RESEND_API_KEY);

  try {
    const { data, error } = await resend.emails.send({
      from: env.RESEND_FROM_EMAIL,
      to: [input.recipientEmail],
      subject,
      html,
      text,
    });

    if (error) {
      return { delivered: false, mode: "resend", error: error.message };
    }

    return { delivered: true, mode: "resend", id: data?.id };
  } catch (err) {
    return {
      delivered: false,
      mode: "resend",
      error: err instanceof Error ? err.message : "Erro ao enviar e-mail.",
    };
  }
}

export async function sendAppointmentReminderEmail(
  input: AppointmentReminderEmailInput,
): Promise<SendEmailResult> {
  const { subject, html, text } = buildAppointmentReminderEmail(input);

  if (!isResendConfigured()) {
    console.info("[Elô Odonto][Resend dev fallback] Lembrete preparado:", {
      to: input.recipientEmail,
      subject,
      startsAtFormatted: input.startsAtFormatted,
    });
    return { delivered: true, mode: "dev_fallback" };
  }

  const env = getServerEnv();
  const resend = new Resend(env.RESEND_API_KEY);

  try {
    const { data, error } = await resend.emails.send({
      from: env.RESEND_FROM_EMAIL,
      to: [input.recipientEmail],
      subject,
      html,
      text,
    });

    if (error) {
      return { delivered: false, mode: "resend", error: error.message };
    }

    return { delivered: true, mode: "resend", id: data?.id };
  } catch (err) {
    return {
      delivered: false,
      mode: "resend",
      error: err instanceof Error ? err.message : "Erro ao enviar e-mail.",
    };
  }
}
