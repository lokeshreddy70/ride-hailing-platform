type OtpRecord = { phone: string; code: string; expiresAt: number; otpId: string };

const store = new Map<string, OtpRecord>();

export function saveOtp(record: OtpRecord) {
  store.set(record.otpId, record);
}

export function getOtp(otpId: string) {
  const r = store.get(otpId);
  if (!r) return null;
  if (Date.now() > r.expiresAt) {
    store.delete(otpId);
    return null;
  }
  return r;
}

export function deleteOtp(otpId: string) {
  store.delete(otpId);
}
