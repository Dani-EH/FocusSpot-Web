import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Venue } from "../entities/Venue.ts";
import { StaffAssignment } from "../entities/StaffAssignment.ts";
import { UsersModule } from "../users/users.module.ts";
import { ConditionsController } from "./conditions.controller.ts";
import { ConditionsService } from "./conditions.service.ts";

@Module({
  imports: [TypeOrmModule.forFeature([Venue, StaffAssignment]), UsersModule],
  controllers: [ConditionsController],
  providers: [ConditionsService],
  exports: [ConditionsService],
})
export class ConditionsModule {}
