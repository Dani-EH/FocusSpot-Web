import type { StaffAssignment } from "../../entities/StaffAssignment.ts";
import { VenueResponseDto } from "../venues/venue-response.dto.ts";

export class StaffAssignmentResponseDto {
  id!: number;
  staffId!: number;
  venueId!: number;
  assignedById!: number | null;
  assignedAt!: Date;
  venue!: VenueResponseDto;

  static fromEntity(assignment: StaffAssignment): StaffAssignmentResponseDto {
    return Object.assign(new StaffAssignmentResponseDto(), {
      id: assignment.id,
      staffId: assignment.staffId,
      venueId: assignment.venueId,
      assignedById: assignment.assignedById,
      assignedAt: assignment.assignedAt,
      venue: VenueResponseDto.fromEntity(assignment.venue),
    });
  }
}
