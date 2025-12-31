# @aibos/kernel — Current Status

**Version:** 1.1.0
**Published:** npm + GitHub (v1.1.0 tag)
**Last Updated:** 2026-01-01

---

## 📦 Package Overview

```
@aibos/kernel@1.1.0
├── 31 Concepts (L0 Business Ontology)
├── 12 Value Sets (Jurisdictional Enums)
├── 62 Values (Enumerated Options)
└── Snapshot: snapshot:1.1.0:7b8bf10f
```

### Installation

```bash
pnpm add @aibos/kernel
```

### Usage

```typescript
import { CONCEPT, VALUESET, VALUE, KERNEL_VERSION } from "@aibos/kernel";

// Type-safe concept reference
const type = CONCEPT.INVOICE; // "CONCEPT_INVOICE"

// Value set usage
const status = VALUE.STATUS_GENERAL.ACTIVE; // "ACTIVE"
```

---

## 🏗️ Architecture

### Layer Model

```
┌─────────────────────────────────────────────────────────┐
│  L0: @aibos/kernel (NPM)                                │
│  ─────────────────────────────────────────────────────  │
│  SSOT for concepts, value sets, values                  │
│  Immutable per version. Never edited at runtime.        │
└─────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────┐
│  L1-L3: sys_manifests (Database)                        │
│  ─────────────────────────────────────────────────────  │
│  L1 = Domain Manifest (VPM, Claims, etc.)               │
│  L2 = Cluster Manifest (Group of tenants)               │
│  L3 = Cell Manifest (Individual tenant)                 │
└─────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────┐
│  Runtime: Portal / API                                  │
│  ─────────────────────────────────────────────────────  │
│  Manifest Guard enforces CRUD-S permissions             │
│  All operations validated against active manifest       │
└─────────────────────────────────────────────────────────┘
```

### Version Law

```
KERNEL_VERSION === package.json.version === snapshotVersion === DB kernel_metadata.kernel_version
```

**Semver Policy:**

- `PATCH` = doc-only / tooling-only (no registry shape change)
- `MINOR` = new concept/value set/value (backwards compatible)
- `MAJOR` = rename/remove/change meaning (breaking change)

---

## 📊 Current Registry

### Concepts (31)

| Category     | Count | Examples                                   |
| ------------ | ----- | ------------------------------------------ |
| ENTITY       | 13    | INVOICE, VENDOR, COMPANY, TENANT, DOCUMENT |
| ATTRIBUTE    | 6     | STATUS, PRIORITY, RISK, IDENTITY           |
| OPERATION    | 8     | APPROVAL, PAYMENT, WORKFLOW, ONBOARDING    |
| RELATIONSHIP | 4     | VENDOR_COMPANY_LINK, GROUP_MEMBERSHIP      |

### Value Sets (12)

| Value Set                       | Values | Jurisdiction |
| ------------------------------- | ------ | ------------ |
| VALUESET_GLOBAL_STATUS_GENERAL  | 4      | GLOBAL       |
| VALUESET_GLOBAL_WORKFLOW_STATE  | 5      | GLOBAL       |
| VALUESET_GLOBAL_DOCUMENT_TYPE   | 9      | GLOBAL       |
| VALUESET_GLOBAL_APPROVAL_ACTION | 5      | GLOBAL       |
| VALUESET_GLOBAL_PRIORITY_LEVEL  | 4      | GLOBAL       |
| ...                             | ...    | ...          |

---

## 🗄️ Database Tables

### Kernel Registry (L0)

| Table                            | Rows | Purpose                       |
| -------------------------------- | ---- | ----------------------------- |
| `kernel_concept_registry`        | 31   | Canonical concept definitions |
| `kernel_value_set_registry`      | 12   | Value set definitions         |
| `kernel_value_set_values`        | 62   | Enumerated values             |
| `kernel_identity_mapping`        | 10   | External ID mappings          |
| `kernel_concept_version_history` | 6    | Change audit trail            |
| `kernel_metadata`                | 1    | Version law enforcement       |

### Manifest Governance (L1-L3)

| Table                     | Rows | Purpose                    |
| ------------------------- | ---- | -------------------------- |
| `sys_manifests`           | 1    | L1/L2/L3 manifest registry |
| `sys_manifest_allowlist`  | 11   | Concept allowlist cache    |
| `sys_manifest_policies`   | 11   | CRUD-S policy rules        |
| `sys_manifest_audit`      | 1    | Manifest change audit      |
| `sys_manifest_violations` | 0    | Policy violation log       |

### VPM L1 Manifest (Active)

| Property | Value                                                                                       |
| -------- | ------------------------------------------------------------------------------------------- |
| Snapshot | `snapshot:1.1.0:7b8bf10f`                                                                   |
| Version  | 1.0.0                                                                                       |
| Concepts | INVOICE, VENDOR, PAYMENT, CASE, CLAIM, DOCUMENT, COMPANY, TENANT, WORKFLOW, APPROVAL, AUDIT |
| Policies | Full CRUD-S roles defined for all 11 concepts                                               |
| Workflow | INVOICE, CASE, CLAIM linked to `VALUESET_GLOBAL_WORKFLOW_STATE`                             |

---

## 📁 Package Structure

```
packages/kernel/
├── package.json          # @aibos/kernel@1.1.0
├── LICENSE               # MIT
├── registry.snapshot.json
└── src/
    ├── index.ts          # Main exports
    ├── concepts.ts       # 31 CONCEPT constants
    ├── values.ts         # 12 VALUESET + 62 VALUE
    ├── version.ts        # KERNEL_VERSION + SNAPSHOT_ID
    ├── manifest.ts       # Zod schemas for manifests
    ├── concept-registry.ts
    ├── design_system.ts
    ├── canonId.ts
    ├── status.ts
    ├── errors.ts
    ├── zod.ts
    └── schemaHeader.ts
```

---

## 🔮 Next Steps

### P1: CI Drift Detection

- [ ] GitHub Action: snapshot hash validation
- [ ] ESLint rule: no raw kernel string literals
- [ ] Pre-commit hook (optional)

### P2: L2/L3 Manifests

- [ ] Create cluster-level manifests
- [ ] Create tenant-level manifests
- [ ] Manifest Inspector UI

### P2: Jurisdictional Expansion

- [ ] VALUESET*MY*\* (Malaysia)
- [ ] VALUESET*SG*\* (Singapore)

---

## 📚 Key Documents

| Document                                                                                             | Purpose                   |
| ---------------------------------------------------------------------------------------------------- | ------------------------- |
| [PRD-KERNEL_NPM.md](development/PRD-KERNEL_NPM.md)                                                   | L0 Kernel specification   |
| [PRD-KERNEL_MANIFEST_NPM.md](development/PRD-KERNEL_MANIFEST_NPM.md)                                 | Manifest governance spec  |
| [L0_SELF_EXPANDING_STRATEGY.md](architecture/kernel/L0_SELF_EXPANDING_STRATEGY.md)                   | Future expansion strategy |
| [ADR-001-MANIFEST-RESOLVER-PLACEMENT.md](architecture/kernel/ADR-001-MANIFEST-RESOLVER-PLACEMENT.md) | Architecture decision     |

---

**Maintained by:** AI-BOS Team
**Repository:** pohlai88/NEXUS-KERNEL
