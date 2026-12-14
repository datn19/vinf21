import '../src/env.js';
import { createGmailTransport, gmailSender } from '../src/mail.js';

try {
  const transport = createGmailTransport();
  if (!transport) {
    console.error('Set GMAIL_APP_PASSWORD in backend/.env before testing.');
    process.exitCode = 1;
  } else {
    await transport.verify();
    console.log('Gmail SMTP authentication OK.');
    if (process.argv.includes('--send')) {
      const result = await transport.sendMail({
        from: { name: 'VINf21', address: gmailSender },
        to: gmailSender,
        subject: 'VINf21 | Gmail SMTP test',
        text: 'This is a test from the VINf21 backend. No order or booking was created.',
      });
      if (!result.accepted.length) throw new Error('Not accepted');
      console.log('Gmail SMTP accepted the test email.');
    }
  }
} catch (error) {
  const code = error?.code;
  const known = ['EAUTH', 'EENVELOPE', 'EMESSAGE', 'ETIMEDOUT', 'ECONNECTION', 'EDNS'];
  console.error('Gmail SMTP check failed:', known.includes(code) ? code : 'unknown');
  process.exitCode = 1;
}
