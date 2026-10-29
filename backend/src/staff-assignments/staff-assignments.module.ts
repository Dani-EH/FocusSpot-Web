import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { StaffAssignment } from "../entities/StaffAssignment.ts";
import { User } from "../entities/User.ts";
import { Venue } from "../entities/Venue.ts";
import { UsersModule } from "../users/users.module.ts";
import { StaffAssignmentsController } from "./staff-assignments.controller.ts";
import { StaffAssignmentsService } from "./staff-assignments.service.ts";

@Module({
  imports: [
    TypeOrmModule.forFeature([StaffAssignment, User, Venue]),
    UsersModule,
  ],
  controllers: [StaffAssignmentsController],
  providers: [StaffAssignmentsService],
  exports: [StaffAssignmentsService],
})
export class StaffAssignmentsModule {}
