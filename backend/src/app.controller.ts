import { Controller, Get } from "@nestjs/common";

import { ApiTags } from "@nestjs/swagger";
import { ApiEndpoint } from "./openapi/api-endpoint.ts";

@ApiTags("Health")
@Controller("health")
export class AppController {
  @Get()
  @ApiEndpoint({
    summary: "Check API health",
    schema: {
      type: "object",
      required: ["status", "application"],
      properties: {
        status: { type: "string", example: "ok" },
        application: { type: "string", example: "FocusSpot" },
      },
    },
  })
  health() {
    return { status: "ok", application: "FocusSpot" };
  }
}
