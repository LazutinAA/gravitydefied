const MAX_TRACKS = 16384;

function need(view, offset, size, label) {
  if (offset < 0 || offset + size > view.byteLength) {
    throw new Error(`Повреждён архив уровней: ${label} (смещение ${offset})`);
  }
}
function readI32(view, offset) {
  need(view, offset, 4, "int32");
  return view.getInt32(offset, false);
}
function readU8(view, offset) {
  need(view, offset, 1, "byte");
  return view.getUint8(offset);
}

/** Decode the original MRG header (three groups, big-endian pointers, CP1251 names). */
export function parseMrgHeader(buffer) {
  const view = new DataView(buffer);
  const decoder = new TextDecoder("windows-1251");
  let offset = 0;
  const groups = [];
  for (let group = 0; group < 3; group++) {
    const count = readI32(view, offset); offset += 4;
    if (count < 0 || count > MAX_TRACKS) throw new Error("Некорректное число трасс в MRG");
    const tracks = [];
    for (let i = 0; i < count; i++) {
      const pointer = readI32(view, offset); offset += 4;
      if (pointer < 0 || pointer >= view.byteLength) throw new Error("Некорректное смещение трассы в MRG");
      const start = offset;
      while (offset < view.byteLength && offset - start < 40 && readU8(view, offset) !== 0) offset++;
      if (offset >= view.byteLength || offset - start >= 40) throw new Error("Некорректное имя трассы в MRG");
      const name = decoder.decode(new Uint8Array(buffer, start, offset - start)).replaceAll("_", " ");
      offset++;
      tracks.push({ name, pointer, group, index: i });
    }
    groups.push(tracks);
  }
  return { groups, dataOffset: offset };
}

/** Parse one track record using Level.readTrackData()/unpackInt() byte semantics. */
export function parseMrgTrack(buffer, pointer) {
  const view = new DataView(buffer);
  let offset = pointer;
  need(view, offset, 1, "маркер трассы");
  const marker = view.getInt8(offset); offset++;
  if (marker === 50) offset += 20;
  const startX = readI32(view, offset); offset += 4;
  const startY = readI32(view, offset); offset += 4;
  const finishX = readI32(view, offset); offset += 4;
  const finishY = readI32(view, offset); offset += 4;
  need(view, offset, 2, "количество точек");
  const count = view.getInt16(offset, false); offset += 2;
  if (count < 2 || count > 100000) throw new Error("Некорректное количество точек трассы");
  let x = readI32(view, offset); offset += 4;
  let y = readI32(view, offset); offset += 4;
  const points = [[x, y]];
  for (let i = 1; i < count; i++) {
    need(view, offset, 1, "дельта точки");
    const dx = view.getInt8(offset); offset++;
    let stepX, stepY;
    if (dx === -1) {
      x = 0; y = 0;
      stepX = readI32(view, offset); offset += 4;
      stepY = readI32(view, offset); offset += 4;
    } else {
      need(view, offset, 1, "дельта Y");
      stepX = dx; stepY = view.getInt8(offset); offset++;
    }
    x = (x + stepX) | 0;
    y = (y + stepY) | 0;
    points.push([x, y]);
  }
  // Level.unpackInt stores each coordinate as (value << 16) >> 3.
  const packedPoints = [];
  for (const [px, py] of points) {
    // Exact Java expression from Level.unpackInt(): (value << 16) >> 3.
    const point = [(px << 16) >> 3, (py << 16) >> 3];
    // Level.addPoint() ignores duplicate or backwards X coordinates.
    if (packedPoints.length === 0 || packedPoints[packedPoints.length - 1][0] < point[0]) packedPoints.push(point);
  }
  let startIndex = 0, finishIndex = 0;
  for (let i = 0; i < packedPoints.length; i++) {
    if (startIndex === 0 && packedPoints[i][0] > startX) startIndex = i + 1;
    if (finishIndex === 0 && packedPoints[i][0] > finishX) finishIndex = i;
  }
  return { startX, startY, finishX, finishY, points: packedPoints, startIndex, finishIndex, nextOffset: offset };
}

export async function loadMrg(url = "../assets/levels.mrg") {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Не удалось загрузить levels.mrg: HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
  const header = parseMrgHeader(buffer);
  const groups = header.groups.map(group => group.map(meta => ({
    ...meta, ...parseMrgTrack(buffer, meta.pointer)
  })));
  return { groups, byteLength: buffer.byteLength };
}
