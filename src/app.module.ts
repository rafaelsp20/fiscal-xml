import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'node:path';
import { DocumentEntity } from './documents/entities/document.entity';
import { DocumentsModule } from './documents/documents.module';
import { GoogleDriveModule } from './google-drive/google-drive.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        const ssl =
          config.get<string>('DB_SSL', 'false') === 'true'
            ? { rejectUnauthorized: false }
            : false;

        return {
          type: 'postgres',
          ...(databaseUrl
            ? { url: databaseUrl }
            : {
                host: config.get<string>('DB_HOST', 'localhost'),
                port: Number(config.get<string>('DB_PORT', '5432')),
                username: config.get<string>('DB_USERNAME', 'fiscal'),
                password: config.get<string>('DB_PASSWORD', 'fiscal'),
                database: config.get<string>('DB_DATABASE', 'fiscal'),
              }),
          ssl,
          entities: [DocumentEntity],
          migrations: [join(__dirname, 'migrations', '*.js')],
          synchronize: false,
          logging: config.get<string>('DB_LOGGING', 'false') === 'true',
        };
      },
    }),
    DocumentsModule,
    GoogleDriveModule,
  ],
})
export class AppModule {}
