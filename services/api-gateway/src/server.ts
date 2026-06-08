import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
app.use(bodyParser.json());

app.get('/health', (_req, res) => res.json({ ok: true, service: 'api-gateway', ts: Date.now() }));
app.get('/status', (_req, res) => res.json({ ok: true, message: 'API Gateway is running' }));
app.get('/proxy', (_req, res) => res.json({ message: 'proxy stub active' }));

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`api-gateway listening on ${port}`));
