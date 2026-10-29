import { Exclude } from "class-transformer";
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import type { Relation } from "typeorm";
import { UserRole } from "./enums.ts";
import { Favorite } from "./Favorite.ts";
import { VenueSuggestion } from "./VenueSuggestion.ts";
import { StaffAssignment } from "./StaffAssignment.ts";
import { Venue } from "./Venue.ts";

export { UserRole } from "./enums.ts";

@Entity("users")
@Check("CHK_users_normalized_email", '"email" = lower(btrim("email"))')
export class User {
  @PrimaryGeneratedColumn("increment", { type: "integer" })
  id!: number;

  @Column()
  name!: string;

  @Column({ unique: true })
  email!: string;

  @Column({ type: "varchar", nullable: true })
  phone!: string | null;

  @Exclude()
  @Column({ select: false })
  passwordHash!: string;

  @Column({ type: "enum", enum: UserRole, default: UserRole.USER })
  role!: UserRole;

  @OneToMany(() => Favorite, (favorite) => favorite.user)
  favorites!: Relation<Favorite[]>;

  @OneToMany(() => VenueSuggestion, (suggestion) => suggestion.submittedBy)
  suggestions!: Relation<VenueSuggestion[]>;

  @OneToMany(() => StaffAssignment, (assignment) => assignment.staff)
  staffAssignments!: Relation<StaffAssignment[]>;

  @OneToMany(() => Venue, (venue) => venue.confirmedBy)
  confirmedVenues!: Relation<Venue[]>;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
