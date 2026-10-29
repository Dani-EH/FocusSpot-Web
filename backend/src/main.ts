import "reflect-metadata";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { configureApp } from "./app.setup.ts";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  configureApp(app);
  app.enableShutdownHooks();
  await app.listen(Number(config.get("PORT", "3000")));
}

bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
