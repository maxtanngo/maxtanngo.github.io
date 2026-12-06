import { readFileSync } from "node:fs";
import { MAX_BYTES, validSnapshot } from "../hoc-tap/san-hoc-bong/model.mjs";

const body = readFileSync(process.argv[2]);
if (body.length > MAX_BYTES || !validSnapshot(JSON.parse(body))) {
  throw new Error("Public scholarship snapshot failed validation");
}
