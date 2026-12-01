import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { isId } from "../common/persistence.ts";
import { ILike } from "typeorm";
import type { FindOptionsWhere, Repository } from "typeorm";
import type { CreateVenueDto } from "../dtos/venues/create-venue.dto.ts";
import type { UpdateVenueDto } from "../dtos/venues/update-venue.dto.ts";
import type { ListVenuesDto } from "../dtos/venues/list-venues.dto.ts";
import type { BusyTimesResponseDto } from "../dtos/venues/busy-times-response.dto.ts";
import {
  VenueListResponseDto,
  VenueResponseDto,
} from "../dtos/venues/venue-response.dto.ts";
import { Venue } from "../entities/Venue.ts";
import { VenueType } from "../entities/enums.ts";
import {
  BUSY_TIMES_DEMO_DATABASE,
  BUSY_TIMES_LOOKBACK_DAYS,
  BUSY_TIMES_MIN_REPORTS,
  BUSY_TIMES_SIMULATED_NOTE,
  BUSY_TIMES_SQL,
  BUSY_TIMES_TIME_ZONE,
} from "./busy-times.ts";
import type { BusyTimeSlot } from "./busy-times.ts";

@Injectable()
export class VenuesService {
  constructor(
    @InjectRepository(Venue) private readonly venues: Repository<Venue>,
  ) {}

  async findAll(
    query: ListVenuesDto,
    includeInactive = false,
  ): Promise<VenueListResponseDto> {
    const where: FindOptionsWhere<Venue> = {};
    if (!includeInactive) where.isActive = true;
    if (query.search)
      where.name = ILike(`%${this.escapePattern(query.search.trim())}%`);
    if (query.city) where.city = ILike(this.escapePattern(query.city.trim()));
    if (query.type !== undefined) where.type = query.type;
    if (query.noiseLevel !== undefined) where.noiseLevel = query.noiseLevel;
    if (query.crowdingLevel !== undefined)
      where.crowdingLevel = query.crowdingLevel;
    if (query.availability !== undefined)
      where.availability = query.availability;
    if (query.hasWifi !== undefined) where.hasWifi = query.hasWifi;
    if (query.hasPowerOutlets !== undefined)
      where.hasPowerOutlets = query.hasPowerOutlets;

    const [venues, total] = await this.venues.findAndCount({
      where,
      order: { name: "ASC", id: "ASC" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return Object.assign(new VenueListResponseDto(), {
      items: venues.map((venue) => VenueResponseDto.fromEntity(venue)),
      total,
      page: query.page,
      limit: query.limit,
    });
  }

  async findOne(id: number): Promise<VenueResponseDto> {
    this.requireVenueId(id);
    const venue = await this.venues.findOneBy({ id, isActive: true });
    if (!venue) throw new NotFoundException("Venue not found");
    return VenueResponseDto.fromEntity(venue);
  }

  async getBusyTimes(id: number): Promise<BusyTimesResponseDto> {
    this.requireVenueId(id);
    if (!(await this.venues.existsBy({ id, isActive: true }))) {
      throw new NotFoundException("Venue not found");
    }
    const rows: BusyTimeSlot[] = await this.venues.query(BUSY_TIMES_SQL, [
      id,
      BUSY_TIMES_TIME_ZONE,
      BUSY_TIMES_LOOKBACK_DAYS,
      BUSY_TIMES_SIMULATED_NOTE,
    ]);
    return {
      venueId: id,
      timeZone: BUSY_TIMES_TIME_ZONE,
      lookbackDays: BUSY_TIMES_LOOKBACK_DAYS,
      minimumSamples: BUSY_TIMES_MIN_REPORTS,
      isDemo:
        rows[0]?.isDemo ??
        this.venues.manager.connection.options.database ===
          BUSY_TIMES_DEMO_DATABASE,
      slots: rows.map(({ isDemo: _isDemo, ...row }) => ({
        ...row,
        crowdedPercent:
          row.sampleCount >= BUSY_TIMES_MIN_REPORTS
            ? Math.round((100 * row.crowdedCount) / row.sampleCount)
            : null,
      })),
    };
  }

  // The controller requires ADMIN. Only explicitly permitted fields are copied.
  async create(dto: CreateVenueDto): Promise<VenueResponseDto> {
    const venue = this.venues.create({
      name: dto.name.trim(),
      type: dto.type ?? VenueType.OTHER,
      description: dto.description?.trim() ?? null,
      address: dto.address.trim(),
      city: dto.city.trim(),
      hasWifi: dto.hasWifi ?? false,
      hasPowerOutlets: dto.hasPowerOutlets ?? false,
      imageUrl: dto.imageUrl?.trim() ?? null,
      isActive: dto.isActive ?? true,
      noiseLevel: null,
      crowdingLevel: null,
      availability: null,
      notes: null,
      confirmedById: null,
      confirmedAt: null,
    });
    return VenueResponseDto.fromEntity(await this.venues.save(venue));
  }

  // Patch details only; condition confirmation fields are never changed here.
  async update(id: number, dto: UpdateVenueDto): Promise<VenueResponseDto> {
    this.requireVenueId(id);
    const changes: Partial<
      Pick<
        Venue,
        | "name"
        | "type"
        | "description"
        | "address"
        | "city"
        | "hasWifi"
        | "hasPowerOutlets"
        | "imageUrl"
        | "isActive"
      >
    > = {};
    if (dto.name !== undefined) changes.name = dto.name.trim();
    if (dto.type !== undefined) changes.type = dto.type;
    if (dto.description !== undefined)
      changes.description = dto.description?.trim() ?? null;
    if (dto.address !== undefined) changes.address = dto.address.trim();
    if (dto.city !== undefined) changes.city = dto.city.trim();
    if (dto.hasWifi !== undefined) changes.hasWifi = dto.hasWifi;
    if (dto.hasPowerOutlets !== undefined)
      changes.hasPowerOutlets = dto.hasPowerOutlets;
    if (dto.imageUrl !== undefined)
      changes.imageUrl = dto.imageUrl?.trim() ?? null;
    if (dto.isActive !== undefined) changes.isActive = dto.isActive;

    if (Object.keys(changes).length > 0) {
      const result = await this.venues.update({ id }, changes);
      if (result.affected === 0) throw new NotFoundException("Venue not found");
    }
    // Admins can edit, hide and reactivate inactive venues by ID.
    const venue = await this.venues.findOneBy({ id });
    if (!venue) throw new NotFoundException("Venue not found");
    return VenueResponseDto.fromEntity(venue);
  }

  private requireVenueId(id: number): void {
    if (!isId(id)) throw new BadRequestException("Invalid venue ID");
  }

  private escapePattern(value: string): string {
    return value.replace(/[\\%_]/g, (character) => `\\${character}`);
  }
}
