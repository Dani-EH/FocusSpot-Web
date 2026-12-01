import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import type { Relation } from "typeorm";
import { User } from "./User.ts";
import { Venue } from "./Venue.ts";
import { Availability, CrowdingLevel, NoiseLevel } from "./enums.ts";

@Entity("venue_condition_observations")
@Index("IDX_condition_observations_venue_time", ["venueId", "confirmedAt"])
@Index("IDX_condition_observations_staff", ["staffId"])
export class VenueConditionObservation {
  @PrimaryGeneratedColumn("increment", {
    type: "integer",
    primaryKeyConstraintName: "PK_condition_observations",
  })
  id!: number;

  @Column({ type: "integer" })
  venueId!: number;

  @ManyToOne(() => Venue, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({
    name: "venueId",
    foreignKeyConstraintName: "FK_condition_observations_venue",
  })
  venue!: Relation<Venue>;

  @Column({ type: "integer", nullable: true })
  staffId!: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({
    name: "staffId",
    foreignKeyConstraintName: "FK_condition_observations_staff",
  })
  staff!: Relation<User> | null;

  @Column({ type: "timestamptz" })
  confirmedAt!: Date;

  @Column({ type: "enum", enum: NoiseLevel })
  noiseLevel!: NoiseLevel;

  @Column({ type: "smallint", nullable: true })
  noiseSampleDbfs!: number | null;

  @Column({ type: "enum", enum: CrowdingLevel })
  crowdingLevel!: CrowdingLevel;

  @Column({ type: "enum", enum: Availability })
  availability!: Availability;

  @Column({ type: "varchar", nullable: true })
  notes!: string | null;
}
