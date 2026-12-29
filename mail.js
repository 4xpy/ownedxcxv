import nodemailer from 'nodemailer';

// Without SMTP_URL, messages are printed to the server console. That is for local development only.
export function createMailer({ smtpUrl, mailFrom, resendApiKey }) {
  // Resend's HTTP API: only needs the API key, no SMTP settings.
  if (resendApiKey) {
    console.log('Email is sent through the Resend API.');
    return {
      async send(to, subject, body) {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: mailFrom, to: [to], subject, text: body }),
        });
        if (!res.ok) {
          const detail = await res.text().catch(() => '');
          throw new Error(`Resend rejected the email (${res.status}): ${detail.slice(0, 200)}`);
        }
      },
    };
  }

  if (!smtpUrl) {
    return {
      async send(to, subject, body) {
        console.log(`[mail, dev mode] to=${to} subject="${subject}"\n${body}\n`);
      },
    };
  }
  const transport = nodemailer.createTransport(smtpUrl);
  // Check the connection once at startup, so a wrong SMTP_URL shows up in the terminal right away.
  transport.verify()
    .then(() => console.log('SMTP connection OK. Verification emails will be sent.'))
    .catch((err) => console.error(`SMTP connection FAILED, emails will not be sent: ${err.message}`));
  return {
    send: (to, subject, body) => transport.sendMail({ from: mailFrom, to, subject, text: body }),
  };
}
