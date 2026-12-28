/**
 * Whose department a request is for: the demos' shared visitors
 * (lib/demos/app-visitor.ts), under the hospital demo's own cookie.
 */
import { demoVisitors } from "@/lib/demos/app-visitor";

export const { visitorOf, newVisitor, withVisitor, keepVisitor, whoseRequest } = demoVisitors("rift_hospital");
