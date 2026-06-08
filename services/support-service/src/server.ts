import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
app.use(bodyParser.json());

app.get('/health', (_req, res) => res.json({ ok: true, service: 'support-service', ts: Date.now() }));
app.post('/ticket', (req, res) => {
  const { userId, subject, description } = req.body;
  return res.json({ ticketId: `ticket_${Date.now()}`, userId, subject, description, status: 'open' });
});

const port = Number(process.env.PORT || 3007);
app.listen(port, () => console.log(`support-service listening on ${port}`));
