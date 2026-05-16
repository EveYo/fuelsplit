import { z } from "zod";

// Request / validation schemas
export const insertPersonSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(40, "Name too long"),
});

export const insertTripSchema = z
  .object({
    odometerBefore: z.number().nonnegative(),
    odometerAfter: z.number().positive(),
    passengerIds: z
      .array(z.number().int().positive())
      .min(1, "At least one passenger required"),
    note: z.string().max(200).optional().nullable(),
  })
  .refine((d) => d.odometerAfter > d.odometerBefore, {
    message: "Odometer after must be greater than odometer before",
    path: ["odometerAfter"],
  });

export const finalizeRefuelSchema = z.object({
  totalCost: z.number().positive(),
  currency: z.string().min(1).default("AUD"),
});

// App-facing types

export type Person = {
  id: number;
  name: string;
  createdAt: number;
};

export type InsertPerson = z.infer<typeof insertPersonSchema>;

export type Trip = {
  id: number;
  odometerBefore: number;
  odometerAfter: number;
  distance: number;
  passengerIds: number[];
  note: string | null;
  settled: boolean;
  refuelId: number | null;
  createdAt: number;
};

export type InsertTrip = z.infer<typeof insertTripSchema>;

export type PersonBreakdown = {
  personId: number;
  name: string;
  km: number;
  amount: number;
};

export type Refuel = {
  id: number;
  totalCost: number;
  currency: string;
  tripIds: number[];
  perPersonBreakdown: PersonBreakdown[];
  createdAt: number;
};

export type FinalizeRefuelInput = z.infer<typeof finalizeRefuelSchema>;
