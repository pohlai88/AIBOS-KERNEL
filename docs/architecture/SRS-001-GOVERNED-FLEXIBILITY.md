# Governed Flexibility System — Technical Requirements

---

| Field              | Value                                              |
| ------------------ | -------------------------------------------------- |
| **Document ID**    | SRS-001                                            |
| **Type**           | SRS (System Requirements Specification)            |
| **Version**        | 1.0.0                                              |
| **Status**         | 📝 DRAFT                                           |
| **Author**         | System                                             |
| **Parent**         | [LAW-001](GOVERNED_FLEXIBILITY_SYSTEM.md)          |
| **Created**        | 2026-01-01                                         |

---

## Purpose

This document specifies the technical implementation requirements derived from **LAW-001: The Governed Flexibility System**.

Each requirement traces back to a specific law and defines:
- What must be built
- Why it must be built
- Acceptance criteria

---

## Requirements Summary

| Req ID      | Title                           | Priority | Status      | Parent Law   |
| ----------- | ------------------------------- | -------- | ----------- | ------------ |
| SRS-001-R01 | sys_override_records Table      | MUST     | OPEN        | LAW-001-R07  |
| SRS-001-R02 | Override Type Enumeration       | MUST     | OPEN        | LAW-001-R07  |
| SRS-001-R03 | Risk Level Enumeration          | SHOULD   | OPEN        | LAW-001-R07  |
| SRS-001-R04 | sys_process_overrides Table     | MUST     | OPEN        | LAW-001-R03  |
| SRS-001-R05 | Workflow Step Skip API          | MUST     | OPEN        | LAW-001-R03  |
| SRS-001-R06 | sys_deviation_log Table         | MUST     | OPEN        | LAW-001-R04  |
| SRS-001-R07 | Deviation Query API             | MUST     | OPEN        | LAW-001-R04  |
| SRS-001-R08 | sys_field_aliases Table         | MUST     | OPEN        | LAW-001-R08  |
| SRS-001-R09 | Alias Resolution Function       | MUST     | OPEN        | LAW-001-R08  |
| SRS-001-R10 | Alias Must Map to Kernel        | MUST     | OPEN        | LAW-001-R08  |
| SRS-001-R11 | UI Language Token Module        | MUST     | OPEN        | LAW-001-R10  |
| SRS-001-R12 | Forbidden Phrases Lint Rule     | SHOULD   | OPEN        | LAW-001-R10  |
| SRS-001-R13 | Override Path in Manifest Guard | MUST     | OPEN        | LAW-001-R01  |

---

## Detailed Requirements

### SRS-001-R01: sys_override_records Table

**Priority:** MUST  
**Parent:** LAW-001-R07 (Override Record Structure)

#### Description

Create table `sys_override_records` to store every override with full context.

#### Schema

```sql
CREATE TABLE sys_override_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- What was overridden
  entity_type TEXT NOT NULL,        -- 'workflow_step', 'validation_rule', 'approval', etc.
  entity_id TEXT NOT NULL,          -- ID of the specific entity
  override_type TEXT NOT NULL,      -- See SRS-001-R02
  
  -- Why it was overridden (MANDATORY)
  reason TEXT NOT NULL CHECK (length(reason) >= 10),
  
  -- Who approved it
  approved_by UUID NOT NULL,
  approved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Scope
  scope_type TEXT NOT NULL DEFAULT 'SINGLE',  -- SINGLE, TENANT, CLUSTER, GLOBAL
  scope_id UUID,                              -- tenant_id, cluster_id, or NULL for global
  
  -- Duration
  expires_at TIMESTAMPTZ,           -- NULL = permanent
  
  -- Risk
  risk_level TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  
  -- Downstream Impact
  downstream_impact JSONB,          -- { affected_entities: [...], warnings: [...] }
  
  -- Audit Flags
  auditor_attention BOOLEAN NOT NULL DEFAULT false,
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB
);
```

#### Acceptance Criteria

- [ ] Table created with all columns
- [ ] `reason` field has minimum length constraint
- [ ] `risk_level` enum enforced
- [ ] Indexes on `entity_type`, `approved_by`, `auditor_attention`

---

### SRS-001-R02: Override Type Enumeration

**Priority:** MUST  
**Parent:** LAW-001-R07

#### Description

Standardize valid `override_type` values.

#### Values

