import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import type { EntityManager, FindOptionsWhere, Repository } from "typeorm";
import { VenueSuggestion } from "../entities/VenueSuggestion.ts";
import { Venue } from "../entities/Venue.ts";
import { SuggestionStatus, UserRole } from "../entities/enums.ts";
import type { CreateVenueSuggestionDto } from "../dtos/suggestions/create-venue-suggestion.dto.ts";
import type { UpdateVenueSuggestionDto } from "../dtos/suggestions/update-venue-suggestion.dto.ts";
import type { ReviewVenueSuggestionDto } from "../dtos/suggestions/review-venue-suggestion.dto.ts";
import type { ListVenueSuggestionsDto } from "../dtos/suggestions/list-venue-suggestions.dto.ts";
import { VenueSuggestionResponseDto } from "../dtos/suggestions/venue-suggestion-response.dto.ts";
import { lockActor, requireId } from "../common/persistence.ts";
import {
  newVenueDetails,
  unconfirmedConditions,
  venueDetailsPatch,
} from "../common/venue-details.ts";

@Injectable()
export class SuggestionsService {
  constructor(
    @InjectRepository(VenueSuggestion)
    private readonly suggestions: Repository<VenueSuggestion>,
    private readonly source: DataSource,
  ) {}

  async findAll(query: ListVenueSuggestionsDto, ownerId?: number) {
    const where: FindOptionsWhere<VenueSuggestion> = {};
    if (ownerId !== undefined) {
      requireId(ownerId);
      where.submittedById = ownerId;
    }
    if (query.status !== undefined) where.status = query.status;
    const [items, total] = await this.suggestions.findAndCount({
      where,
      order: { createdAt: "DESC", id: "ASC" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return {
      items: items.map(VenueSuggestionResponseDto.fromEntity),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async findOne(
    id: number,
    ownerId?: number,
  ): Promise<VenueSuggestionResponseDto> {
    requireId(id);
    const where: FindOptionsWhere<VenueSuggestion> = { id };
    if (ownerId !== undefined) {
      requireId(ownerId);
      where.submittedById = ownerId;
    }
    const suggestion = await this.suggestions.findOneBy(where);
    if (!suggestion) throw new NotFoundException("Suggestion not found");
    return VenueSuggestionResponseDto.fromEntity(suggestion);
  }

  async create(
    ownerId: number,
    dto: CreateVenueSuggestionDto,
  ): Promise<VenueSuggestionResponseDto> {
    requireId(ownerId);
    const suggestion = this.suggestions.create({
      ...newVenueDetails(dto),
      submittedById: ownerId,
      status: SuggestionStatus.PENDING,
      reviewedById: null,
      reviewedAt: null,
      reviewNote: null,
      approvedVenueId: null,
    });
    return VenueSuggestionResponseDto.fromEntity(
      await this.suggestions.save(suggestion),
    );
  }

  async update(
    ownerId: number,
    id: number,
    dto: UpdateVenueSuggestionDto,
  ): Promise<VenueSuggestionResponseDto> {
    requireId(id);
    return this.source.transaction(async (manager) => {
      await lockActor(manager, ownerId);
      const suggestion = await this.lockPending(manager, id, ownerId);
      const changes = venueDetailsPatch(dto);
      if (Object.keys(changes).length) {
        await manager.getRepository(VenueSuggestion).update({ id }, changes);
        Object.assign(suggestion, changes);
        return this.readResponse(manager, id);
      }
      return VenueSuggestionResponseDto.fromEntity(suggestion);
    });
  }

  async remove(ownerId: number, id: number): Promise<void> {
    requireId(id);
    await this.source.transaction(async (manager) => {
      await lockActor(manager, ownerId);
      await this.lockPending(manager, id, ownerId);
      await manager
        .getRepository(VenueSuggestion)
        .delete({ id, submittedById: ownerId });
    });
  }

  async review(
    adminId: number,
    id: number,
    dto: ReviewVenueSuggestionDto,
  ): Promise<VenueSuggestionResponseDto> {
    requireId(id);
    return this.source.transaction(async (manager) => {
      await lockActor(manager, adminId, UserRole.ADMIN);
      const suggestion = await this.lockPending(manager, id);
      let approvedVenueId: number | null = null;
      if (dto.status === SuggestionStatus.APPROVED) {
        const venues = manager.getRepository(Venue);
        const venue = await venues.save(
          venues.create({
            ...newVenueDetails(suggestion),
            ...unconfirmedConditions(),
            isActive: true,
          }),
        );
        approvedVenueId = venue.id;
      }
      await manager.getRepository(VenueSuggestion).update(
        { id },
        {
          status: dto.status,
          reviewedById: adminId,
          reviewedAt: new Date(),
          reviewNote: dto.reviewNote?.trim() ?? null,
          approvedVenueId,
        },
      );
      return this.readResponse(manager, id);
    });
  }

  private async lockPending(
    manager: EntityManager,
    id: number,
    ownerId?: number,
  ): Promise<VenueSuggestion> {
    const suggestion = await manager
      .getRepository(VenueSuggestion)
      .findOne({
        where: ownerId ? { id, submittedById: ownerId } : { id },
        lock: { mode: "pessimistic_write" },
      });
    if (!suggestion) throw new NotFoundException("Suggestion not found");
    if (suggestion.status !== SuggestionStatus.PENDING)
      throw new ConflictException(
        "Only pending suggestions can be changed or reviewed",
      );
    return suggestion;
  }

  private async readResponse(
    manager: EntityManager,
    id: number,
  ): Promise<VenueSuggestionResponseDto> {
    const suggestion = await manager
      .getRepository(VenueSuggestion)
      .findOneBy({ id });
    if (!suggestion) throw new NotFoundException("Suggestion not found");
    return VenueSuggestionResponseDto.fromEntity(suggestion);
  }
}
