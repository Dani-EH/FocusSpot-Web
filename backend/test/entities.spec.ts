import "reflect-metadata";
import { DataSource } from "typeorm";
import {
  ENTITIES,
  Venue,
  Favorite,
  StaffAssignment,
  User,
  VenueSuggestion,
} from "../src/entities/index.ts";

// Builds real PostgreSQL driver metadata without connecting to a database.
class MetadataDataSource extends DataSource {
  async prepareMetadata(): Promise<void> {
    await this.buildMetadatas();
  }
}

describe("PostgreSQL entity mappings", () => {
  const source = new MetadataDataSource({
    type: "postgres",
    entities: ENTITIES,
  });

  beforeAll(async () => {
    await source.prepareMetadata();
  });

  it("resolves the complete relation graph and integer foreign keys", () => {
    expect(source.entityMetadatas).toHaveLength(5);
    expect(
      source.entityMetadatas.some(
        (entity) => entity.tableName === "condition_confirmations",
      ),
    ).toBe(false);
    for (const entity of source.entityMetadatas) {
      expect(entity.primaryColumns[0]?.type).toBe("integer");
      for (const foreignKey of entity.foreignKeys) {
        expect(foreignKey.columns).toHaveLength(1);
        expect(foreignKey.columns[0]?.type).toBe("integer");
        expect(foreignKey.referencedColumns[0]?.propertyName).toBe("id");
        // A unique/composite index can cover its leading foreign key column.
        const indexes = [...entity.indices, ...entity.uniques];
        expect(
          indexes.some((index) => index.columns[0] === foreignKey.columns[0]),
        ).toBe(true);
      }
    }
  });

  it("protects password selection and uses a real update timestamp", () => {
    const metadata = source.getMetadata(User);
    expect(metadata.findColumnWithPropertyName("passwordHash")?.isSelect).toBe(
      false,
    );
    expect(metadata.updateDateColumn?.propertyName).toBe("updatedAt");
    expect(metadata.updateDateColumn?.type).toBe("timestamptz");
    expect(
      metadata.uniques.some(
        (unique) => unique.columns[0]?.propertyName === "email",
      ),
    ).toBe(true);
  });

  it("only references existing columns in database check constraints", () => {
    for (const entity of source.entityMetadatas) {
      for (const check of entity.checks) {
        for (const match of check.expression.matchAll(/"([^"]+)"/g)) {
          expect(
            entity.columns.some((column) => column.databaseName === match[1]),
            `${entity.tableName}.${check.name} references missing column ${match[1]}`,
          ).toBe(true);
        }
      }
    }
  });

  it("prevents duplicate favorites and staff assignments", () => {
    expect(
      source
        .getMetadata(Favorite)
        .uniques.some(
          (unique) =>
            unique.columns.map((column) => column.propertyName).join(",") ===
            "userId,venueId",
        ),
    ).toBe(true);
    expect(
      source
        .getMetadata(StaffAssignment)
        .uniques.some(
          (unique) =>
            unique.columns.map((column) => column.propertyName).join(",") ===
            "staffId,venueId",
        ),
    ).toBe(true);
  });

  it("stores the latest conditions on a venue with an explicit nullable confirmation time", () => {
    const metadata = source.getMetadata(Venue);
    expect(metadata.findColumnWithPropertyName("confirmedAt")).toMatchObject({
      type: "timestamptz",
      isNullable: true,
      isCreateDate: false,
      isUpdateDate: false,
    });
    for (const field of [
      "noiseLevel",
      "crowdingLevel",
      "availability",
      "notes",
    ]) {
      expect(metadata.findColumnWithPropertyName(field)?.isNullable).toBe(true);
    }
    expect(metadata.findRelationWithPropertyPath("confirmedBy")).toMatchObject({
      isNullable: true,
      onDelete: "SET NULL",
    });
    expect(metadata.updateDateColumn?.propertyName).toBe("updatedAt");
    expect(
      metadata.checks.some(
        (check) => check.name === "CHK_venues_condition_state",
      ),
    ).toBe(true);
  });

  it("keeps approved venues and review metadata linked to suggestions", () => {
    const metadata = source.getMetadata(VenueSuggestion);
    expect(metadata.findColumnWithPropertyName("status")?.default).toBe(
      "PENDING",
    );
    expect(
      metadata.checks.some(
        (check) => check.name === "CHK_venue_suggestions_review",
      ),
    ).toBe(true);
    expect(
      metadata.findRelationWithPropertyPath("approvedVenue")?.onDelete,
    ).toBe("RESTRICT");
  });
});
