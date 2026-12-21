import { readFileSync } from "node:fs";
import { parseMrgHeader, parseMrgTrack } from "../web/levels.js";

const file=readFileSync(new URL("../assets/levels.mrg",import.meta.url));
const buffer=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
const header=parseMrgHeader(buffer);
const first=header.groups[0][0];
const track=parseMrgTrack(buffer,first.pointer);
const rows=[`${track.startX},${track.startY},${track.finishX}`,...track.points.map(([x,y])=>`${x},${y}`)];
const csv=rows.join("\n")+"\n";
if(process.argv.includes("--check")){
 const expected=readFileSync(new URL("./fixtures/original-track-0.csv",import.meta.url),"utf8");
 if(csv!==expected)throw new Error("Original MRG track fixture is stale; regenerate reference/fixtures/original-track-0.csv");
}else process.stdout.write(csv);
