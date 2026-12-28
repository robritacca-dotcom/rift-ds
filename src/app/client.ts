/**
 * rift-ds/app/client: what a page uses of its app. The hooks read one shared
 * connection to `/api/app`, so nothing has to be wrapped or passed down.
 *
 * Hand-written: src/app has no generated barrel.
 */
export { AppProvider, useApp, useAppChange, useAppChanged, useAppConnection, useAppRecords, type AppProviderProps } from './AppProvider';
export { AppActionButton, type AppActionButtonProps } from './AppActionButton';
export { useAppAction, type AppActionHandle, type UseAppActionOptions } from './useAppAction';
export { pageAt, useAppChatContext, useAppPage } from './useAppPage';
export { ActionForm, type ActionFormProps } from './ActionForm';
export { agentLogo } from './agentLogos';
export { AppLive, type AppLiveProps } from './AppLive';
export { APP_ENDPOINT, AppCallError, connectApp, type AppConnection } from './connection';
export { createAppScript, promptsOf, scriptOf, type AppScriptLine } from './script';
export type { AgentIdentity, AppActionForm, AppActor, AppAgent, AppLogEntry, AppPermissionRow, AppPreview, AppState, NothingToChange } from './server';
