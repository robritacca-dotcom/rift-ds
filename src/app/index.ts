/**
 * rift-ds/app: an app declared as its features, and everything that follows from
 * that. See define.ts for the whole idea in one example. No dependencies and no
 * React, so a page, a server and a test all import it.
 *
 * Hand-written: src/app has no generated barrel.
 */
export {
  changeFacts,
  defineApp,
  defineEntity,
  defineFeature,
  planChange,
  reverseChanges,
  writeValue,
  type ActionRecord,
  type ActionUndo,
  type AlsoChange,
  type AlsoContext,
  type AppAction,
  type AppDefinition,
  type AppEntity,
  type AppFeature,
  type AppPrompt,
  type ActingPerson,
  type ActionProblem,
  type ChangeAsk,
  type ChangeContext,
  type ChangeFact,
  type ChangePlan,
  type ChangePlanInput,
  type Entity,
  type EntityActionInput,
  type ActionWording,
  type EntityField,
  type EntityInput,
  type RecordChange,
  type RecordValues,
} from './define';
export { checkParamSpec, paramsSchema, validateParams, type ParamKind, type ParamOption, type ParamSpec, type ParamValues, type ParamsOf } from './params';
