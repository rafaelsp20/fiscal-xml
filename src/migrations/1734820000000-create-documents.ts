import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDocuments1734820000000 implements MigrationInterface {
  name = 'CreateDocuments1734820000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "documents" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "kind" varchar(10) NOT NULL,
        "key" varchar(44) NOT NULL,
        "number" varchar(20),
        "series" varchar(20),
        "issue_date" timestamptz,
        "issuer_document" varchar(20),
        "issuer_name" varchar(200),
        "recipient_document" varchar(20),
        "recipient_name" varchar(200),
        "total_value" numeric(15,2),
        "raw_xml" text NOT NULL,
        "parsed_json" jsonb NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_documents" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_documents_kind_key" UNIQUE ("kind", "key")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "documents"');
  }
}
