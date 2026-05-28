/**
 * EngageFlow Jitsi Adapter Package
 *
 * Isolates all Jitsi Meet External API interactions behind a typed adapter.
 * Both customer-widget and agent-dashboard consume this package.
 */

export { JitsiMeetAdapter } from './adapter';
export { EVENT_NORMALIZERS, MONITORED_EVENTS } from './events';
export { useJitsiCall, type UseJitsiCallProps } from './useJitsiCall';
export type {
  JitsiJoinInfo,
  JitsiConfig,
  JitsiAdapterEvent,
  JitsiEventHandler,
  JitsiConnectionQuality,
  JitsiAdapterState,
  JitsiMeetExternalApi,
  JitsiMeetExternalApiOptions,
} from './types';
