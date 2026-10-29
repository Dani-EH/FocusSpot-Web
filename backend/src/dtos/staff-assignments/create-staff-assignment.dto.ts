import { IsInt, Min, Max } from "class-validator";

// Admin only. The service must verify the selected user has the STAFF role.
export class CreateStaffAssignmentDto {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  staffId!: number;

  @IsInt()
  @Min(1)
  @Max(2147483647)
  venueId!: number;
}
