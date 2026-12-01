import { ApiProperty } from "@nestjs/swagger";

export class BusyTimeSlotDto {
  @ApiProperty({
    type: "integer",
    minimum: 1,
    maximum: 7,
    description: "ISO weekday, starting with Monday.",
  })
  weekday!: number;

  @ApiProperty({
    type: "integer",
    minimum: 0,
    maximum: 23,
    description: "Local hour in the response time zone.",
  })
  hour!: number;

  sampleCount!: number;
  crowdedCount!: number;

  @ApiProperty({
    type: "integer",
    nullable: true,
    minimum: 0,
    maximum: 100,
    description:
      "Percent of reports marked HIGH. Null below the minimum sample count.",
  })
  crowdedPercent!: number | null;
}

export class BusyTimesResponseDto {
  venueId!: number;
  timeZone!: string;
  lookbackDays!: number;
  minimumSamples!: number;
  isDemo!: boolean;
  slots!: BusyTimeSlotDto[];
}