| Override Type        | Description                                      | Default Risk |
| -------------------- | ------------------------------------------------ | ------------ |
| SKIP_STEP            | Skip a workflow step (e.g., bypass GRN)          | MEDIUM       |
| BYPASS_RULE          | Bypass a validation rule                         | HIGH         |
| FORCE_APPROVE        | Force an approval without proper authority       | HIGH         |
| FORCE_SUBMIT         | Submit without completing required fields        | MEDIUM       |
| OVERRIDE_VALIDATION  | Override a data validation                       | LOW          |
| EMERGENCY_ACCESS     | Emergency access outside normal permissions      | CRITICAL     |
| BACKDATE_ENTRY       | Create/modify entry with past date               | HIGH         |
| EXCEED_LIMIT         | Exceed a configured limit                        | MEDIUM       |

---

### SRS-001-R04: sys_process_overrides Table

**Priority:** MUST  
**Parent:** LAW-001-R03 (Any Step Skippable)

#### Description

Link workflow step skips to override records.

#### Schema

```sql
CREATE TABLE sys_process_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Context
  manifest_id UUID REFERENCES sys_manifests(id),
  concept_id TEXT NOT NULL,          -- e.g., CONCEPT_INVOICE
  workflow_id TEXT NOT NULL,         -- Workflow definition ID
  
  -- What was skipped
  step_skipped TEXT NOT NULL,        -- e.g., 'GRN_VERIFICATION'
  from_state TEXT NOT NULL,          -- State before skip
  to_state TEXT NOT NULL,            -- State after skip
  
  -- Link to override record
  override_record_id UUID NOT NULL REFERENCES sys_override_records(id),
  
  -- Entity affected
  affected_entity_type TEXT NOT NULL,
  affected_entity_id UUID NOT NULL,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

### SRS-001-R06: sys_deviation_log Table

**Priority:** MUST  
**Parent:** LAW-001-R04 (Deviation is First-Class Data)

#### Description

Log all deviations from default values.

#### Schema

```sql
CREATE TABLE sys_deviation_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- What deviated
  deviation_type TEXT NOT NULL,      -- 'value', 'workflow', 'config', 'permission'
  source_table TEXT NOT NULL,        -- Table where deviation occurred
  source_id UUID NOT NULL,           -- Row ID
  source_field TEXT NOT NULL,        -- Column name
  concept_id TEXT,                   -- Kernel concept if applicable
  
  -- Values
  default_value JSONB,               -- What the default was
  actual_value JSONB,                -- What was actually set
  
  -- Context
  deviation_reason TEXT,             -- Optional reason (if provided)
  actor_id UUID NOT NULL,
  tenant_id UUID,
  
  -- Linked override (if this was an explicit override)
  override_record_id UUID REFERENCES sys_override_records(id),
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

### SRS-001-R08: sys_field_aliases Table

**Priority:** MUST  
**Parent:** LAW-001-R08 (Alias Not Custom Fields)

#### Description

Map local display names to canonical Kernel fields.

#### Schema

```sql
CREATE TABLE sys_field_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Scope
  tenant_id UUID,                    -- NULL = global alias
  
  -- Alias definition
  display_name TEXT NOT NULL,        -- "Vendor Registration Number"
  concept_id TEXT NOT NULL,          -- CONCEPT_VENDOR (FK to kernel_concept_registry)
  canonical_field_path TEXT NOT NULL, -- "vendor.registration_id"
  
  -- Localization
  locale TEXT NOT NULL DEFAULT 'en', -- en, my, zh, etc.
  
  -- State
  is_active BOOLEAN NOT NULL DEFAULT true,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  UNIQUE(tenant_id, display_name, locale),
  FOREIGN KEY (concept_id) REFERENCES kernel_concept_registry(concept_id)
);
```

#### Acceptance Criteria

- [ ] FK constraint enforces alias must map to valid Kernel concept
- [ ] Unique constraint prevents duplicate aliases per tenant/locale
- [ ] NULL tenant_id = global alias

---

### SRS-001-R11: UI Language Token Module

**Priority:** MUST  
**Parent:** LAW-001-R10 (UI Language Governance)

#### Description

Export standardized UI copy from `@aibos/kernel`.

#### Implementation

