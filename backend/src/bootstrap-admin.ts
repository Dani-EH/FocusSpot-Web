import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.ts";
import { AdminUsersService } from "./admin/admin-users.service.ts";
import { CreateUserDto } from "./dtos/users/create-user.dto.ts";

async function bootstrapAdmin() {
  if (process.env.DB_ENABLED !== "true")
    throw new Error(
      "Enable PostgreSQL and prepare the schema before provisioning an administrator",
    );
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    const config = app.get(ConfigService);
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });
    const dto = await pipe.transform(
      {
        name: config.get("BOOTSTRAP_ADMIN_NAME"),
        email: config.get("BOOTSTRAP_ADMIN_EMAIL"),
        password: config.get("BOOTSTRAP_ADMIN_PASSWORD"),
      },
      { metatype: CreateUserDto, type: "body" },
    );
    await app.get(AdminUsersService).createInitialAdmin(dto);
    console.log(
      "Initial administrator created. Remove the BOOTSTRAP_ADMIN_* values from your local environment.",
    );
  } finally {
    await app.close();
  }
}

bootstrapAdmin().catch(() => {
  // Avoid logging database credentials, SQL parameters or the bootstrap password.
  console.error(
    "Admin provisioning failed. Check database/schema setup, bootstrap name/email/password, duplicate email, and whether an administrator already exists.",
  );
  process.exitCode = 1;
});
