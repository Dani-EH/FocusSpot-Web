import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { VenueSuggestion } from "../entities/VenueSuggestion.ts";
import { Venue } from "../entities/Venue.ts";
import { UsersModule } from "../users/users.module.ts";
import { SuggestionsController } from "./suggestions.controller.ts";
import { SuggestionsService } from "./suggestions.service.ts";

@Module({
  imports: [TypeOrmModule.forFeature([VenueSuggestion, Venue]), UsersModule],
  controllers: [SuggestionsController],
  providers: [SuggestionsService],
  exports: [SuggestionsService],
})
export class SuggestionsModule {}
