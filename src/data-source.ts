import 'dotenv/config';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { DocumentEntity } from './documents/entities/document.entity';

const databaseUrl = process.env.DATABASE_URL;

export default new DataSource({
  type: 'postgres',
  ...(databaseUrl
    ? { url: databaseUrl }
    : {
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USERNAME ?? 'fiscal',
        password: process.env.DB_PASSWORD ?? 'fiscal',
        database: process.env.DB_DATABASE ?? 'fiscal',
      }),
  ssl:
    process.env.DB_SSL === 'true'
      ? { rejectUnauthorized: false }
      : false,
  entities: [DocumentEntity],
  migrations: [join(__dirname, 'migrations', '*.ts')],
});
