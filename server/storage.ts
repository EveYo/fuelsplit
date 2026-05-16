import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import WebSocket from "ws";
import type {
  Person,
  InsertPerson,
  Trip,
  InsertTrip,
  Refuel,
  PersonBreakdown,
} from "@shared/schema";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_KEY ||
  process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error(
    "Missing SUPABASE_URL or SUPABASE_KEY/SUPABASE_ANON_KEY env vars. " +
      "Set them in .env so the server can connect to Supabase."
  );
}

const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false },
  realtime: { transport: WebSocket as any },
});

type PersonRow = { id: number; name: string; created_at: number };
type TripRow = {
  id: number;
  odometer_before: number;
  odometer_after: number;
  passenger_ids: number[];
  note: string | null;
  settled: boolean;
  refuel_id: number | null;
  created_at: number;
};
type RefuelRow = {
  id: number;
  total_cost: number;
  currency: string;
  trip_ids: number[];
  per_person_breakdown: PersonBreakdown[];
  created_at: number;
};

function rowToTrip(r: TripRow): Trip {
  return {
    id: Number(r.id),
    odometerBefore: Number(r.odometer_before),
    odometerAfter: Number(r.odometer_after),
    distance: Number(r.odometer_after) - Number(r.odometer_before),
    passengerIds: (r.passenger_ids ?? []).map((n) => Number(n)),
    note: r.note ?? null,
    settled: !!r.settled,
    refuelId: r.refuel_id == null ? null : Number(r.refuel_id),
    createdAt: Number(r.created_at),
  };
}

function rowToRefuel(r: RefuelRow): Refuel {
  return {
    id: Number(r.id),
    totalCost: Number(r.total_cost),
    currency: r.currency,
    tripIds: (r.trip_ids ?? []).map((n) => Number(n)),
    perPersonBreakdown: r.per_person_breakdown ?? [],
    createdAt: Number(r.created_at),
  };
}

function rowToPerson(r: PersonRow): Person {
  return {
    id: Number(r.id),
    name: r.name,
    createdAt: Number(r.created_at),
  };
}

function throwIf(err: { message: string } | null) {
  if (err) throw new Error(err.message);
}

export interface IStorage {
  listPeople(): Promise<Person[]>;
  createPerson(p: InsertPerson): Promise<Person>;
  getPersonByName(name: string): Promise<Person | undefined>;

  listTrips(): Promise<Trip[]>;
  listUnsettledTrips(): Promise<Trip[]>;
  createTrip(t: InsertTrip): Promise<Trip>;
  deleteTrip(id: number): Promise<void>;
  getTrip(id: number): Promise<Trip | undefined>;

  listRefuels(): Promise<Refuel[]>;
  createRefuel(args: {
    totalCost: number;
    currency: string;
    tripIds: number[];
    perPersonBreakdown: PersonBreakdown[];
  }): Promise<Refuel>;
  markTripsSettled(tripIds: number[], refuelId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async listPeople(): Promise<Person[]> {
    const { data, error } = await supabase
      .from("people")
      .select("*")
      .order("created_at", { ascending: true });
    throwIf(error);
    return (data as PersonRow[]).map(rowToPerson);
  }

  async createPerson(p: InsertPerson): Promise<Person> {
    const { data, error } = await supabase
      .from("people")
      .insert({ name: p.name, created_at: Date.now() })
      .select()
      .single();
    throwIf(error);
    return rowToPerson(data as PersonRow);
  }

  async getPersonByName(name: string): Promise<Person | undefined> {
    const { data, error } = await supabase
      .from("people")
      .select("*")
      .eq("name", name)
      .maybeSingle();
    throwIf(error);
    return data ? rowToPerson(data as PersonRow) : undefined;
  }

  async listTrips(): Promise<Trip[]> {
    const { data, error } = await supabase
      .from("trips")
      .select("*")
      .order("created_at", { ascending: false });
    throwIf(error);
    return (data as TripRow[]).map(rowToTrip);
  }

  async listUnsettledTrips(): Promise<Trip[]> {
    const { data, error } = await supabase
      .from("trips")
      .select("*")
      .eq("settled", false)
      .order("created_at", { ascending: false });
    throwIf(error);
    return (data as TripRow[]).map(rowToTrip);
  }

  async createTrip(t: InsertTrip): Promise<Trip> {
    const { data, error } = await supabase
      .from("trips")
      .insert({
        odometer_before: t.odometerBefore,
        odometer_after: t.odometerAfter,
        passenger_ids: t.passengerIds,
        note: t.note ?? null,
        settled: false,
        refuel_id: null,
        created_at: Date.now(),
      })
      .select()
      .single();
    throwIf(error);
    return rowToTrip(data as TripRow);
  }

  async deleteTrip(id: number): Promise<void> {
    const { error } = await supabase
      .from("trips")
      .delete()
      .eq("id", id)
      .eq("settled", false);
    throwIf(error);
  }

  async getTrip(id: number): Promise<Trip | undefined> {
    const { data, error } = await supabase
      .from("trips")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIf(error);
    return data ? rowToTrip(data as TripRow) : undefined;
  }

  async listRefuels(): Promise<Refuel[]> {
    const { data, error } = await supabase
      .from("refuels")
      .select("*")
      .order("created_at", { ascending: false });
    throwIf(error);
    return (data as RefuelRow[]).map(rowToRefuel);
  }

  async createRefuel(args: {
    totalCost: number;
    currency: string;
    tripIds: number[];
    perPersonBreakdown: PersonBreakdown[];
  }): Promise<Refuel> {
    const { data, error } = await supabase
      .from("refuels")
      .insert({
        total_cost: args.totalCost,
        currency: args.currency,
        trip_ids: args.tripIds,
        per_person_breakdown: args.perPersonBreakdown,
        created_at: Date.now(),
      })
      .select()
      .single();
    throwIf(error);
    return rowToRefuel(data as RefuelRow);
  }

  async markTripsSettled(tripIds: number[], refuelId: number): Promise<void> {
    if (tripIds.length === 0) return;
    const { error } = await supabase
      .from("trips")
      .update({ settled: true, refuel_id: refuelId })
      .in("id", tripIds);
    throwIf(error);
  }
}

export const storage = new DatabaseStorage();
