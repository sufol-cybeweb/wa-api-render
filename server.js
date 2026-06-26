const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const app = express();
app.use(express.json());

// Render-এর ফ্রি সার্ভারে ঠিকমতো চলার জন্য Puppeteer কনফিগারেশন
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: [
            '--no-sandbox', 
            '--disable-setuid-sandbox', 
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas'
        ]
    }
});

// QR Code জেনারেট
client.on('qr', qr => {
    console.log('====================================');
    console.log('SCAN THIS QR CODE WITH YOUR WHATSAPP');
    console.log('====================================');
    qrcode.generate(qr, { small: true });
});

// കണকশন সাকসেস মেসেজ
client.on('ready', () => {
    console.log('✅ WhatsApp API is READY and CONNECTED!');
});

client.initialize();

// ১. cPanel থেকে মেসেজ রিসিভ করার এন্ডপয়েন্ট
app.post('/send', async (req, res) => {
    const { phone, message } = req.body;
    if (!phone || !message) return res.status(400).json({ error: 'Missing phone or message' });

    // নাম্বার ফরমেটিং (880...)
    let formattedPhone = phone.replace(/\D/g, ''); 
    if (formattedPhone.startsWith('0')) formattedPhone = '88' + formattedPhone;
    const chatId = formattedPhone + '@c.us';

    try {
        await client.sendMessage(chatId, message);
        res.json({ success: true, status: 'Message Sent!' });
    } catch (error) {
        res.status(500).json({ error: 'Send failed', details: error.toString() });
    }
});

// ২. Cron Job-এর জন্য পিং (সার্ভার ঘুম থেকে জাগিয়ে রাখার জন্য)
app.get('/ping', (req, res) => {
    res.send('pong (Server is Awake!)');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
