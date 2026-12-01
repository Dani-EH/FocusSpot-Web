import type { User } from "../../entities/User.ts";
import type { UserRole } from "../../entities/enums.ts";

// An explicit allowlist prevents a selected/newly hashed password from entering a response.
export class UserResponseDto {
  id!: number;
  name!: string;
  email!: string;
  phone!: string | null;
  role!: UserRole;
  signInMethod!: "password" | "google";
  createdAt!: Date;
  updatedAt!: Date;

  static fromEntity(user: User): UserResponseDto {
    return Object.assign(new UserResponseDto(), {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      signInMethod: user.googleSubject ? "google" : "password",
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  }
}
