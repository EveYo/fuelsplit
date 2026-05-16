import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronDown, History as HistoryIcon } from "lucide-react";
import type { Refuel, Trip } from "@shared/schema";
import { PersonAvatar } from "@/components/avatar-chip";
import { formatCurrency, formatDate, formatKm } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function HistoryPage() {
  const refuelsQuery = useQuery<Refuel[]>({ queryKey: ["/api/refuels"] });
  const tripsQuery = useQuery<Trip[]>({ queryKey: ["/api/trips"] });
  const [open, setOpen] = useState<Record<number, boolean>>({});

  const refuels = refuelsQuery.data ?? [];
  const tripsById = new Map((tripsQuery.data ?? []).map((t) => [t.id, t]));

  return (
    <div className="space-y-5">
      <section>
        <h1 className="text-xl font-semibold tracking-tight">History</h1>
        <p className="text-sm text-muted-foreground">
          Past refuels and how the cost was split.
        </p>
      </section>

      {refuelsQuery.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : refuels.length === 0 ? (
        <Card className="p-8 text-center">
          <HistoryIcon className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">No refuels yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Finalize a refuel on the Tank tab and it'll show up here.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {refuels.map((r) => {
            const expanded = open[r.id] ?? false;
            return (
              <Card
                key={r.id}
                className="overflow-hidden"
                data-testid={`card-refuel-${r.id}`}
              >
                <button
                  className="w-full text-left p-4 hover-elevate active-elevate-2"
                  onClick={() =>
                    setOpen((s) => ({ ...s, [r.id]: !s[r.id] }))
                  }
                  data-testid={`button-expand-refuel-${r.id}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        {formatDate(r.createdAt)}
                      </p>
                      <p
                        className="text-xl font-semibold tracking-tight"
                        data-testid={`text-refuel-total-${r.id}`}
                      >
                        {formatCurrency(r.totalCost, r.currency)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {r.tripIds.length} trip
                        {r.tripIds.length === 1 ? "" : "s"} ·{" "}
                        {r.perPersonBreakdown.length} {" "}
                        {r.perPersonBreakdown.length === 1
                          ? "person"
                          : "people"}
                      </p>
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-5 w-5 text-muted-foreground shrink-0 transition-transform",
                        expanded && "rotate-180"
                      )}
                    />
                  </div>

                  <div className="mt-3 space-y-1.5">
                    {r.perPersonBreakdown.map((b) => (
                      <div
                        key={b.personId}
                        className="flex items-center gap-3"
                      >
                        <PersonAvatar
                          id={b.personId}
                          name={b.name}
                          size="sm"
                        />
                        <span className="flex-1 text-sm truncate">{b.name}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {formatKm(b.km)}
                        </span>
                        <span
                          className="text-sm font-semibold tabular-nums w-20 text-right"
                          data-testid={`text-history-amount-${r.id}-${b.personId}`}
                        >
                          {formatCurrency(b.amount, r.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </button>

                {expanded && (
                  <div
                    className="border-t border-border bg-muted/30 p-4 space-y-2"
                    data-testid={`details-refuel-${r.id}`}
                  >
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      Trips included
                    </p>
                    {r.tripIds.map((tid) => {
                      const t = tripsById.get(tid);
                      if (!t) {
                        return (
                          <div
                            key={tid}
                            className="text-xs text-muted-foreground"
                          >
                            Trip #{tid}
                          </div>
                        );
                      }
                      return (
                        <div
                          key={tid}
                          className="flex items-baseline justify-between gap-3 text-sm"
                        >
                          <span className="tabular-nums font-medium">
                            {formatKm(t.distance)}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {t.note || "—"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {t.passengerIds.length}p
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
