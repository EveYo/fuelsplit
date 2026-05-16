import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { PersonAvatar } from "./avatar-chip";
import { insertTripSchema, type Person } from "@shared/schema";
import { formatKm } from "@/lib/format";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  people: Person[];
  prefillBefore?: number;
}

type FormValues = {
  odometerBefore: number | "";
  odometerAfter: number | "";
  passengerIds: number[];
  note?: string;
};

export function LogTripDialog({
  open,
  onOpenChange,
  people,
  prefillBefore,
}: Props) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(
      insertTripSchema as unknown as Parameters<typeof zodResolver>[0]
    ),
    defaultValues: {
      odometerBefore: prefillBefore ?? "",
      odometerAfter: "",
      passengerIds: [],
      note: "",
    },
    mode: "onChange",
  });

  useEffect(() => {
    if (open) {
      form.reset({
        odometerBefore: prefillBefore ?? "",
        odometerAfter: "",
        passengerIds: [],
        note: "",
      });
    }
  }, [open, prefillBefore]);

  const before = Number(form.watch("odometerBefore"));
  const after = Number(form.watch("odometerAfter"));
  const passengerIds = form.watch("passengerIds");
  const distance =
    Number.isFinite(before) && Number.isFinite(after) && after > before
      ? after - before
      : 0;

  const mutation = useMutation({
    mutationFn: async (v: FormValues) => {
      const res = await apiRequest("POST", "/api/trips", {
        odometerBefore: Number(v.odometerBefore),
        odometerAfter: Number(v.odometerAfter),
        passengerIds: v.passengerIds,
        note: v.note?.trim() || null,
      });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/trips"] });
      qc.invalidateQueries({ queryKey: ["/api/trips/unsettled"] });
      toast({ title: "Trip logged" });
      onOpenChange(false);
    },
    onError: (err: Error) => {
      toast({
        title: "Couldn't log trip",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  function togglePassenger(id: number, checked: boolean) {
    const next = checked
      ? [...passengerIds, id]
      : passengerIds.filter((x) => x !== id);
    form.setValue("passengerIds", next, { shouldValidate: true });
  }

  const canSubmit =
    Number.isFinite(before) &&
    Number.isFinite(after) &&
    after > before &&
    passengerIds.length > 0 &&
    !mutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Log a trip</DialogTitle>
          <DialogDescription>
            Record an odometer reading before and after, plus who was in the
            car.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
          className="space-y-5"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="odoBefore">Odometer before (km)</Label>
              <Input
                id="odoBefore"
                type="number"
                inputMode="decimal"
                step="0.1"
                placeholder="12 340"
                data-testid="input-odometer-before"
                {...form.register("odometerBefore", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="odoAfter">Odometer after (km)</Label>
              <Input
                id="odoAfter"
                type="number"
                inputMode="decimal"
                step="0.1"
                placeholder="12 358"
                data-testid="input-odometer-after"
                {...form.register("odometerAfter", { valueAsNumber: true })}
              />
            </div>
          </div>

          <div
            className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm"
            data-testid="text-distance-preview"
          >
            <span className="text-muted-foreground">Distance: </span>
            <span className="font-semibold">
              {distance > 0 ? formatKm(distance) : "—"}
            </span>
          </div>

          <div className="space-y-2">
            <Label>Passengers</Label>
            {people.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Add people first on the People tab.
              </p>
            ) : (
              <div className="space-y-1">
                {people.map((p) => {
                  const checked = passengerIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex items-center gap-3 rounded-md p-2 cursor-pointer hover-elevate"
                      data-testid={`checkbox-passenger-${p.id}`}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) =>
                          togglePassenger(p.id, Boolean(v))
                        }
                      />
                      <PersonAvatar id={p.id} name={p.name} size="sm" />
                      <span className="text-sm font-medium">{p.name}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="note">Note (optional)</Label>
            <Input
              id="note"
              placeholder="Airport run"
              data-testid="input-note"
              {...form.register("note")}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              data-testid="button-cancel-trip"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!canSubmit}
              data-testid="button-submit-trip"
            >
              {mutation.isPending ? "Saving…" : "Save trip"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
