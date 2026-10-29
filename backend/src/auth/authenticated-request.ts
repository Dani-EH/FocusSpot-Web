import type { Request } from "express";
import type { UserResponseDto } from "../dtos/users/user-response.dto.ts";

export interface AuthenticatedRequest extends Request {
  user: UserResponseDto;
}
