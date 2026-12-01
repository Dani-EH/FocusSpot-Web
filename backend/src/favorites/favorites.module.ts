import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Favorite } from "../entities/Favorite.ts";
import { Venue } from "../entities/Venue.ts";
import { UsersModule } from "../users/users.module.ts";
import { FavoritesController } from "./favorites.controller.ts";
import { FavoritesService } from "./favorites.service.ts";
import { FavoritesResolver } from "./favorites.resolver.ts";

@Module({
  imports: [TypeOrmModule.forFeature([Favorite, Venue]), UsersModule],
  controllers: [FavoritesController],
  providers: [FavoritesService, FavoritesResolver],
  exports: [FavoritesService],
})
export class FavoritesModule {}
