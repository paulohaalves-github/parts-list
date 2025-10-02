import nodemailer from 'nodemailer';

export async function POST(request) {
  try {
    const { to, subject, text } = await request.json();

    if (!to || !subject || !text) {
      return new Response(JSON.stringify({ message: 'Dados incompletos' }), { status: 400 });
    }

    // Transporter configurado com variáveis do .env.local
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: false, // geralmente 587 = STARTTLS
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to,
      subject,
      text,
    });

    return new Response(JSON.stringify({ message: 'E-mail enviado com sucesso!' }), { status: 200 });
  } catch (error) {
    console.error('Erro ao enviar e-mail:', error);
    return new Response(JSON.stringify({ message: 'Falha ao enviar e-mail' }), { status: 500 });
  }
}
