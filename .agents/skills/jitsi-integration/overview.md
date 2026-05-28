# Skill: jitsi-integration

Use this skill for Jitsi room lifecycle, Jitsi Meet embedding, JWT generation, Jibri recording, and Jitsi event handling.

## Purpose

Keep media infrastructure separate from business session state while preserving secure room access and observable recording flow.

## Testing Guidance

Mock Jitsi SDK/IFrame on frontend and Jitsi/Jibri APIs on backend. Test room/JWT authorization and callback normalization.

## Observability Guidance

Track room creation latency, join failures, callback failures, recording start/stop, and recording completion.

## Security Guidance

Only Jitsi Control Service generates room names and JWTs.

