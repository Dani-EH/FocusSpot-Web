import {
  Body,
  Controller,
  Param,
  ParseIntPipe,
  Patch,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/authenticated-request.ts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.ts";
import { Roles } from "../auth/roles.decorator.ts";
import { RolesGuard } from "../auth/roles.guard.ts";
import { UserRole } from "../entities/enums.ts";
import { UpdateVenueConditionsDto } from "../dtos/conditions/update-venue-conditions.dto.ts";
import { ConditionsService } from "./conditions.service.ts";

import { ApiTags } from "@nestjs/swagger";
import { ApiEndpoint } from "../openapi/api-endpoint.ts";
import { VenueConditionsResponseDto } from "../dtos/conditions/venue-conditions-response.dto.ts";

@ApiTags("Venue conditions")
@Controller("venues")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.STAFF)
export class ConditionsController {
  constructor(private readonly conditions: ConditionsService) {}
  @Patch(":id/conditions")
  @ApiEndpoint({
    summary: "Confirm a venue’s current conditions",
    access: "Assigned staff",
    type: VenueConditionsResponseDto,
    id: "id",
    errors: {
      400: "Invalid venue ID or condition fields.",
      404: "Venue is hidden or missing.",
    },
  })
  update(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: UpdateVenueConditionsDto,
  ) {
    return this.conditions.update(request.user.id, id, dto);
  }
}
