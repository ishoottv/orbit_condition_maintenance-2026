export type EmailSendResult = {
  status: "NOT_SENT" | "SENT" | "FAILED";
  message: string;
};

export async function sendScheduledServiceEmail({
  to,
  subject,
  pdf
}: {
  to?: string | null;
  subject: string;
  pdf: Buffer;
}): Promise<EmailSendResult> {
  if (!to) return { status: "NOT_SENT", message: "Service approval created, but email was not sent because no client email was provided." };
  if (!process.env.EMAIL_PROVIDER && !process.env.RESEND_API_KEY) {
    return { status: "NOT_SENT", message: "Service approval created, but email was not sent because email delivery is not configured." };
  }

  if (process.env.EMAIL_PROVIDER === "resend" && process.env.RESEND_API_KEY) {
    const from = process.env.EMAIL_FROM || "JetGlow <no-reply@jetglow.example>";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        html: "<p>Your JetGlow scheduled service confirmation is attached.</p>",
        attachments: [
          {
            filename: "jetglow-scheduled-service-confirmation.pdf",
            content: pdf.toString("base64")
          }
        ]
      })
    });

    if (!response.ok) return { status: "FAILED", message: `Service approval email failed with status ${response.status}.` };
    return { status: "SENT", message: "Service approval email sent." };
  }

  return { status: "NOT_SENT", message: "Service approval created, but email was not sent because email delivery is not configured." };
}

export async function sendConditionReportEmail({
  to,
  subject,
  pdf,
  filename,
  reportLabel
}: {
  to?: string | null;
  subject: string;
  pdf: Buffer;
  filename: string;
  reportLabel: string;
}): Promise<EmailSendResult> {
  if (!to) return { status: "NOT_SENT", message: `${reportLabel} was not sent because no recipient email was provided.` };
  if (!process.env.EMAIL_PROVIDER && !process.env.RESEND_API_KEY) {
    return { status: "NOT_SENT", message: `${reportLabel} was not sent because email delivery is not configured.` };
  }

  if (process.env.EMAIL_PROVIDER === "resend" && process.env.RESEND_API_KEY) {
    const from = process.env.EMAIL_FROM || "JetGlow <no-reply@jetglow.example>";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        html: `<p>Your JetGlow ${reportLabel} is attached.</p>`,
        attachments: [
          {
            filename,
            content: pdf.toString("base64")
          }
        ]
      })
    });

    if (!response.ok) return { status: "FAILED", message: `${reportLabel} email failed with status ${response.status}.` };
    return { status: "SENT", message: `${reportLabel} sent to ${to}.` };
  }

  return { status: "NOT_SENT", message: `${reportLabel} was not sent because email delivery is not configured.` };
}
