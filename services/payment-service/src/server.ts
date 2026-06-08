import express from 'express';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';
import { capturePaymentHandler, getPaymentHandler, healthHandler, razorpayWebhookHandler } from './handlers';

dotenv.config();

const app = express();
app.use(bodyParser.json());

app.get('/health', healthHandler);
app.post('/payments/capture', capturePaymentHandler);
app.get('/payments/:paymentId', getPaymentHandler);
app.post('/webhooks/razorpay', razorpayWebhookHandler);

const port = Number(process.env.PORT || 3003);
app.listen(port, () => console.log(`payment-service listening on ${port}`));
