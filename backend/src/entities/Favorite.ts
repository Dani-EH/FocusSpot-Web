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

@Entity("favorites")
@Unique("UQ_favorites_user_venue", ["userId", "venueId"])
@Index("IDX_favorites_venue", ["venueId"])
export class Favorite {
  @PrimaryGeneratedColumn("increment", { type: "integer" })
  id!: number;

  @Column({ type: "integer" })
  userId!: number;

  @ManyToOne(() => User, (user) => user.favorites, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "userId" })
  user!: Relation<User>;

  @Column({ type: "integer" })
  venueId!: number;

  @ManyToOne(() => Venue, (venue) => venue.favorites, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "venueId" })
  venue!: Relation<Venue>;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
