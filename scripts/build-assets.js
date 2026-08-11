import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function crc32(buf) {
  let c = 0xffffffff;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let curr = n;
    for (let k = 0; k < 8; k++) {
      curr = (curr & 1) ? (0xedb88320 ^ (curr >>> 1)) : (curr >>> 1);
    }
    table[n] = curr;
  }
  for (let i = 0; i < buf.length; i++) {
    c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createPng(width, height, getPixelRgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 6;
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const ihdrChunk = Buffer.alloc(8 + 13 + 4);
  ihdrChunk.writeUInt32BE(13, 0);
  ihdrChunk.write('IHDR', 4);
  ihdrData.copy(ihdrChunk, 8);
  const ihdrCrc = crc32(ihdrChunk.subarray(4, 21));
  ihdrChunk.writeUInt32BE(ihdrCrc, 21);

  const lineSize = 1 + width * 4;
  const rawData = Buffer.alloc(height * lineSize);
  for (let y = 0; y < height; y++) {
    const lineOffset = y * lineSize;
    rawData[lineOffset] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixelRgba(x, y);
      const pxOffset = lineOffset + 1 + x * 4;
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idatChunk = Buffer.alloc(8 + compressed.length + 4);
  idatChunk.writeUInt32BE(compressed.length, 0);
  idatChunk.write('IDAT', 4);
  compressed.copy(idatChunk, 8);
  const idatCrcData = Buffer.alloc(4 + compressed.length);
  idatCrcData.write('IDAT', 0);
  compressed.copy(idatCrcData, 4);
  const idatCrc = crc32(idatCrcData);
  idatChunk.writeUInt32BE(idatCrc, 8 + compressed.length);

  const iendChunk = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const assetsDir = path.resolve('public/assets');
fs.mkdirSync(path.join(assetsDir, 'tilesets'), { recursive: true });
fs.mkdirSync(path.join(assetsDir, 'characters'), { recursive: true });
fs.mkdirSync(path.join(assetsDir, 'maps'), { recursive: true });

console.log('Generating anime cozy tileset png...');

// Tileset: 256x256 pixels (8x8 tiles of 32x32)
// Tile 0 (0,0): Vibrant Grass with Flowers (Outdoor Background)
// Tile 1 (32,0): Cozy Warm Oak Wood Floor (Office Main)
// Tile 2 (64,0): Soft Sky Blue Carpet (Lounge)
// Tile 3 (96,0): Emerald Teal Floor (Meeting Room 1)
// Tile 4 (128,0): Warm Cream Tile Floor (Kitchen / Coffee Bar)
// Tile 8 (0,32): Solid Wall Base (Slate Blue)
// Tile 9 (32,32): Solid Wall Top (Light Blue Wooden Trim)
// Tile 10 (64,32): Wooden Office Desk
// Tile 11 (96,32): Cozy Armchair / Sofa
// Tile 12 (128,32): Lush Indoor Potted Plant
// Tile 13 (160,32): Coffee Machine & Bar Counter
// Tile 16 (0,64): Above layer tree canopy / roof trim

const tilesetPng = createPng(256, 256, (x, y) => {
  const tileX = Math.floor(x / 32);
  const tileY = Math.floor(y / 32);
  const tileId = tileY * 8 + tileX;
  const px = x % 32;
  const py = y % 32;
  const isBorder = px === 0 || py === 0 || px === 31 || py === 31;

  if (tileId === 0) { // Grass background
    const pattern = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0);
    // Add tiny flower dots
    if ((px === 10 && py === 12) || (px === 22 && py === 24)) {
      return [254, 240, 138, 255]; // Yellow flower
    }
    if (px === 18 && py === 8) {
      return [244, 114, 182, 255]; // Pink flower
    }
    return pattern ? [134, 239, 172, 255] : [74, 222, 128, 255];
  }
  if (tileId === 1) { // Warm Oak Wood Floor
    const plank = Math.floor(py / 8) % 2 === 0;
    const line = py % 8 === 0 || px % 16 === 0;
    if (line) return [180, 83, 9, 255];
    return plank ? [254, 215, 170, 255] : [253, 186, 116, 255];
  }
  if (tileId === 2) { // Sky Blue Carpet
    const alt = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0);
    return alt ? [186, 230, 253, 255] : [147, 197, 253, 255];
  }
  if (tileId === 3) { // Teal Floor
    return [15, 118, 110, 255];
  }
  if (tileId === 4) { // Cream Tile Floor
    const line = px === 0 || py === 0;
    if (line) return [217, 249, 157, 255];
    return [254, 249, 195, 255];
  }
  if (tileId === 8) { // Wall Base
    return isBorder ? [30, 41, 59, 255] : [51, 65, 85, 255];
  }
  if (tileId === 9) { // Wall Top
    return isBorder ? [2, 132, 199, 255] : [56, 189, 248, 255];
  }
  if (tileId === 10) { // Desk
    return isBorder ? [120, 53, 15, 255] : [217, 119, 6, 255];
  }
  if (tileId === 11) { // Sofa
    return isBorder ? [194, 65, 12, 255] : [251, 146, 60, 255];
  }
  if (tileId === 12) { // Plant
    const dist = Math.sqrt((px - 16) ** 2 + (py - 16) ** 2);
    if (dist <= 13) return [34, 197, 94, 255];
    return [0, 0, 0, 0];
  }
  if (tileId === 13) { // Coffee Machine
    if (py < 16 && px > 8 && px < 24) return [239, 68, 68, 255];
    return [180, 83, 9, 255];
  }

  return [0, 0, 0, 0];
});

fs.writeFileSync(path.join(assetsDir, 'tilesets/office.png'), tilesetPng);

// Generate 6 Character sprite sheets (anime pastel clothing colors)
const charColors = [
  [56, 189, 248],  // Sky Blue
  [244, 114, 182],  // Sakura Pink
  [74, 222, 128],   // Mint Green
  [251, 191, 36],   // Sunflower Yellow
  [192, 132, 252],  // Lavender
  [251, 146, 60],   // Coral Peach
];

charColors.forEach((color, idx) => {
  const charPng = createPng(96, 128, (x, y) => {
    const col = Math.floor(x / 32);
    const row = Math.floor(y / 32);
    const px = x % 32;
    const py = y % 32;

    const cx = 16 + (col === 0 ? -2 : col === 2 ? 2 : 0);
    const cy = 18;
    const distBody = Math.sqrt(((px - cx) / 8) ** 2 + ((py - cy) / 10) ** 2);

    const hx = 16;
    const hy = 9;
    const distHead = Math.sqrt(((px - hx) / 6) ** 2 + ((py - hy) / 6) ** 2);

    if (distHead <= 1.0) {
      return [254, 215, 170, 255];
    }
    if (distBody <= 1.0) {
      return [...color, 255];
    }
    if (py >= 26 && py <= 30 && px >= 8 && px <= 24) {
      return [0, 0, 0, 70];
    }

    return [0, 0, 0, 0];
  });

  fs.writeFileSync(path.join(assetsDir, `characters/char${idx + 1}.png`), charPng);
});

console.log('Generating map JSON office.json with garden background...');

const MAP_W = 50;
const MAP_H = 40;

// Entire ground layer defaults to Grass (gid 1 - 1-based index)
const groundData = new Array(MAP_W * MAP_H).fill(1);
const wallsData = new Array(MAP_W * MAP_H).fill(0);
const aboveData = new Array(MAP_W * MAP_H).fill(0);

// Office structure occupies x: 4..45, y: 4..35
const OFF_X1 = 4;
const OFF_X2 = 45;
const OFF_Y1 = 4;
const OFF_Y2 = 35;

for (let x = OFF_X1; x <= OFF_X2; x++) {
  for (let y = OFF_Y1; y <= OFF_Y2; y++) {
    groundData[y * MAP_W + x] = 2; // Warm Oak Wood Floor
  }
}

// Meeting Room 1 (x: 6..18, y: 6..16) -> Teal floor (gid 4)
for (let x = 6; x <= 18; x++) {
  for (let y = 6; y <= 16; y++) {
    groundData[y * MAP_W + x] = 4;
  }
}

// Coffee Bar / Kitchen (x: 6..20, y: 24..33) -> Cream Tile floor (gid 5)
for (let x = 6; x <= 20; x++) {
  for (let y = 24; y <= 33; y++) {
    groundData[y * MAP_W + x] = 5;
  }
}

// Lounge (x: 30..43, y: 6..16) -> Sky Blue Carpet (gid 3)
for (let x = 30; x <= 43; x++) {
  for (let y = 6; y <= 16; y++) {
    groundData[y * MAP_W + x] = 3;
  }
}

// Walls around Office Perimeter
for (let x = OFF_X1; x <= OFF_X2; x++) {
  wallsData[OFF_Y1 * MAP_W + x] = 9; // Top wall
  wallsData[OFF_Y2 * MAP_W + x] = 9; // Bottom wall
}
for (let y = OFF_Y1; y <= OFF_Y2; y++) {
  wallsData[y * MAP_W + OFF_X1] = 9; // Left wall
  wallsData[y * MAP_W + OFF_X2] = 9; // Right wall
}

// Entrance Doorways (x: 23..26 at OFF_Y2)
for (let x = 23; x <= 26; x++) {
  wallsData[OFF_Y2 * MAP_W + x] = 0;
}

// Internal walls for Meeting Room 1
for (let x = 6; x <= 18; x++) {
  wallsData[16 * MAP_W + x] = 9;
}
for (let y = 6; y <= 16; y++) {
  wallsData[y * MAP_W + 18] = 9;
}
// Meeting Room 1 Doorway at x=12, y=16
wallsData[16 * MAP_W + 12] = 0;

// Internal walls for Kitchen
for (let x = 6; x <= 20; x++) {
  wallsData[24 * MAP_W + x] = 9;
}
for (let y = 24; y <= 33; y++) {
  wallsData[y * MAP_W + 20] = 9;
}
wallsData[24 * MAP_W + 13] = 0; // Kitchen doorway

// Furniture
wallsData[10 * MAP_W + 25] = 11; // Desk
wallsData[10 * MAP_W + 26] = 11;
wallsData[18 * MAP_W + 25] = 11; // Desk
wallsData[18 * MAP_W + 26] = 11;
wallsData[28 * MAP_W + 8] = 14;  // Coffee Machine

const mapJson = {
  compressionlevel: -1,
  height: MAP_H,
  infinite: false,
  layers: [
    {
      data: groundData,
      height: MAP_H,
      id: 1,
      name: "ground",
      opacity: 1,
      type: "tilelayer",
      visible: true,
      width: MAP_W,
      x: 0,
      y: 0
    },
    {
      data: wallsData,
      height: MAP_H,
      id: 2,
      name: "walls",
      opacity: 1,
      type: "tilelayer",
      visible: true,
      width: MAP_W,
      x: 0,
      y: 0
    },
    {
      data: aboveData,
      height: MAP_H,
      id: 3,
      name: "above",
      opacity: 1,
      type: "tilelayer",
      visible: true,
      width: MAP_W,
      x: 0,
      y: 0
    },
    {
      draworder: "topdown",
      id: 4,
      name: "objects",
      objects: [
        {
          height: 0,
          id: 1,
          name: "spawn",
          point: true,
          rotation: 0,
          type: "",
          visible: true,
          width: 0,
          x: 25 * 32,
          y: 20 * 32
        },
        {
          height: 10 * 32,
          id: 2,
          name: "zone",
          properties: [
            {
              name: "zoneId",
              type: "string",
              value: "meeting-room-1"
            }
          ],
          rotation: 0,
          type: "",
          visible: true,
          width: 12 * 32,
          x: 6 * 32,
          y: 6 * 32
        },
        {
          height: 10 * 32,
          id: 3,
          name: "zone",
          properties: [
            {
              name: "zoneId",
              type: "string",
              value: "lounge-cafe"
            }
          ],
          rotation: 0,
          type: "",
          visible: true,
          width: 13 * 32,
          x: 30 * 32,
          y: 6 * 32
        },
        {
          height: 9 * 32,
          id: 4,
          name: "zone",
          properties: [
            {
              name: "zoneId",
              type: "string",
              value: "kitchen-bar"
            }
          ],
          rotation: 0,
          type: "",
          visible: true,
          width: 14 * 32,
          x: 6 * 32,
          y: 24 * 32
        }
      ],
      opacity: 1,
      type: "objectgroup",
      visible: true,
      x: 0,
      y: 0
    }
  ],
  nextlayerid: 5,
  nextobjectid: 5,
  orientation: "orthogonal",
  renderorder: "right-down",
  tiledversion: "1.10.2",
  tileheight: 32,
  tilesets: [
    {
      columns: 8,
      firstgid: 1,
      image: "../tilesets/office.png",
      imageheight: 256,
      imagewidth: 256,
      margin: 0,
      name: "office",
      spacing: 0,
      tilecount: 64,
      tileheight: 32,
      tiles: [
        { id: 8, properties: [{ name: "collides", type: "bool", value: true }] },
        { id: 9, properties: [{ name: "collides", type: "bool", value: true }] },
        { id: 10, properties: [{ name: "collides", type: "bool", value: true }] },
        { id: 11, properties: [{ name: "collides", type: "bool", value: true }] },
        { id: 12, properties: [{ name: "collides", type: "bool", value: true }] },
        { id: 13, properties: [{ name: "collides", type: "bool", value: true }] }
      ],
      tilewidth: 32
    }
  ],
  tilewidth: 32,
  type: "map",
  version: "1.10",
  width: MAP_W
};

fs.writeFileSync(path.join(assetsDir, 'maps/office.json'), JSON.stringify(mapJson, null, 2));
console.log('Anime garden map generated successfully!');
