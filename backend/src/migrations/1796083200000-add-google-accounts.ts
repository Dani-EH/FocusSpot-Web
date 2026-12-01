import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddGoogleAccounts1796083200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
        ADD COLUMN "googleSubject" character varying(255),
        ADD CONSTRAINT "UQ_users_google_subject" UNIQUE ("googleSubject"),
        ALTER COLUMN "passwordHash" DROP NOT NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL rejects this rollback while any account is Google-only.
    await queryRunner.query(`
      ALTER TABLE "users"
        ALTER COLUMN "passwordHash" SET NOT NULL,
        DROP COLUMN "googleSubject"
    `);
  }
}
