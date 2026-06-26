const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');

const app = express();
app.use(express.json());

let latestQR = ''; // QR কোড সেভ রাখার ভেরিয়েবল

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

// QR Code রিসিভ হলে সেটি latestQR-এ সেভ করবে
client.on('qr', qr => {
    console.log('QR Code is ready! Go to your /qr link to scan it.');
    latestQR = qr;
});

// কানেক্ট হয়ে গেলে মেসেজ দেখাবে
client.on('ready', () => {
    console.log('✅ WhatsApp API is READY and CONNECTED!');
    latestQR = 'CONNECTED';
});

client.initialize();

// ==========================================
// 🌟 ম্যাজিক: ওয়েবপেজে QR কোড দেখানোর লিংক
// ==========================================
app.get('/qr', (req, res) => {
    if (latestQR === 'CONNECTED') {
        return res.send('<h2 style="color: green; text-align: center; margin-top: 50px;">✅ WhatsApp is already connected!</h2>');
    } else if (latestQR) {
        // QR কোড জেনারেটরের মাধ্যমে ছবি তৈরি করে স্ক্রিনে দেখাবে
        const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(latestQR)}`;
        return res.send(`
            <div style="text-align: center; margin-top: 50px; font-family: Arial, sans-serif;">
                <h2 style="color: #2563eb;">Scan this QR Code with WhatsApp</h2>
                <img src="${qrImageUrl}" alt="QR Code" style="border: 2px solid #ccc; padding: 10px; border-radius: 10px;" />
                <p style="color: #666; margin-top: 15px;">If it fails, refresh the page to get a new code.</p>
            </div>
        `);
    } else {
        return res.send('<h2 style="text-align: center; margin-top: 50px; color: #f59e0b;">⏳ Please wait... QR code is generating. Refresh this page after 10 seconds.</h2>');
    }
});

// cPanel থেকে মেসেজ রিসিভ করার এন্ডপয়েন্ট
app.post('/send', async (req, res) => {
    const { phone, message } = req.body;
    if (!phone || !message) return res.status(400).json({ error: 'Missing phone or message' });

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

// Cron Job-এর জন্য পিং
app.get('/ping', (req, res) => {
    res.send('pong (Server is Awake!)');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
