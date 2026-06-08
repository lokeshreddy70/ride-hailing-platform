import { Request, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { saveOtp, getOtp, deleteOtp } from './otpStore';
import { ConsoleOtpProvider } from './otpProvider';
import { signAccessToken, signRefreshToken, verifyToken } from './jwt';

const otpProvider = new ConsoleOtpProvider();

export async function sendOtpHandler(req: Request, res: Response) {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: 'phone required' });
  const otp = (Math.floor(100000 + Math.random() * 900000)).toString();
  const otpId = uuid();
  const expiresAt = Date.now() + 1000 * 60 * 5; // 5 minutes
  saveOtp({ phone, code: otp, otpId, expiresAt });
  await otpProvider.send(phone, otp);
  return res.json({ otpId, message: 'otp queued' });
}

export async function verifyOtpHandler(req: Request, res: Response) {
  const { otpId, code } = req.body;
  if (!otpId || !code) return res.status(400).json({ error: 'otpId and code required' });
  const record = getOtp(otpId);
  if (!record) return res.status(400).json({ error: 'invalid or expired otp' });
  if (record.code !== code) return res.status(400).json({ error: 'invalid code' });
  deleteOtp(otpId);
  const user = { id: uuid(), phone: record.phone };
  const accessToken = signAccessToken({ sub: user.id });
  const refreshToken = signRefreshToken({ sub: user.id });
  return res.json({ accessToken, refreshToken, user });
}

export async function refreshHandler(req: Request, res: Response) {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: 'refreshToken required' });
  try {
    const decoded = verifyToken(refreshToken) as { sub: string };
    const accessToken = signAccessToken({ sub: decoded.sub });
    return res.json({ accessToken });
  } catch (e) {
    return res.status(400).json({ error: 'invalid refresh token' });
  }
}

export async function logoutHandler(req: Request, res: Response) {
  return res.json({ ok: true });
}
