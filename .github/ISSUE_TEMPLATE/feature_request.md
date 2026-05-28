name: "🚀 Feature Request"
about: "Propose a new feature, integration, or extension for the EngageFlow platform."
title: "[FEATURE] "
labels: ["enhancement", "proposal"]
assignees: []

body:
  - type: markdown
    attributes:
      value: |
        Use this template to suggest new features. Ensure all proposals trace back to the core SaaS scope defined in `.agents/AGENTS.md`.
  
  - type: textarea
    id: problem
    attributes:
      label: "Is your feature request related to a problem?"
      description: "A clear and concise description of what the problem is."
      placeholder: "I am frustrated because remote signing of documents requires manual agent checks..."
    validations:
      required: false

  - type: textarea
    id: solution
    attributes:
      label: "Describe the Proposed Solution"
      description: "A clear and concise description of what you want to happen."
      placeholder: "Add an automated DOCUMENT_SIGNING step type to the verification config matrix..."
    validations:
      required: true

  - type: textarea
    id: alternatives
    attributes:
      label: "Describe Alternatives Considered"
      description: "Any alternative solutions or features you've considered."
      placeholder: "Using custom agent workspace triggers..."
    validations:
      required: false

  - type: textarea
    id: agents-compliance
    attributes:
      label: "AI Engineering & Tenant Isolation Alignment"
      description: "How does this feature respect multi-tenancy, PII protection, and the event outbox rules?"
      placeholder: "This feature uses standard tenant-prefixed storage and emits doc.signed outbox events..."
    validations:
      required: true
