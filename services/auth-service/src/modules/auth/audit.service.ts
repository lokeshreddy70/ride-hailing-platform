import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import type { DeviceInfo } from './types/auth.types';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly db: DatabaseService) {}

  async log(entry: { userId: string; action: string; resource: string; resourceId: string; deviceInfo: DeviceInfo }): Promise<void> {
    this.logger.log(`Audit event: ${entry.action} on ${entry.resource}`);
    await this.db.query(
      `INSERT INTO audit_logs (id, user_id, action, resource, resource_id, device_info, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5::jsonb, NOW())`,
      [entry.userId, entry.action, entry.resource, entry.resourceId, JSON.stringify(entry.deviceInfo)],
    );
  }
}
