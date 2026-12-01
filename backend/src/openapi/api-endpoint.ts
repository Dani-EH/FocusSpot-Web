import { applyDecorators } from "@nestjs/common";
import type { Type } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOperation,
  ApiParam,
  ApiResponse,
  getSchemaPath,
} from "@nestjs/swagger";
import type { ApiResponseOptions } from "@nestjs/swagger";

interface EndpointOptions {
  summary: string;
  access?: "Signed in" | "Owner" | "Admin" | "Staff" | "Assigned staff";
  status?: 200 | 201 | 204;
  type?: Type<unknown>;
  schema?: Extract<ApiResponseOptions, { schema: unknown }>["schema"];
  pageOf?: Type<unknown>;
  id?: string;
  errors?: Partial<Record<400 | 401 | 403 | 404 | 409 | 429 | 503, string>>;
}

const errorSchema = {
  type: "object",
  required: ["statusCode", "message"],
  properties: {
    statusCode: { type: "integer" },
    message: {
      oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
    },
    error: { type: "string" },
  },
};

export function ApiEndpoint({
  summary,
  access,
  status = 200,
  type,
  schema,
  pageOf,
  id,
  errors,
}: EndpointOptions) {
  const decorators = [
    ApiOperation({ summary, description: `Access: ${access ?? "Public"}.` }),
  ];
  const failures: EndpointOptions["errors"] = { ...errors };
  if (access) {
    decorators.push(ApiBearerAuth("access-token"));
    failures[401] ??= "Missing, expired or invalid access token.";
    if (access === "Admin" || access === "Staff" || access === "Assigned staff")
      failures[403] ??=
        "This account does not have the required role or venue assignment.";
  }
  if (id) {
    decorators.push(
      ApiParam({
        name: id,
        schema: { type: "integer", minimum: 1, maximum: 2147483647 },
        example: 1,
      }),
    );
    failures[400] ??= "The path ID must be a valid positive integer.";
  }
  if (pageOf) {
    decorators.push(ApiExtraModels(pageOf));
    schema = {
      type: "object",
      required: ["items", "total", "page", "limit"],
      properties: {
        items: { type: "array", items: { $ref: getSchemaPath(pageOf) } },
        total: { type: "integer", minimum: 0 },
        page: { type: "integer", minimum: 1, example: 1 },
        limit: { type: "integer", minimum: 1, maximum: 100, example: 20 },
      },
    };
  }
  decorators.push(
    ApiResponse({
      status,
      description:
        status === 201
          ? "Created."
          : status === 204
            ? "Succeeded with an empty response body."
            : "Succeeded.",
      ...(type ? { type } : {}),
      ...(schema ? { schema } : {}),
    }),
  );
  for (const [status, description] of Object.entries(failures))
    decorators.push(
      ApiResponse({ status: Number(status), description, schema: errorSchema }),
    );
  return applyDecorators(...decorators);
}
