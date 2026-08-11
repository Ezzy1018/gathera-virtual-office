import { PlayerState } from "../shared/types";
import { FULL_VOLUME_TILES, SILENCE_TILES } from "../shared/config";
import { distanceInTiles } from "./proximity";
import { zoneAt } from "../game/zones";

export function volumeFor(me: PlayerState, them: PlayerState): number {
  const myZone = zoneAt(me.x, me.y);
  const theirZone = zoneAt(them.x, them.y);

  // Inside shared zone everyone is at 100% volume
  if (myZone !== null && myZone === theirZone) return 1;

  const d = distanceInTiles(me, them);
  if (d <= FULL_VOLUME_TILES) return 1;
  if (d >= SILENCE_TILES) return 0;

  // Cosine curve falloff between FULL_VOLUME_TILES and SILENCE_TILES
  const t = (d - FULL_VOLUME_TILES) / (SILENCE_TILES - FULL_VOLUME_TILES);
  return (Math.cos(t * Math.PI) + 1) / 2;
}
