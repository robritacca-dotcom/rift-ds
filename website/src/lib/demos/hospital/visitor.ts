/** Whose department a request is for: the demos' shared visitor cookie (lib/demos/visitorCookie.ts) under this demo's own name. */
import { visitorCookie } from "@/lib/demos/visitorCookie";

export const { visitorOf, newVisitor, withVisitor, keepVisitor, whoseRequest } = visitorCookie("rift_hospital");
