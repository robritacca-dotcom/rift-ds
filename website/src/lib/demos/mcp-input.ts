/**
 * What the demo tools' change arguments may look like on the wire: the zod
 * shapes app/api/mcp/route.ts registers for naming records and giving an
 * action's params. They live here, beside the engine, so the round-trip tests
 * pass every action's arguments through the same gate an agent's go through: a
 * param kind the engine takes and the endpoint refuses fails a test. They hold
 * shape and size only; the engine's validateParams is the check of meaning.
 */

import { z } from "zod";

const paramName = z.string().max(30);
/* A scalar param: an amount, a date, a choice's value or whole minutes. */
const scalar = z.union([z.string().max(40), z.number()]);
/** The most lines a list param may carry on the wire; each action's own maxLines is the real limit. */
export const MAX_WIRE_LINES = 20;

/** An action's params by name: scalars, and lists of lines made of scalars (an invoice's line items). */
export const paramsInput = z.record(paramName, z.union([scalar, z.array(z.record(paramName, scalar)).max(MAX_WIRE_LINES)]));

/** Records by id, or by exact name where an action takes one (a client, a project). */
export const recordIdsInput = z.array(z.string().max(60)).max(200);
