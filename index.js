const qrcode = require('qrcode-terminal');
const { Client, LocalAuth } = require('whatsapp-web.js');
const express = require('express');
const bodyParser = require('body-parser');
const app = express();
const PORT = 3000;

const client = new Client({ authStrategy: new LocalAuth() });
let currentChatId = null;
let chatsList = [];

client.on('qr', qr => { qrcode.generate(qr, { small: true }); console.log('Scan QR code.'); });
client.on('ready', async () => { chatsList = await client.getChats(); console.log('Chats loaded.'); });
client.initialize();

app.use(bodyParser.urlencoded({ extended: true }));

app.get('/', (req, res) => {
    let filter = req.query.search ? req.query.search.toLowerCase() : '';
    let filteredChats = chatsList.filter(chat => (chat.name || chat.id.user).toLowerCase().includes(filter));
    let options = filteredChats.map(chat => {
        let displayName = chat.name || chat.id.user;
        return `<option value="${chat.id._serialized}">${displayName}</option>`;
    }).join('');

    res.send(`
        <h1 style="font-family:sans-serif;">WhatsApp Admin Panel</h1>
        <div style="width:600px;">
        <form method="GET">
            <label>Search Chat:</label><br>
            <input type="text" name="search" value="${req.query.search || ''}" style="width:100%; height:30px; font-size:16px;">
            <button type="submit" style="font-size:16px; padding:5px 10px;">Search</button>
        </form>
        <br>
        <form action="/setChat" method="POST">
            <label>Select Chat:</label><br>
            <select name="chat" style="width:100%; height:40px; font-size:16px;">
                ${options}
            </select><br><br>
            <button type="submit" style="font-size:16px; padding:5px 10px;">Select Chat</button>
        </form>
        <br>
        <form action="/execute" method="POST">
            <label>Message to Spam:</label><br>
            <textarea name="message" rows="4" style="width:100%; font-size:16px;" required></textarea><br>
            <label>Number of Times:</label><br>
            <input type="number" name="count" value="10" min="1" max="100" style="width:100%; height:30px; font-size:16px;"><br><br>
            <button type="submit" style="font-size:16px; padding:5px 10px;">Execute</button>
        </form>
        <p style="font-size:16px;">Current chat: ${currentChatId ? chatsList.find(c => c.id._serialized===currentChatId)?.name || chatsList.find(c => c.id._serialized===currentChatId)?.id.user : 'None'}</p>
        </div>
    `);
});

app.post('/setChat', (req, res) => { const { chat } = req.body; if (chat) currentChatId = chat; res.redirect('/'); });

app.post('/execute', async (req, res) => {
    const { message, count } = req.body;
    if (!currentChatId) { res.send('Please select a chat first! <br><a href="/">Back</a>'); return; }
    try {
        const chat = await client.getChatById(currentChatId);
        for (let i = 0; i < parseInt(count); i++) { await chat.sendMessage(message); await new Promise(r => setTimeout(r, 300)); }
        res.send(`Message sent ${count} times! <br><a href="/">Back</a>`);
    } catch (err) { console.error(err); res.send('Error sending messages! <br><a href="/">Back</a>'); }
});

app.listen(PORT, () => console.log(`Admin panel running at http://localhost:${PORT}`));
