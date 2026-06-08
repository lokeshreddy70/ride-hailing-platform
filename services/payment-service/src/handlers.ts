import { Request, Response } from 'express';
import { capturePayment, getPaymentStatus } from './providers/razorpay';

export function healthHandler(_req: Request, res: Response) {
  res.json({ ok: true, ts: Date.now() });
}

export async function capturePaymentHandler(req: Request, res: Response) {
  const { amount, currency, method } = req.body;
  if (!amount || !currency) {
    return res.status(400).json({ error: 'amount and currency are required' });
  }
  const payment = await capturePayment({ amount, currency, method });
  return res.json(payment);
}

export async function getPaymentHandler(req: Request, res: Response) {
  const paymentId = req.params.paymentId;
  if (!paymentId) return res.status(400).json({ error: 'paymentId required' });
  const payment = await getPaymentStatus(paymentId);
  return res.json(payment);
}

export async function razorpayWebhookHandler(req: Request, res: Response) {
  // In production, verify Razorpay signature using webhook secret
  console.log('razorpay webhook payload', req.body);
  return res.json({ received: true });
}
