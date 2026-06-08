import { v4 as uuid } from 'uuid';

export interface PaymentPayload {
  amount: number;
  currency: string;
  method?: string;
}

export interface PaymentResult {
  paymentId: string;
  amount: number;
  currency: string;
  status: 'created' | 'captured' | 'failed';
  method?: string;
  createdAt: string;
}

const paymentStore = new Map<string, PaymentResult>();

export async function capturePayment(payload: PaymentPayload): Promise<PaymentResult> {
  const paymentId = `pay_${uuid()}`;
  const result: PaymentResult = {
    paymentId,
    amount: payload.amount,
    currency: payload.currency,
    status: 'captured',
    method: payload.method ?? 'razorpay-stub',
    createdAt: new Date().toISOString()
  };
  paymentStore.set(paymentId, result);
  return result;
}

export async function getPaymentStatus(paymentId: string): Promise<PaymentResult | null> {
  return paymentStore.get(paymentId) ?? null;
}
