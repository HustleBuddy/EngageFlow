/** Post-call summary types. */
export type PostCallState = {
  readonly sessionId: string;
  readonly duration: string | null;
  readonly status: 'COMPLETED' | 'FAILED' | 'CANCELLED';
};
