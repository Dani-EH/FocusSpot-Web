import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import type { Relation } from "typeorm";
import { Availability, CrowdingLevel, NoiseLevel, VenueType } from "./enums.ts";
import { Favorite } from "./Favorite.ts";
import { StaffAssignment } from "./StaffAssignment.ts";
import { User } from "./User.ts";

export { VenueType } from "./enums.ts";

@Entity("venues")
@Index("IDX_venues_confirmed_by", ["confirmedById"])
@Check(
  "CHK_venues_condition_state",
  '("confirmedAt" IS NULL AND "noiseLevel" IS NULL AND "crowdingLevel" IS NULL AND "availability" IS NULL AND "notes" IS NULL AND "confirmedById" IS NULL) OR ("confirmedAt" IS NOT NULL AND "noiseLevel" IS NOT NULL AND "crowdingLevel" IS NOT NULL AND "availability" IS NOT NULL)',
)
export class Venue {
  @PrimaryGeneratedColumn("increment", { type: "integer" })
  id!: number;

  @Column()
  name!: string;

  @Column({ type: "enum", enum: VenueType, default: VenueType.OTHER })
  type!: VenueType;

  @Column({ type: "text", nullable: true })
  description!: string | null;

  @Column()
  address!: string;

  @Column()
  city!: string;

  @Column({ type: "boolean", default: false })
  hasWifi!: boolean;

  @Column({ type: "boolean", default: false })
  hasPowerOutlets!: boolean;

  @Column({ type: "varchar", nullable: true })
  imageUrl!: string | null;

  @Column({ type: "boolean", default: true })
  isActive!: boolean;

  @Column({ type: "enum", enum: NoiseLevel, nullable: true })
  noiseLevel!: NoiseLevel | null;

  @Column({ type: "enum", enum: CrowdingLevel, nullable: true })
  crowdingLevel!: CrowdingLevel | null;

  @Column({ type: "enum", enum: Availability, nullable: true })
  availability!: Availability | null;

  @Column({ type: "varchar", nullable: true })
  notes!: string | null;

  @Column({ type: "integer", nullable: true })
  confirmedById!: number | null;

  @ManyToOne(() => User, (user) => user.confirmedVenues, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "confirmedById" })
  confirmedBy!: Relation<User> | null;

  // Set explicitly when staff confirm conditions. Ordinary venue edits must not
  // refresh this timestamp; updatedAt is maintained separately by TypeORM.
  @Column({ type: "timestamptz", nullable: true })
  confirmedAt!: Date | null;

  @OneToMany(() => Favorite, (favorite) => favorite.venue)
  favorites!: Relation<Favorite[]>;

  @OneToMany(() => StaffAssignment, (assignment) => assignment.venue)
  staffAssignments!: Relation<StaffAssignment[]>;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
