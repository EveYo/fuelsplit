import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Fuel, Trash2, Car } from "lucide-react";
import type { Person, Trip } from "@shared/schema";
import { PersonAvatar } from "@/components/avatar-chip";
import { LogTripDialog } from "@/components/log-trip-dialog";
import { FinalizeRefuelSheet } from "@/components/finalize-refuel-sheet";
import { apiRequest } from "@/lib/queryClient";
import { formatKm, timeAgo } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

export default function HomePage() {
  const peopleQuery = useQuery<Person[]>({ queryKey: ["/api/people"] });
  const tripsQuery = useQuery<Trip[]>({ queryKey: ["/api/trips/unsettled"] });
  const allTripsQuery = useQuery<Trip[]>({ queryKey: ["/api/trips"] });

  const [logOpen, setLogOpen] = useState(false);
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient();

  const people = peopleQuery.data ?? [];
  const trips = tripsQuery.data ?? [];

  // prefill from most recent trip's odometer_after (settled or not)
  const prefillBefore = useMemo(() => {
    const all = allTripsQuery.data ?? [];
    if (all.length === 0) return undefined;
    // already sorted desc by createdAt
    return all[0].odometerAfter;
  }, [allTripsQuery.data]);

  const totalKm = trips.reduce((a, t) => a + t.distance, 0);
  const peopleById = new Map(people.map((p) => [p.id, p]));

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/trips/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/trips"] });
      qc.invalidateQueries({ queryKey: ["/api/trips/unsettled"] });
    },
    onError: (err: Error) =>
      toast({
        title: "Couldn't delete",
        description: err.message,
        variant: "destructive",
      }),
  });

  return (
    <div className="space-y-5">
      <section>
        <h1 className="text-xl font-semibold tracking-tight">Current tank</h1>
        <p className="text-sm text-muted-foreground">
          Trips since the last refuel.
        </p>
      </section>

      <Card className="overflow-hidden">
        <div className="p-4 flex items-start gap-4">
          <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Fuel className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Unsettled
            </p>
            {tripsQuery.isLoading ? (
              <Skeleton className="h-7 w-32 mt-1" />
            ) : (
              <p
                className="text-xl font-semibold tracking-tight"
                data-testid="text-total-km"
              >
                {formatKm(totalKm)}
              </p>
            )}
            <p
              className="text-xs text-muted-foreground mt-0.5"
              data-testid="text-trip-count"
            >
              {trips.length} trip{trips.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      </Card>

      <Button
        size="lg"
        className="w-full h-12 text-base font-semibold"
        onClick={() => setLogOpen(true)}
        disabled={people.length === 0}
        data-testid="button-log-trip"
      >
        <Plus className="mr-1" /> Log trip
      </Button>

      {people.length === 0 && (
        <p className="text-xs text-center text-muted-foreground">
          Add at least one person on the{" "}
          <Link href="/people" className="text-primary underline">
            People
          </Link>{" "}
          tab to start logging trips.
        </p>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Trips this tank
        </h2>

        {tripsQuery.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : trips.length === 0 ? (
          <Card className="p-6 text-center">
            <Car className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-2 text-sm font-medium">No trips yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Tap "Log trip" after a ride to keep track.
            </p>
          </Card>
        ) : (
          <div className="space-y-2">
            {trips.map((t) => (
              <Card
                key={t.id}
                className="p-3 flex items-center gap-3"
                data-testid={`card-trip-${t.id}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <p
                      className="text-base font-semibold tabular-nums"
                      data-testid={`text-trip-distance-${t.id}`}
                    >
                      {formatKm(t.distance)}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {timeAgo(t.createdAt)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    {t.passengerIds.map((pid) => {
                      const p = peopleById.get(pid);
                      if (!p) return null;
                      return (
                        <span
                          key={pid}
                          className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[11px]"
                        >
                          <PersonAvatar id={p.id} name={p.name} size="sm" className="h-4 w-4 text-[8px]" />
                          {p.name}
                        </span>
                      );
                    })}
                  </div>
                  {t.note && (
                    <p className="mt-1 text-xs text-muted-foreground truncate">
                      {t.note}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => deleteMutation.mutate(t.id)}
                  className="h-9 w-9 rounded-md flex items-center justify-center text-muted-foreground hover-elevate active-elevate-2"
                  aria-label="Delete trip"
                  data-testid={`button-delete-trip-${t.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))}
          </div>
        )}
      </section>

      {trips.length > 0 && (
        <Button
          size="lg"
          variant="outline"
          className="w-full h-12 text-base font-semibold border-accent text-accent-foreground bg-accent hover:bg-accent/90"
          onClick={() => setFinalizeOpen(true)}
          data-testid="button-open-finalize"
        >
          Finalize refuel
        </Button>
      )}

      <LogTripDialog
        open={logOpen}
        onOpenChange={setLogOpen}
        people={people}
        prefillBefore={prefillBefore}
      />
      <FinalizeRefuelSheet
        open={finalizeOpen}
        onOpenChange={setFinalizeOpen}
        trips={trips}
        people={people}
      />
    </div>
  );
}
