import { Request, Response } from 'express';
import { findNearestDriver } from './matching';

export function healthHandler(_req: Request, res: Response) {
  res.json({ ok: true, ts: Date.now() });
}

export function matchDriverHandler(req: Request, res: Response) {
  const lat = Number(req.query.lat ?? 0);
  const lng = Number(req.query.lng ?? 0);
  if (!lat || !lng) {
    return res.status(400).json({ error: 'lat and lng query parameters are required' });
  }
  const driver = findNearestDriver(lat, lng);
  return res.json(driver);
}
