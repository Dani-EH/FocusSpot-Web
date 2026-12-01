import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ApolloDriver } from "@nestjs/apollo";
import type { ApolloDriverConfig } from "@nestjs/apollo";
import { GraphQLISODateTime, GraphQLModule } from "@nestjs/graphql";
import { AppController } from "./app.controller.js";
import { ENTITIES } from "./entities/index.ts";
import { UsersModule } from "./users/users.module.ts";
import { VenuesModule } from "./venues/venues.module.ts";
import { FavoritesModule } from "./favorites/favorites.module.ts";
import { SuggestionsModule } from "./suggestions/suggestions.module.ts";
import { StaffAssignmentsModule } from "./staff-assignments/staff-assignments.module.ts";
import { ConditionsModule } from "./conditions/conditions.module.ts";
import { AdminModule } from "./admin/admin.module.ts";
import { venuesSchema } from "./venues/venues.schema.ts";
import { favoritesSchema } from "./favorites/favorites.schema.ts";
import { suggestionsSchema } from "./suggestions/suggestions.schema.ts";
import type { Request, Response } from "express";

const environment = ConfigModule.forRoot({ isGlobal: true });

@Module({
  imports: [
    environment,
    ...(process.env.DB_ENABLED === "true"
      ? [
          GraphQLModule.forRoot<ApolloDriverConfig>({
            driver: ApolloDriver,
            path: "/graphql",
            useGlobalPrefix: true,
            typeDefs: [venuesSchema, favoritesSchema, suggestionsSchema],
            context: ({ req, res }: { req: Request; res: Response }) => {
              res.setHeader("Cache-Control", "no-store");
              return { req };
            },
            resolvers: { DateTime: GraphQLISODateTime },
            graphiql: process.env.NODE_ENV !== "production" && { url: "/api/graphql" },
            includeStacktraceInErrorResponses: false,
            maxRecursiveSelections: 1000,
            formatError: ({ message, locations, path, extensions }) => {
              const code =
                extensions?.status === 404 ? "NOT_FOUND"
                  : extensions?.status === 409 ? "CONFLICT" : extensions?.code;
              return {
                message:
                  code === "INTERNAL_SERVER_ERROR"
                    ? "The service is temporarily unavailable."
                    : message,
                locations,
                path,
                extensions: { code },
              };
            },
          }),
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
