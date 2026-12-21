import { readFileSync } from "node:fs";
import { parseMrgHeader, parseMrgTrack } from "../web/levels.js";

const file=readFileSync(new URL("../assets/levels.mrg",import.meta.url));
const buffer=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
const header=parseMrgHeader(buffer);
const first=header.groups[0][0];
const track=parseMrgTrack(buffer,first.pointer);
const rows=[`${track.startX},${track.startY},${track.finishX}`,...track.points.map(([x,y])=>`${x},${y}`)];
process.stdout.write(rows.join("\n")+"\n");
