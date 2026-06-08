import { Module } from '@nestjs/common';
import { BookingService } from './booking.service';
import { DispatchService } from './dispatch.service';
import { BookingGateway } from '../../gateways/booking.gateway';
import { PricingModule } from '../pricing/pricing.module';

@Module({
  imports: [PricingModule],
  providers: [BookingService, DispatchService, BookingGateway],
  exports: [BookingService],
})
export class BookingModule {}
