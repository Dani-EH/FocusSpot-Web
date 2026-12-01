import { Args, Query, Resolver } from "@nestjs/graphql";
import { ListVenuesDto } from "../dtos/venues/list-venues.dto.ts";
import { VenuesService } from "./venues.service.ts";

@Resolver()
export class VenuesResolver {
  constructor(private readonly venuesService: VenuesService) {}

  @Query("venues")
  venues(@Args("filters") filters: ListVenuesDto) {
    return this.venuesService.findAll(filters);
  }

  @Query("venue")
  venue(@Args("id") id: number) {
    return this.venuesService.findOne(id);
  }

  @Query("busyTimes")
  busyTimes(@Args("venueId") venueId: number) {
    return this.venuesService.getBusyTimes(venueId);
  }
}
