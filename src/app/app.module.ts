import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

/**
 * 应用功能模块。
 */
@Module({
  controllers: [AppController],
  providers: [AppService],
})
export class AppFeatureModule {}
