import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';
import { healthHandler, matchDriverHandler } from './handlers';

dotenv.config();

const app = express();
app.use(bodyParser.json());

app.get('/health', healthHandler);
app.get('/match', matchDriverHandler);

const port = Number(process.env.PORT || 3002);
app.listen(port, () => console.log(`matching-service listening on ${port}`));
