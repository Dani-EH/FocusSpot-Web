import { Table } from "typeorm";
import type { MigrationInterface, QueryRunner } from "typeorm";

export class AddVenueConditionObservations1795910400000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "venue_condition_observations",
        columns: [
          {
            name: "id",
            type: "integer",
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "increment",
            primaryKeyConstraintName: "PK_condition_observations",
          },
          { name: "venueId", type: "integer" },
          { name: "staffId", type: "integer", isNullable: true },
          { name: "confirmedAt", type: "timestamptz" },
          {
            name: "noiseLevel",
            type: "enum",
            enum: ["QUIET", "MODERATE", "LOUD"],
          },
          {
            name: "crowdingLevel",
            type: "enum",
            enum: ["LOW", "MODERATE", "HIGH"],
          },
          {
            name: "availability",
            type: "enum",
            enum: ["AVAILABLE", "LIMITED", "FULL"],
          },
          { name: "notes", type: "varchar", isNullable: true },
        ],
        foreignKeys: [
          {
            name: "FK_condition_observations_venue",
            columnNames: ["venueId"],
            referencedTableName: "venues",
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
          },
          {
            name: "FK_condition_observations_staff",
            columnNames: ["staffId"],
            referencedTableName: "users",
            referencedColumnNames: ["id"],
            onDelete: "SET NULL",
          },
        ],
        indices: [
          {
            name: "IDX_condition_observations_venue_time",
            columnNames: ["venueId", "confirmedAt"],
          },
          {
            name: "IDX_condition_observations_staff",
            columnNames: ["staffId"],
          },
        ],
      }),
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("venue_condition_observations");
  }
}
