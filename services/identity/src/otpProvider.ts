// Simple interface and a noop provider. Swap with MSG91 provider in production.
export interface OtpProvider {
  send(phone: string, code: string): Promise<void>;
}

export class ConsoleOtpProvider implements OtpProvider {
  async send(phone: string, code: string) {
    // In production, integrate with MSG91 / Twilio and handle DLT templates.
    console.log(`Sending OTP to ${phone}: ${code}`);
  }
}
