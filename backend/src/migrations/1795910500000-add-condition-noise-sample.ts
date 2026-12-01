import { TableColumn } from "typeorm";
import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddConditionNoiseSample1795910500000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      "venue_condition_observations",
      new TableColumn({ name: "noiseSampleDbfs", type: "smallint", isNullable: true }),
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn("venue_condition_observations", "noiseSampleDbfs");
  }
}
