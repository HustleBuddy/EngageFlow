name: "🐛 Bug Report"
about: "Report a bug or unexpected behavior in the EngageFlow platform."
title: "[BUG] "
labels: ["bug", "triage"]
assignees: []

body:
  - type: markdown
    attributes:
      value: |
        Please fill out this template as completely as possible to help us triage and resolve the issue quickly.
  
  - type: textarea
    id: description
    attributes:
      label: "Bug Description"
      description: "A clear and concise description of what the bug is."
      placeholder: "When joining a Jitsi room, the customer widget crashes with..."
    validations:
      required: true

  - type: textarea
    id: reproduction
    attributes:
      label: "Steps to Reproduce"
      description: "Step-by-step instructions to reproduce the behavior."
      placeholder: |
        1. Open the Customer widget campaign link
        2. Click 'Join Video Session'
        3. Observe console error...
    validations:
      required: true

  - type: textarea
    id: expected
    attributes:
      label: "Expected Behavior"
      description: "A clear description of what you expected to happen."
      placeholder: "The Jitsi iframe should mount and trigger Jibri recording automatically."
    validations:
      required: true

  - type: dropdown
    id: severity
    attributes:
      label: "Severity"
      description: "What is the impact of this bug on production or development?"
      options:
        - "Low (Minor inconvenience)"
        - "Medium (Feature broken, workarounds exist)"
        - "High (Critical path broken, blocking testing/onboarding)"
        - "Blocker (Production outage or critical security/data-leak risk)"
    validations:
      required: true

  - type: textarea
    id: context
    attributes:
      label: "Environment & Context"
      description: "Browser version, OS, tenant context, or logs (ensure all PII and credentials are redacted)."
      placeholder: |
        - OS: Windows 11
        - Browser: Chrome v124
        - Correlation ID: 2b781a70-6726-4a65-a003-22ad4b89bdb7
        - Environment: Local docker-compose stack
