/**
 * An action's params, from the package (rift-ds/app), where the kinds,
 * the validator and the schema live.
 *
 * The demos keep a rule of their own: their store logs an action's params, so a
 * demo action never declares the `text` kind, but for the few the owner allowed
 * and /privacy discloses: a saved report's name, and a customer's name, contact,
 * email and phone (../typed-text.ts). A message is a template picked by id and a line item a service from
 * a list, never words a visitor typed (ai-layer.md's security boundary;
 * params.test.ts holds it).
 */

export { checkParamSpec, paramsSchema, validateParams, type ParamKind, type ParamOption, type ParamSpec, type ParamValues } from "rift-ds/app";
