import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PersonAvatar } from "@/components/avatar-chip";
import { Users, Plus } from "lucide-react";
import type { Person } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function PeoplePage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const peopleQuery = useQuery<Person[]>({ queryKey: ["/api/people"] });
  const [name, setName] = useState("");

  const addMutation = useMutation({
    mutationFn: async (n: string) => {
      const res = await apiRequest("POST", "/api/people", { name: n });
      return res.json();
    },
    onSuccess: () => {
      setName("");
      qc.invalidateQueries({ queryKey: ["/api/people"] });
    },
    onError: (err: Error) =>
      toast({
        title: "Couldn't add person",
        description: err.message,
        variant: "destructive",
      }),
  });

  const people = peopleQuery.data ?? [];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    addMutation.mutate(trimmed);
  }

  return (
    <div className="space-y-5">
      <section>
        <h1 className="text-xl font-semibold tracking-tight">People</h1>
        <p className="text-sm text-muted-foreground">
          Everyone who might ride along.
        </p>
      </section>

      <form onSubmit={submit} className="flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a name…"
          maxLength={40}
          data-testid="input-person-name"
        />
        <Button
          type="submit"
          disabled={!name.trim() || addMutation.isPending}
          data-testid="button-add-person"
        >
          <Plus className="mr-1 h-4 w-4" />
          Add
        </Button>
      </form>

      {peopleQuery.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : people.length === 0 ? (
        <Card className="p-8 text-center">
          <Users className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">No one here yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Add the people who share the car.
          </p>
        </Card>
      ) : (
        <div className="space-y-2">
          {people.map((p) => (
            <Card
              key={p.id}
              className="p-3 flex items-center gap-3"
              data-testid={`card-person-${p.id}`}
            >
              <PersonAvatar id={p.id} name={p.name} size="md" />
              <p
                className="flex-1 min-w-0 truncate text-base font-medium"
                data-testid={`text-person-name-${p.id}`}
              >
                {p.name}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
