import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Venue } from "../entities/Venue.ts";
import { UsersModule } from "../users/users.module.ts";
import { VenuesController } from "./venues.controller.ts";
import { VenuesService } from "./venues.service.ts";

@Module({
  imports: [TypeOrmModule.forFeature([Venue]), UsersModule],
  controllers: [VenuesController],
  providers: [VenuesService],
  exports: [VenuesService],
})
export class VenuesModule {}