```typescript
// packages/kernel/src/ui-language.ts

/**
 * Governed UI Language Tokens
 * 
 * These are the ONLY phrases permitted for governance-related UI copy.
 * Using forbidden phrases will trigger ESLint errors (see SRS-001-R12).
 */
export const UI_LANGUAGE = {
  // Deviation warnings
  DEVIATION: {
    WARNING: "This deviates from the default",
    WORKFLOW: "This deviates from the default workflow",
    VALUE: "This value differs from the recommended default",
  },
  
  // Recording notices
  RECORDING: {
    WILL_BE_RECORDED: "This will be recorded",
    REQUIRES_REASON: "Please confirm the reason",
    PERMANENT_RECORD: "This creates a permanent record",
  },
  
  // Audit notices
  AUDIT: {
    ATTENTION: "This may trigger audit attention",
    FLAGGED: "This has been flagged for review",
    HIGH_RISK: "This is a high-risk override",
  },
  
  // Confirmation prompts
  CONFIRM: {
    PROCEED: "Proceed with override",
    CANCEL: "Cancel and use default",
    REASON_PLACEHOLDER: "Explain why this override is necessary...",
  },
} as const;

/**
 * FORBIDDEN PHRASES
 * 
 * These phrases MUST NEVER appear in UI copy.
 * They create blocking/judgmental UX that drives users to workarounds.
 */
export const FORBIDDEN_PHRASES = [
  "This action is not allowed",
  "You cannot proceed",
  "System restriction",
  "Access denied",
  "Permission denied",
  "Not authorized",
  "Blocked",
  "Forbidden",
  "Rejected",
] as const;

export type UILanguageKey = keyof typeof UI_LANGUAGE;
export type ForbiddenPhrase = typeof FORBIDDEN_PHRASES[number];
```

---

### SRS-001-R13: Override Path in Manifest Guard

**Priority:** MUST  
**Parent:** LAW-001-R01 (Never Block Business)

#### Description

Modify Manifest Guard to NEVER return 403. Instead, return override prompt.

#### Current Behavior (WRONG)

```typescript
// Current: Returns 403, blocks user
return new Response(null, { status: 403 });
```

#### Required Behavior

```typescript
// Required: Returns 200 with override prompt
return Response.json({
  allowed: false,
  override_available: true,
  override_type: 'BYPASS_RULE',
  risk_level: 'MEDIUM',
  message: UI_LANGUAGE.DEVIATION.WARNING,
  prompt: {
    title: "Override Required",
    body: UI_LANGUAGE.DEVIATION.WORKFLOW,
    reason_required: true,
    confirm_text: UI_LANGUAGE.CONFIRM.PROCEED,
    cancel_text: UI_LANGUAGE.CONFIRM.CANCEL,
  }
}, { status: 200 });
```

#### Flow

1. Client calls API
2. Guard detects deviation from manifest
3. Guard returns override prompt (not 403)
4. Client shows override dialog
5. User provides reason
6. Client re-submits with `X-Override-Record: { reason: "...", approved_by: "..." }`
7. Guard creates `sys_override_records` entry
8. Operation proceeds
9. `sys_deviation_log` entry created

---

## Implementation Order

Based on dependencies and priority:

| Phase | Requirements                              | Deliverable                    |
| ----- | ----------------------------------------- | ------------------------------ |
| 1     | SRS-001-R01, R02, R03                     | `sys_override_records` table   |
| 2     | SRS-001-R04, R05                          | Process override system        |
| 3     | SRS-001-R06, R07                          | Deviation log system           |
| 4     | SRS-001-R08, R09, R10                     | Field alias system             |
| 5     | SRS-001-R11, R12                          | UI language tokens + lint      |
| 6     | SRS-001-R13                               | Manifest Guard enhancement     |

---

## Traceability Matrix

| SRS Requirement | LAW Requirement | Implementation | Test Case |
| --------------- | --------------- | -------------- | --------- |
| SRS-001-R01     | LAW-001-R07     | TBD            | TBD       |
| SRS-001-R02     | LAW-001-R07     | TBD            | TBD       |
| SRS-001-R03     | LAW-001-R07     | TBD            | TBD       |
| SRS-001-R04     | LAW-001-R03     | TBD            | TBD       |
| SRS-001-R05     | LAW-001-R03     | TBD            | TBD       |
| SRS-001-R06     | LAW-001-R04     | TBD            | TBD       |
| SRS-001-R07     | LAW-001-R04     | TBD            | TBD       |
| SRS-001-R08     | LAW-001-R08     | TBD            | TBD       |
| SRS-001-R09     | LAW-001-R08     | TBD            | TBD       |
| SRS-001-R10     | LAW-001-R08     | TBD            | TBD       |
| SRS-001-R11     | LAW-001-R10     | TBD            | TBD       |
| SRS-001-R12     | LAW-001-R10     | TBD            | TBD       |
| SRS-001-R13     | LAW-001-R01     | TBD            | TBD       |

---

## Approval

| Role     | Name | Date | Signature |
| -------- | ---- | ---- | --------- |
| Author   |      |      |           |
| Reviewer |      |      |           |
| Approver |      |      |           |

---

**Document Version:** 1.0.0  
**Registry:** sys_document_registry.document_id = 'SRS-001'
