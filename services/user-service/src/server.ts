import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
app.use(bodyParser.json());

app.get('/health', (_req, res) => res.json({ ok: true, service: 'user-service', ts: Date.now() }));
app.get('/profile/:userId', (req, res) => {
  const { userId } = req.params;
  return res.json({ userId, name: 'User Stub', rating: 4.9, roles: ['rider'] });
});

const port = Number(process.env.PORT || 3002);
app.listen(port, () => console.log(`user-service listening on ${port}`));
