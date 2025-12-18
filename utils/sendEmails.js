import { Resend } from 'resend';

// helper function to get Resend client safely
const getResendClient = () => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not set in .env");
  }
  return new Resend(process.env.RESEND_API_KEY);
};

// ------------------ Generic Email Function ------------------
const sendEmail = async (to, subject, html) => {
  try {
    const resend = getResendClient();

    const { data, error } = await resend.emails.send({
      from: `Kulfiwala <${process.env.EMAIL_FROM}>`,
      to,
      subject: subject || 'Verify your email',
      html: html || "<p>No content provided.</p>",
    });

    if (error) {
      console.error('❌ Email send error:', error);
      return false;
    }

    console.log('✅ Email sent:', data);
    return true;
  } catch (err) {
    console.error('❌ Unexpected error while sending email:', err.message);
    return false;
  }
};

// ------------------ Invoice Email Function ------------------
export const sendInvoiceEmail = async (to, order) => {
  try {
    const resend = getResendClient();

    const itemList = order.items
      .map(item => `<li>${item.name} x ${item.qty} – ₹${item.price}</li>`)
      .join('');

    const html = `
      <h2>Thank you for your order!</h2>
      <p><strong>Order ID:</strong> ${order.orderId}</p>
      <ul>${itemList}</ul>
      <p><strong>Total:</strong> ₹${order.items.reduce(
        (sum, item) => sum + item.price * item.qty,
        0
      )}</p>
    `;

    const { data, error } = await resend.emails.send({
      from: `Kulfiwala <${process.env.EMAIL_FROM}>`,
      to,
      subject: 'Your KulfiWala Invoice',
      html
    });

    if (error) {
      console.error('❌ Invoice email send error:', error);
      return false;
    }

    console.log('✅ Invoice email sent:', data);
    return true;
  } catch (err) {
    console.error('❌ Unexpected error while sending invoice:', err.message);
    return false;
  }
};

export default sendEmail;
