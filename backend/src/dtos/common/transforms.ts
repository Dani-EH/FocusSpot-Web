import { Transform } from "class-transformer";

export const Trim = () =>
  Transform(
    ({ value }: { value: unknown }) =>
      typeof value === "string" ? value.trim() : value,
    { toClassOnly: true },
  );

export const NormalizeEmail = () =>
  Transform(
    ({ value }: { value: unknown }) =>
      typeof value === "string" ? value.trim().toLowerCase() : value,
    { toClassOnly: true },
  );

// Unlike Boolean('false'), this preserves the meaning of HTTP query parameters.
export const QueryBoolean = () =>
  Transform(
    ({ value }: { value: unknown }) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return value;
    },
    { toClassOnly: true },
  );

export const QueryNumber = () =>
  Transform(
    ({ value }: { value: unknown }) =>
      typeof value === "string" && value.trim() !== "" ? Number(value) : value,
    { toClassOnly: true },
  );
