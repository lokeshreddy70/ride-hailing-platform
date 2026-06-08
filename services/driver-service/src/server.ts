import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
app.use(bodyParser.json());

app.get('/health', (_req, res) => res.json({ ok: true, service: 'driver-service', ts: Date.now() }));
app.get('/drivers/:driverId', (req, res) => {
  const { driverId } = req.params;
  return res.json({ driverId, status: 'available', rating: 4.8, vehicle: 'Sedan' });
});

const port = Number(process.env.PORT || 3005);
app.listen(port, () => console.log(`driver-service listening on ${port}`));
