/** The Shop's spec (lib/demos/spec.ts), held to its app as it is read. What Rift AI must know, do, ask and never do is spec.md's; this is who the Shop is for and what each flow can do. */
import SPEC from "@/data/demos/specs/shop.json";
import { holdSpec, type DemoSpec } from "../spec";
import { shopApp } from "./features";

export const shopSpec = SPEC as DemoSpec;
holdSpec(shopApp, shopSpec);
