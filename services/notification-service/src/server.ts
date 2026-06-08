import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
app.use(bodyParser.json());

app.get('/health', (_req, res) => res.json({ ok: true, service: 'notification-service', ts: Date.now() }));
app.post('/send', (req, res) => {
  const { to, channel, message } = req.body;
  return res.json({ ok: true, to, channel, message, status: 'queued' });
});

const port = Number(process.env.PORT || 3006);
app.listen(port, () => console.log(`notification-service listening on ${port}`));
