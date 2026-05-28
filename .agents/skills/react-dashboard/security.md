# Security Guidance: react-dashboard

- Use route guards and backend authorization.
- Keep tokens out of localStorage unless approved auth library requires and risk is accepted.
- Do not generate tenant ids, Jitsi room names, or JWTs.
- Sanitize telemetry.
- Validate uploaded document type/size before sending, but rely on backend enforcement.

