import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

export function configureSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle("FocusSpot REST API")
    .setDescription(
      "Browse venues and test the account, favorites, suggestions, staff and admin workflows. " +
        "For GraphQL queries and mutations, use [GraphiQL](/api/graphql).",
    )
    .setVersion("1.0")
    .addBearerAuth(
      { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      "access-token",
    )
    .build();

  SwaggerModule.setup(
    "docs",
    app,
    () => SwaggerModule.createDocument(app, config),
    {
      useGlobalPrefix: true,
      jsonDocumentUrl: "docs/openapi.json",
      raw: ["json"],
      customSiteTitle: "FocusSpot API Docs",
      swaggerOptions: {
        persistAuthorization: false,
        displayRequestDuration: true,
      },
    },
  );
}
