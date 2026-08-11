import { PlayerState } from "../shared/types";
import { TILE_SIZE, BUBBLE_ENTER_TILES, BUBBLE_EXIT_TILES } from "../shared/config";
import { zoneAt } from "../game/zones";

export function distanceInTiles(a: PlayerState, b: PlayerState): number {
  const dx = (a.x - b.x) / TILE_SIZE;
  const dy = (a.y - b.y) / TILE_SIZE;
  return Math.sqrt(dx * dx + dy * dy);
}

export function shouldConnect(
  me: PlayerState,
  them: PlayerState,
  alreadyConnected: boolean
): boolean {
  // Ghost mode wins over everything
  if (me.ghost || them.ghost) return false;

  const myZone = zoneAt(me.x, me.y);
  const theirZone = zoneAt(them.x, them.y);

  // Zones override distance completely. Privacy rule!
  if (myZone !== null || theirZone !== null) {
    return myZone === theirZone;
  }

  const d = distanceInTiles(me, them);
  // Hysteresis threshold
  const threshold = alreadyConnected ? BUBBLE_EXIT_TILES : BUBBLE_ENTER_TILES;
  return d <= threshold;
}
