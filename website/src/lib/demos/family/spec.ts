/** The Family demo's spec (lib/demos/spec.ts), held to its app as it is read. */
import SPEC from "@/data/demos/specs/family.json";
import { holdSpec, type DemoSpec } from "../spec";
import { familyApp } from "./features";

export const familySpec = SPEC as DemoSpec;
holdSpec(familyApp, familySpec);
