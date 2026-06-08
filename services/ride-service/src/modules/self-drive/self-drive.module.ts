import { Module } from '@nestjs/common';
import { SelfDriveController } from './self-drive.controller';
import { SelfDriveService } from './self-drive.service';

@Module({
  controllers: [SelfDriveController],
  providers: [SelfDriveService],
  exports: [SelfDriveService],
})
export class SelfDriveModule {}
