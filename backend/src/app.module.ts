import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';

const environment = ConfigModule.forRoot({ isGlobal: true });

@Module({
  imports: [
    environment,
    ...(process.env.DB_ENABLED === 'true'
      ? [TypeOrmModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (config: ConfigService) => ({
            type: 'postgres' as const,
            host: config.get<string>('DB_HOST', 'localhost'),
            port: Number(config.get<string>('DB_PORT', '5432')),
            username: config.get<string>('DB_USERNAME', 'postgres'),
            password: config.getOrThrow<string>('DB_PASSWORD'),
            database: config.get<string>('DB_NAME', 'focusspot'),
            autoLoadEntities: true,
            synchronize: config.get('NODE_ENV') !== 'production'
              && config.get('DB_SYNCHRONIZE') === 'true',
          }),
        })]
      : []),
  ],
  controllers: [AppController],
})
export class AppModule {}
