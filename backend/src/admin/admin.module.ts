import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "../entities/User.ts";
import { StaffAssignment } from "../entities/StaffAssignment.ts";
import { UsersModule } from "../users/users.module.ts";
import { AdminUsersController } from "./admin-users.controller.ts";
import { AdminUsersService } from "./admin-users.service.ts";

@Module({
  imports: [TypeOrmModule.forFeature([User, StaffAssignment]), UsersModule],
  controllers: [AdminUsersController],
  providers: [AdminUsersService],
  exports: [AdminUsersService],
})
export class AdminModule {}
