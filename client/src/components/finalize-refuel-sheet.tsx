import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PersonAvatar } from "./avatar-chip";
import { formatCurrency, formatKm } from "@/lib/format";
import type { Person, Refuel, Trip, PersonBreakdown } from "@shared/schema";
import { Check, Receipt } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  trips: Trip[];
  people: Person[];
}

const CURRENCIES = ["AUD", "USD", "EUR", "GBP", "NZD", "CAD"] as const;

export function FinalizeRefuelSheet({
  open,
  onOpenChange,
  trips,
  people,
}: Props) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [costInput, setCostInput] = useState("");
  const [currency, setCurrency] = useState<string>("AUD");
  const [success, setSuccess] = useState<Refuel | null>(null);

  const totalCost = Number(costInput);
  const valid = Number.isFinite(totalCost) && totalCost > 0;

  const peopleById = useMemo(
    () => new Map(people.map((p) => [p.id, p])),
    [people]
  );

  const preview = useMemo<PersonBreakdown[]>(() => {
    if (trips.length === 0) return [];
    const kmByPerson = new Map<number, number>();
    for (const t of trips) {
      const share = t.distance / t.passengerIds.length;
      for (const pid of t.passengerIds) {
        kmByPerson.set(pid, (kmByPerson.get(pid) ?? 0) + share);
      }
    }
    const totalKm = Array.from(kmByPerson.values()).reduce((a, b) => a + b, 0);
    if (totalKm <= 0) return [];
    const cost = valid ? totalCost : 0;
    return Array.from(kmByPerson.entries())
      .map(([pid, km]) => ({
        personId: pid,
        name: peopleById.get(pid)?.name ?? `Person #${pid}`,
        km,
        amount: (km / totalKm) * cost,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [trips, valid, totalCost, peopleById]);

  const totalKm = preview.reduce((a, b) => a + b.km, 0);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/refuels/finalize", {
        totalCost,
        currency,
      });
      return (await res.json()) as Refuel;
    },
    onSuccess: (refuel) => {
      qc.invalidateQueries({ queryKey: ["/api/trips"] });
      qc.invalidateQueries({ queryKey: ["/api/trips/unsettled"] });
      qc.invalidateQueries({ queryKey: ["/api/refuels"] });
      setSuccess(refuel);
      toast({ title: "Refuel saved" });
    },
    onError: (err: Error) => {
      toast({
        title: "Couldn't finalize",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  function handleOpenChange(v: boolean) {
    if (!v) {
      // reset after close animation
      setTimeout(() => {
        setCostInput("");
        setSuccess(null);
      }, 200);
    }
    onOpenChange(v);
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <div className="mx-auto w-full max-w-md">
          {success ? (
            <div className="space-y-5 pb-4">
              <SheetHeader className="text-center sm:text-center">
                <div className="mx-auto h-12 w-12 rounded-full bg-primary/15 text-primary flex items-center justify-center">
                  <Check className="h-6 w-6" />
                </div>
                <SheetTitle data-testid="text-refuel-success">
                  Refuel split
                </SheetTitle>
                <SheetDescription>
                  {formatCurrency(success.totalCost, success.currency)} across{" "}
                  {success.tripIds.length} trip
                  {success.tripIds.length === 1 ? "" : "s"}.
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-2">
                {success.perPersonBreakdown.map((b) => (
                  <BreakdownRow key={b.personId} b={b} currency={success.currency} />
                ))}
              </div>
              <Button
                className="w-full"
                onClick={() => handleOpenChange(false)}
                data-testid="button-close-success"
              >
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-5 pb-4">
              <SheetHeader>
                <SheetTitle>Finalize refuel</SheetTitle>
                <SheetDescription>
                  Splits {trips.length} trip
                  {trips.length === 1 ? "" : "s"} ({formatKm(totalKm)}) across
                  passengers by km ridden.
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-1.5">
                <Label htmlFor="cost">Total cost</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Receipt className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      id="cost"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      placeholder="80.00"
                      className="pl-9 text-base"
                      value={costInput}
                      onChange={(e) => setCostInput(e.target.value)}
                      data-testid="input-total-cost"
                    />
                  </div>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger
                      className="w-24"
                      data-testid="select-currency"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2 max-h-[40vh] overflow-auto pr-1">
                {preview.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No unsettled trips to split.
                  </p>
                ) : (
                  preview.map((b) => (
                    <BreakdownRow
                      key={b.personId}
                      b={b}
                      currency={currency}
                      faded={!valid}
                    />
                  ))
                )}
              </div>

              <Button
                className="w-full"
                size="lg"
                disabled={!valid || mutation.isPending || preview.length === 0}
                onClick={() => mutation.mutate()}
                data-testid="button-confirm-refuel"
              >
                {mutation.isPending
                  ? "Splitting…"
                  : valid
                  ? `Split ${formatCurrency(totalCost, currency)}`
                  : "Enter a cost"}
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function BreakdownRow({
  b,
  currency,
  faded,
}: {
  b: PersonBreakdown;
  currency: string;
  faded?: boolean;
}) {
  return (
    <div
      data-testid={`row-breakdown-${b.personId}`}
      className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-2.5"
    >
      <PersonAvatar id={b.personId} name={b.name} size="sm" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{b.name}</p>
        <p className="text-xs text-muted-foreground">{formatKm(b.km)}</p>
      </div>
      <p
        className={
          "text-base font-semibold tabular-nums " +
          (faded ? "text-muted-foreground" : "")
        }
        data-testid={`text-amount-${b.personId}`}
      >
        {formatCurrency(b.amount, currency)}
      </p>
    </div>
  );
}
