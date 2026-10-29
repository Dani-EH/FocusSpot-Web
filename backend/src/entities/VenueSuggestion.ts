import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import type { Relation } from "typeorm";
import { SuggestionStatus, VenueType } from "./enums.ts";
import { User } from "./User.ts";
import { Venue } from "./Venue.ts";

@Entity("venue_suggestions")
@Index("IDX_venue_suggestions_submitted_by", ["submittedById"])
@Index("IDX_venue_suggestions_reviewed_by", ["reviewedById"])
@Index("IDX_venue_suggestions_approved_venue", ["approvedVenueId"])
@Index("IDX_venue_suggestions_status_created", ["status", "createdAt"])
@Check(
  "CHK_venue_suggestions_review",
  '("status" = \'PENDING\' AND "reviewedAt" IS NULL AND "reviewedById" IS NULL AND "reviewNote" IS NULL AND "approvedVenueId" IS NULL) OR ("status" = \'APPROVED\' AND "reviewedAt" IS NOT NULL AND "approvedVenueId" IS NOT NULL) OR ("status" = \'REJECTED\' AND "reviewedAt" IS NOT NULL AND "approvedVenueId" IS NULL)',
)
export class VenueSuggestion {
  @PrimaryGeneratedColumn("increment", { type: "integer" })
  id!: number;

  @Column({ type: "integer", nullable: true })
  submittedById!: number | null;

  @ManyToOne(() => User, (user) => user.suggestions, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn()
  submittedBy!: Relation<User> | null;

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

  @Column({
    type: "enum",
    enum: SuggestionStatus,
    default: SuggestionStatus.PENDING,
  })
  status!: SuggestionStatus;

  @Column({ type: "integer", nullable: true })
  reviewedById!: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "reviewedById" })
  reviewedBy!: Relation<User> | null;

  @Column({ type: "timestamptz", nullable: true })
  reviewedAt!: Date | null;

  @Column({ type: "varchar", nullable: true })
  reviewNote!: string | null;

  @Column({ type: "integer", nullable: true })
  approvedVenueId!: number | null;

  @ManyToOne(() => Venue, { nullable: true, onDelete: "RESTRICT" })
  @JoinColumn({ name: "approvedVenueId" })
  approvedVenue!: Relation<Venue> | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
