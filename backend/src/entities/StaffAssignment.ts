import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import type { Relation } from "typeorm";
import { User } from "./User.ts";
import { Venue } from "./Venue.ts";

@Entity("staff_assignments")
@Unique("UQ_staff_assignments_staff_venue", ["staffId", "venueId"])
@Index("IDX_staff_assignments_venue", ["venueId"])
@Index("IDX_staff_assignments_assigned_by", ["assignedById"])
export class StaffAssignment {
  @PrimaryGeneratedColumn("increment", { type: "integer" })
  id!: number;

  @Column({ type: "integer" })
  staffId!: number;

  @ManyToOne(() => User, (user) => user.staffAssignments, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "staffId" })
  staff!: Relation<User>;

  @Column({ type: "integer" })
  venueId!: number;

  @ManyToOne(() => Venue, (venue) => venue.staffAssignments, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "venueId" })
  venue!: Relation<Venue>;

  @Column({ type: "integer", nullable: true })
  assignedById!: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assignedById" })
  assignedBy!: Relation<User> | null;

  @CreateDateColumn({ type: "timestamptz" })
  assignedAt!: Date;
}
