import type { Player } from "@/types/database";

export interface RosterRegistration {
  id: string;
  jersey_number: number | null;
  players: Pick<Player, "id" | "full_name"> & Partial<Pick<Player, "preferred_position">>;
}
