import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AppController } from "./app.controller.js";
import { ENTITIES } from "./entities/index.ts";
import { UsersModule } from "./users/users.module.ts";
import { VenuesModule } from "./venues/venues.module.ts";
import { FavoritesModule } from "./favorites/favorites.module.ts";
import { SuggestionsModule } from "./suggestions/suggestions.module.ts";
import { StaffAssignmentsModule } from "./staff-assignments/staff-assignments.module.ts";
import { ConditionsModule } from "./conditions/conditions.module.ts";
import { AdminModule } from "./admin/admin.module.ts";

const environment = ConfigModule.forRoot({ isGlobal: true });

@Module({
  imports: [
    environment,
    ...(process.env.DB_ENABLED === "true"
      ? [
          TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
              type: "postgres" as const,
              host: config.get<string>("DB_HOST", "localhost"),
              port: Number(config.get<string>("DB_PORT", "5432")),
              username: config.get<string>("DB_USERNAME", "postgres"),
              password: config.getOrThrow<string>("DB_PASSWORD"),
              database: config.get<string>("DB_NAME", "focusspot"),
              entities: ENTITIES,
              autoLoadEntities: true,
              synchronize:
                config.get("NODE_ENV") !== "production" &&
                config.get("DB_SYNCHRONIZE", "true") === "true",
            }),
          }),
          UsersModule,
          VenuesModule,
          FavoritesModule,
          SuggestionsModule,
          StaffAssignmentsModule,
          ConditionsModule,
          AdminModule,
        ]
      : []),
  ],
  controllers: [AppController],
})
export class AppModule {}
