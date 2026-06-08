import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { DeviceInfo } from './types/auth.types';
import * as UAParser from 'ua-parser-js';
import geoip from 'geoip-lite';

@Injectable()
export class DeviceSecurityService {
  private readonly logger = new Logger(DeviceSecurityService.name);
  private readonly allowedCountries = ['IN', 'US', 'CA'];

  async validateDevice(deviceInfo: DeviceInfo): Promise<void> {
    const parser = new UAParser(deviceInfo.userAgent);
    const browser = parser.getBrowser();
    const os = parser.getOS();

    if (!deviceInfo.userAgent || !browser.name) {
      this.logger.warn('Device fingerprint incomplete', { deviceInfo });
      throw new UnauthorizedException('Invalid client device');
    }

    const geo = geoip.lookup(deviceInfo.ip);
    if (geo && !this.allowedCountries.includes(geo.country)) {
      this.logger.warn('Device located outside allowed region', { ip: deviceInfo.ip, country: geo.country });
      throw new UnauthorizedException('Authentication attempts from unsupported region are blocked');
    }
  }
}
