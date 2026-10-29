import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import type { Repository } from "typeorm";
import { StaffAssignment } from "../entities/StaffAssignment.ts";
import { Venue } from "../entities/Venue.ts";
import { User } from "../entities/User.ts";
import { UserRole } from "../entities/enums.ts";
import type { PaginationDto } from "../dtos/common/pagination.dto.ts";
import type { CreateStaffAssignmentDto } from "../dtos/staff-assignments/create-staff-assignment.dto.ts";
import { StaffAssignmentResponseDto } from "../dtos/staff-assignments/staff-assignment-response.dto.ts";
import {
  handleDuplicate,
  lockActor,
  requireId,
} from "../common/persistence.ts";

@Injectable()
export class StaffAssignmentsService {
  constructor(
    @InjectRepository(StaffAssignment)
    private readonly assignments: Repository<StaffAssignment>,
    private readonly source: DataSource,
  ) {}

  async findAll(query: PaginationDto, staffId?: number) {
    if (staffId !== undefined) requireId(staffId);
    const [items, total] = await this.assignments.findAndCount({
      where: staffId ? { staffId, venue: { isActive: true } } : {},
      relations: { venue: true },
      order: { assignedAt: "DESC", id: "ASC" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return {
      items: items.map(StaffAssignmentResponseDto.fromEntity),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async create(
    adminId: number,
    dto: CreateStaffAssignmentDto,
  ): Promise<StaffAssignmentResponseDto> {
    requireId(dto.staffId);
    requireId(dto.venueId);
    try {
      return await this.source.transaction(async (manager) => {
        await lockActor(manager, adminId, UserRole.ADMIN);
        const staff = await manager
          .getRepository(User)
          .findOne({
            where: { id: dto.staffId },
            lock: { mode: "pessimistic_read" },
          });
        if (!staff) throw new NotFoundException("Staff account not found");
        if (staff.role !== UserRole.STAFF)
          throw new ConflictException(
            "Account must have the STAFF role before assignment",
          );
        const venue = await manager
          .getRepository(Venue)
          .findOne({
            where: { id: dto.venueId, isActive: true },
            lock: { mode: "pessimistic_write" },
          });
        if (!venue) throw new NotFoundException("Venue not found");
        const repository = manager.getRepository(StaffAssignment);
        const assignment = await repository.save(
          repository.create({
            staffId: staff.id,
            venueId: venue.id,
            assignedById: adminId,
          }),
        );
        assignment.venue = venue;
        return StaffAssignmentResponseDto.fromEntity(assignment);
      });
    } catch (error: unknown) {
      handleDuplicate(error, "Staff member is already assigned to this venue");
    }
  }

  async remove(adminId: number, id: number): Promise<void> {
    requireId(id);
    await this.source.transaction(async (manager) => {
      await lockActor(manager, adminId, UserRole.ADMIN);
      const repository = manager.getRepository(StaffAssignment);
      const assignment = await repository.findOneBy({ id });
      if (!assignment) throw new NotFoundException("Assignment not found");
      // Same venue lock as condition writes: revocation and confirmation serialize.
      await manager
        .getRepository(Venue)
        .findOne({
          where: { id: assignment.venueId },
          lock: { mode: "pessimistic_write" },
        });
      const result = await repository.delete({ id });
      if (result.affected === 0)
        throw new NotFoundException("Assignment not found");
    });
  }
}
