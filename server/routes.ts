import type { Express, Request, Response } from "express";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { storage } from "./storage";
import {
  insertPersonSchema,
  insertTripSchema,
  finalizeRefuelSchema,
  type PersonBreakdown,
} from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // PEOPLE
  app.get("/api/people", async (_req, res) => {
    const list = await storage.listPeople();
    res.json(list);
  });

  app.post("/api/people", async (req: Request, res: Response) => {
    const parsed = insertPersonSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ message: parsed.error.errors[0]?.message ?? "Invalid input" });
    }
    const existing = await storage.getPersonByName(parsed.data.name);
    if (existing) {
      return res.status(409).json({ message: "Name already exists" });
    }
    const person = await storage.createPerson(parsed.data);
    res.status(201).json(person);
  });

  // TRIPS
  app.get("/api/trips", async (_req, res) => {
    res.json(await storage.listTrips());
  });

  app.get("/api/trips/unsettled", async (_req, res) => {
    res.json(await storage.listUnsettledTrips());
  });

  app.post("/api/trips", async (req, res) => {
    const parsed = insertTripSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ message: parsed.error.errors[0]?.message ?? "Invalid input" });
    }
    // Validate passenger ids exist
    const peopleList = await storage.listPeople();
    const validIds = new Set(peopleList.map((p) => p.id));
    if (!parsed.data.passengerIds.every((id) => validIds.has(id))) {
      return res.status(400).json({ message: "Unknown passenger" });
    }
    const trip = await storage.createTrip(parsed.data);
    res.status(201).json(trip);
  });

  app.delete("/api/trips/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ message: "Invalid id" });
    }
    const trip = await storage.getTrip(id);
    if (!trip) return res.status(404).json({ message: "Not found" });
    if (trip.settled)
      return res.status(409).json({ message: "Cannot delete a settled trip" });
    await storage.deleteTrip(id);
    res.status(204).end();
  });

  // REFUELS
  app.get("/api/refuels", async (_req, res) => {
    res.json(await storage.listRefuels());
  });

  app.post("/api/refuels/finalize", async (req, res) => {
    const parsed = finalizeRefuelSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ message: parsed.error.errors[0]?.message ?? "Invalid input" });
    }
    const trips = await storage.listUnsettledTrips();
    if (trips.length === 0) {
      return res
        .status(400)
        .json({ message: "No unsettled trips to finalize" });
    }
    const peopleList = await storage.listPeople();
    const nameById = new Map(peopleList.map((p) => [p.id, p.name]));

    // Compute per-person km from per-trip equal splits
    const kmByPerson = new Map<number, number>();
    for (const t of trips) {
      const share = t.distance / t.passengerIds.length;
      for (const pid of t.passengerIds) {
        kmByPerson.set(pid, (kmByPerson.get(pid) ?? 0) + share);
      }
    }
    const totalKm = Array.from(kmByPerson.values()).reduce((a, b) => a + b, 0);
    if (totalKm <= 0) {
      return res.status(400).json({ message: "Total distance is zero" });
    }
    const breakdown: PersonBreakdown[] = Array.from(kmByPerson.entries()).map(
      ([personId, km]) => ({
        personId,
        name: nameById.get(personId) ?? `Person #${personId}`,
        km,
        amount: (km / totalKm) * parsed.data.totalCost,
      })
    );
    // Sort by amount descending
    breakdown.sort((a, b) => b.amount - a.amount);

    const refuel = await storage.createRefuel({
      totalCost: parsed.data.totalCost,
      currency: parsed.data.currency,
      tripIds: trips.map((t) => t.id),
      perPersonBreakdown: breakdown,
    });
    await storage.markTripsSettled(
      trips.map((t) => t.id),
      refuel.id
    );
    res.status(201).json(refuel);
  });

  return httpServer;
}
