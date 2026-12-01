import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DataSource } from "typeorm";
import { Venue } from "../entities/Venue.ts";
import { StaffAssignment } from "../entities/StaffAssignment.ts";
import { VenueConditionObservation } from "../entities/VenueConditionObservation.ts";
import { UserRole } from "../entities/enums.ts";
import type { UpdateVenueConditionsDto } from "../dtos/conditions/update-venue-conditions.dto.ts";
import { VenueConditionsResponseDto } from "../dtos/conditions/venue-conditions-response.dto.ts";
import { lockActor, requireId } from "../common/persistence.ts";

@Injectable()
export class ConditionsService {
  constructor(private readonly source: DataSource) {}

  async update(
    staffId: number,
    venueId: number,
    dto: UpdateVenueConditionsDto,
  ): Promise<VenueConditionsResponseDto> {
    requireId(venueId);
    return this.source.transaction(async (manager) => {
      await lockActor(manager, staffId, UserRole.STAFF);
      const repository = manager.getRepository(Venue);
      const venue = await repository.findOne({
        where: { id: venueId, isActive: true },
        lock: { mode: "pessimistic_write" },
      });
      if (!venue) throw new NotFoundException("Venue not found");
      if (
        !(await manager
          .getRepository(StaffAssignment)
          .existsBy({ staffId, venueId }))
      )
        throw new ForbiddenException("You are not assigned to this venue");
      const changes = {
        noiseLevel: dto.noiseLevel,
        crowdingLevel: dto.crowdingLevel,
        availability: dto.availability,
        notes: dto.notes?.trim() ?? null,
        confirmedById: staffId,
        confirmedAt: new Date(),
      };
      await repository.update({ id: venueId }, changes);
      await manager.getRepository(VenueConditionObservation).insert({
        venueId,
        staffId,
        confirmedAt: changes.confirmedAt,
        noiseLevel: changes.noiseLevel,
        noiseSampleDbfs: dto.noiseSampleDbfs ?? null,
        crowdingLevel: changes.crowdingLevel,
        availability: changes.availability,
        notes: changes.notes,
      });
      return VenueConditionsResponseDto.fromVenue(
        Object.assign(venue, changes),
      );
    });
  }
}
