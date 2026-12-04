import sgMail from '@sendgrid/mail';

const sendEmail = async (options: { email: string; subject: string; message: string }) => {
    const apiKey = process.env.SENDGRID_API_KEY;

    if (!apiKey) {
        console.warn('⚠️ SENDGRID_API_KEY not found. Email will not be sent.');
        return;
    }

    sgMail.setApiKey(apiKey);

    const msg = {
        to: options.email,
        from: process.env.EMAIL_FROM || 'noreply@salama-vet.com',
        subject: options.subject,
        text: options.message,
        html: options.message.replace(/\n/g, '<br>'), // Simple text-to-html conversion
    };

    try {
        await sgMail.send(msg);
        console.log(`✅ Email sent to ${options.email}`);
    } catch (error: any) {
        console.error('❌ SendGrid Error:', error.response?.body || error.message);
        throw error;
    }
};

export default sendEmail;
