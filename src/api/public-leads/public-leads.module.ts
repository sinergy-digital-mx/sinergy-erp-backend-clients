import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lead } from '../../entities/leads/lead.entity';
import { LeadStatus } from '../../entities/leads/lead-status.entity';
import { LeadActivity } from '../../entities/leads/lead-activity.entity';
import { PublicLeadsController } from './public-leads.controller';
import { PublicLeadsService } from './public-leads.service';

@Module({
  imports: [TypeOrmModule.forFeature([Lead, LeadStatus, LeadActivity])],
  controllers: [PublicLeadsController],
  providers: [PublicLeadsService],
})
export class PublicLeadsModule {}
