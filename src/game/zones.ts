export interface ZoneRect {
  zoneId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

let activeZones: ZoneRect[] = [];

export function loadZonesFromMap(map: Phaser.Tilemaps.Tilemap) {
  activeZones = [];
  const objectLayer = map.getObjectLayer("objects");
  if (!objectLayer) return;

  objectLayer.objects.forEach((obj) => {
    if (obj.name === "zone") {
      let zoneId = "zone";
      if (obj.properties && Array.isArray(obj.properties)) {
        const prop = obj.properties.find((p: any) => p.name === "zoneId");
        if (prop) zoneId = prop.value;
      }
      activeZones.push({
        zoneId,
        x: obj.x || 0,
        y: obj.y || 0,
        width: obj.width || 0,
        height: obj.height || 0,
      });
    }
  });
}

export function zoneAt(x: number, y: number): string | null {
  // Test against avatar's feet offset (y + 12)
  const feetY = y + 12;
  for (const zone of activeZones) {
    if (
      x >= zone.x &&
      x <= zone.x + zone.width &&
      feetY >= zone.y &&
      feetY <= zone.y + zone.height
    ) {
      return zone.zoneId;
    }
  }
  return null;
}
