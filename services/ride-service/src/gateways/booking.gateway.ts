import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class BookingGateway {
  private readonly logger = new Logger(BookingGateway.name);

  notifyCustomer(customerId: string, event: string, payload: unknown): void {
    this.logger.log(`Notify customer ${customerId} event=${event}`);
    this.logger.debug(JSON.stringify(payload));
  }

  notifyDriver(driverId: string, event: string, payload: unknown): void {
    this.logger.log(`Notify driver ${driverId} event=${event}`);
    this.logger.debug(JSON.stringify(payload));
  }
}
