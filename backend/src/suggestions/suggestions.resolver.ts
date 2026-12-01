import { UseGuards } from "@nestjs/common";
import { Args, Context, Mutation, Query, Resolver } from "@nestjs/graphql";
import type { AuthenticatedRequest } from "../auth/authenticated-request.ts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.ts";
import { CreateVenueSuggestionDto } from "../dtos/suggestions/create-venue-suggestion.dto.ts";
import { ListVenueSuggestionsDto } from "../dtos/suggestions/list-venue-suggestions.dto.ts";
import { UpdateVenueSuggestionDto } from "../dtos/suggestions/update-venue-suggestion.dto.ts";
import { SuggestionsService } from "./suggestions.service.ts";

@Resolver()
@UseGuards(JwtAuthGuard)
export class SuggestionsResolver {
  constructor(private readonly service: SuggestionsService) {}

  @Query("mySuggestions")
  mySuggestions(@Context("req") req: AuthenticatedRequest, @Args("filters") filters: ListVenueSuggestionsDto) {
    return this.service.findAll(filters, req.user.id);
  }

  @Query("mySuggestion")
  mySuggestion(@Context("req") req: AuthenticatedRequest, @Args("id") id: number) {
    return this.service.findOne(id, req.user.id);
  }

  @Mutation("submitSuggestion")
  submitSuggestion(@Context("req") req: AuthenticatedRequest, @Args("input") input: CreateVenueSuggestionDto) {
    return this.service.create(req.user.id, input);
  }

  @Mutation("updateMySuggestion")
  updateMySuggestion(
    @Context("req") req: AuthenticatedRequest,
    @Args("id") id: number,
    @Args("input") input: UpdateVenueSuggestionDto,
  ) {
    return this.service.update(req.user.id, id, input);
  }

  @Mutation("withdrawMySuggestion")
  async withdrawMySuggestion(@Context("req") req: AuthenticatedRequest, @Args("id") id: number) {
    await this.service.remove(req.user.id, id);
    return true;
  }
}
