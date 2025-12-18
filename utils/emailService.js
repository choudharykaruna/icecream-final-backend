import { Resend } from 'resend';

// create client only when function is called
const getResend = () => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY missing in .env');
  }
  return new Resend(process.env.RESEND_API_KEY);
};

export const sendEmail = async (to, subject, html) => {
  try {
    const resend = getResend();

    const { data, error } = await resend.emails.send({
      from: `Kulfiwala <${process.env.EMAIL_FROM}>`,
      to,
      subject,
      html,
    });

    if (error) {
      console.error('❌ Email send error:', error);
      return false;
    }

    console.log('✅ Email sent:', data);
    return true;
  } catch (err) {
    console.error('❌ Email exception:', err.message);
    return false;
  }
};
