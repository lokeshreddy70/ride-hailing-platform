import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';
import { sendOtpHandler, verifyOtpHandler, refreshHandler, logoutHandler } from './src_handlers';
import { healthHandler } from './utils';

dotenv.config();

const app = express();
app.use(bodyParser.json());

app.get('/health', healthHandler);
app.post('/auth/send-otp', sendOtpHandler);
app.post('/auth/verify-otp', verifyOtpHandler);
app.post('/auth/refresh', refreshHandler);
app.post('/auth/logout', logoutHandler);

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`identity-service listening on ${port}`));
