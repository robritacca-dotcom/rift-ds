/**
 * Whose Shop a request is for: the demos' shared visitors
 * (lib/demos/app-visitor.ts), under the Shop's own cookie.
 */
import { demoVisitors } from "@/lib/demos/app-visitor";

export const { visitorOf, newVisitor, freshVisitor, visitorCookie, withVisitor, keepVisitor, whoseRequest } = demoVisitors("rift_shop");
