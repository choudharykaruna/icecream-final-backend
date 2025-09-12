
import { sendEmail } from '../utils/emailService.js';

export const contactUsController = async (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ message: 'All fields are required.' });
  }

  const htmlContent = `
    <h2>📩 New Contact Form Submission</h2>
    <p><strong>Name:</strong> ${name}</p>
    <p><strong>Email:</strong> ${email}</p>
    <p><strong>Message:</strong><br/>${message.replace(/\n/g, '<br>')}</p>
  `;

  const success = await sendEmail(email, `Contact Form: ${name}`, htmlContent);
  console.log(success," >>>>success");
  if (success) {
    res.json({ message: 'Thank you! Your message has been sent.' });
  } else {
    res.status(500).json({ message: 'Failed to send message. Please try again later.' });
  }
};
