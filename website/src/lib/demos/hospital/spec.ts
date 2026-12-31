/** The Hospital demo's spec (lib/demos/spec.ts), held to its app as it is read. */
import SPEC from "@/data/demos/specs/hospital.json";
import { holdSpec, type DemoSpec } from "../spec";
import { hospitalApp } from "./features";

export const hospitalSpec = SPEC as DemoSpec;
holdSpec(hospitalApp, hospitalSpec);
