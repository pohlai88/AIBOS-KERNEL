# LAW-REG-001: Registry Naming Constitution

---

| Field              | Value                 |
| ------------------ | --------------------- |
| **Document ID**    | LAW-REG-001           |
| **Type**           | LAW (Constitutional)  |
| **Version**        | 1.1.0                 |
| **Status**         | ✅ APPROVED           |
| **Author**         | Poh Lai               |
| **Reviewer**       | Poh Lai               |
| **Approver**       | Poh Lai               |
| **Created Date**   | 2026-01-01            |
| **Effective Date** | 2026-01-01            |
| **Supersedes**     | —                     |
| **Parent**         | [LAW-001](LAW-001.md) |

---

## Abstract

This document establishes the **constitutional laws for naming, structuring, and governing the Registry** — the single source of truth for all semantic definitions in the AIBOS system.

**Authority Level:** Constitutional. This document cannot be overridden. All other documents (PRD, SRS, ADR, TSD, SOP) must comply.

> **The Registry is as important as the Chart of Accounts.**
> Without it, meaning drifts, compliance breaks, and automation lies.
> With it, the entire system can be rebuilt from scratch.

---

## Table of Contents

1. [§0 — Why This Exists](#0--why-this-exists)
2. [§1 — First Principle](#1--first-principle)
3. [§2 — The Four Naming Layers](#2--the-four-naming-layers)
4. [§3 — Code Naming Patterns](#3--code-naming-patterns)
5. [§4 — Registry Types](#4--registry-types)
6. [§5 — Semantic Immutability](#5--semantic-immutability)
7. [§6 — Domain Taxonomy](#6--domain-taxonomy)
8. [§7 — Alias System](#7--alias-system)
9. [§8 — Standard References](#8--standard-references)
10. [§9 — Lifecycle Management](#9--lifecycle-management)
11. [§10 — Lineage Tracking](#10--lineage-tracking)
12. [§11 — Structural Integrity Rules](#11--structural-integrity-rules)
13. [§12 — Enforcement Mechanisms](#12--enforcement-mechanisms)
14. [§13 — Registry–Manifest Contract](#13--registrymanifest-contract)
15. [§14 — Document Authority Chain](#14--document-authority-chain)
16. [§15 — Registry Entry Contract](#15--registry-entry-contract)
17. [§16 — Registry Decision Log](#16--registry-decision-log)
18. [§17 — Registry Diff Gate](#17--registry-diff-gate)
19. [§18 — Derivation Declaration](#18--derivation-declaration)
20. [§19 — AI Governance](#19--ai-governance)
21. [§20 — Role-Based Ownership Enforcement](#20--role-based-ownership-enforcement)
22. [Requirements Traceability](#requirements-traceability)

---

## §0 — Why This Exists

> **READ THIS FIRST. ALWAYS.**

A Registry is **not a list**.
A Registry is a **LAW-enforced semantic system**.

If the Registry is weak:

- Naming drifts
- Meanings split
- Compliance breaks silently
- Automation lies confidently
- AI hallucinates with false grounding

If the Registry is strong:

- Meaning is deterministic
- Compliance is auditable
- Automation is trustworthy
- AI reasoning is grounded
- The entire system can be rebuilt from the Registry alone

> **Your Registry ≈ Your Chart of Accounts**
> A weak registry is accounting fraud — for meaning.

**Requirement:** LAW-REG-001-R00 — Registry is Foundation

---

## §1 — First Principle

> **The Registry defines what words mean.** > **Nothing else does.**

| Source                 | Authority             |
| ---------------------- | --------------------- |
| Code variable name     | ❌ Not authoritative  |
| Database column name   | ❌ Not authoritative  |
| UI label               | ❌ Not authoritative  |
| API field name         | ❌ Not authoritative  |
| **Registry Code Name** | ✅ **Sole authority** |

If a term exists in code, database, UI, or API but **not in the Registry**, it is a **violation**.

**Requirement:** LAW-REG-001-R01 — Registry is Sole Authority

---

## §2 — The Four Naming Layers

Every registered concept has **exactly four naming layers**:

| Layer              | Purpose                   | Example                      | Mutability      |
| ------------------ | ------------------------- | ---------------------------- | --------------- |
| **Code Name**      | Machine-stable, immutable | `CONCEPT_BIOLOGICAL_ASSET`   | ❄️ Frozen       |
| **Canonical Name** | Business-precise meaning  | `Biological Asset`           | 🔒 Versioned    |
| **Domain Context** | Disambiguation            | `IFRS / Agriculture`         | 🔒 Versioned    |
| **Alias (Human)**  | UI / colloquial / legacy  | `Plant`, `Crop`, `Livestock` | 🔓 Configurable |

### Rules

1. **Only Code Name is authoritative** for system operations
2. **Canonical Name** is the official business term
3. **Domain Context** disambiguates homonyms
4. **Aliases** are for humans only — never for machine logic

### Example: The "Plant" Problem

The word "Plant" is **ambiguous**:

| Domain                     | Canonical Name         | Code Name                        |
| -------------------------- | ---------------------- | -------------------------------- |
| IFRS / Agriculture         | Biological Asset       | `CONCEPT_BIOLOGICAL_ASSET`       |
| Operations / Manufacturing | Manufacturing Facility | `CONCEPT_MANUFACTURING_FACILITY` |

Both may have "Plant" as an **alias**, but they are **different concepts**.

> **Same alias, different concepts. Alias is cosmetic. Code is truth.**

### Cross-Domain Collision Rule

If two concepts:

- Share aliases (human terms)
- Share human meaning (colloquial understanding)
- But differ in domain, accounting treatment, or legal interpretation

They **MUST**:

1. Have **distinct Code Names** — no exceptions
2. Declare **domain explicitly** in Registry metadata
3. **Prohibit alias-only resolution** without domain context

> **Alias-only resolution without domain context is forbidden.**
> AI, search, analytics, and approvals must always resolve to Code Name + Domain.

**Requirement:** LAW-REG-001-R02a — Cross-Domain Collision

**Requirement:** LAW-REG-001-R02 — Four Layer Naming

---

## §3 — Code Naming Patterns

### §3.1 — Pattern Template

```
{REGISTRY_TYPE}_{SEMANTIC_ROOT}[_{QUALIFIER}]
```

**Critical Distinction:**

| Element            | In Code Name? | Where it Lives                       |
| ------------------ | ------------- | ------------------------------------ |
| Registry Type      | ✅ Yes        | Prefix (`CONCEPT_`, `VALUESET_`)     |
| Semantic Root      | ✅ Yes        | Core identifier (`BIOLOGICAL_ASSET`) |
| Qualifier          | ✅ Optional   | Disambiguation (`_MALAYSIA`)         |
| Domain             | ❌ No         | Metadata field only                  |
| Standard Reference | ❌ No         | Metadata field only                  |

> **Domain ≠ Semantic Root.** > `FINANCE` is a domain. `BIOLOGICAL_ASSET` is semantic.
> Domain lives in metadata. Semantic root lives in Code Name.
> This preserves immutability when organizational structure changes.

**Example (Correct):**

```
CONCEPT_BIOLOGICAL_ASSET
  domain = FINANCE
  standard_ref = IFRS:IAS41
```

### §3.2 — Concept ID Pattern

```
Pattern:  CONCEPT_{NAME}
Regex:    ^CONCEPT_[A-Z][A-Z0-9_]{2,50}$
Examples: CONCEPT_INVOICE
          CONCEPT_BIOLOGICAL_ASSET
          CONCEPT_APPROVAL_WORKFLOW
```

### §3.3 — Value Set ID Pattern

```
Pattern:  VALUESET_{JURISDICTION}_{NAME}
Regex:    ^VALUESET_(GLOBAL|[A-Z]{2})_[A-Z][A-Z0-9_]{2,50}$
Examples: VALUESET_GLOBAL_WORKFLOW_STATE
          VALUESET_MY_TAX_CODES
          VALUESET_SG_CURRENCY_PAIRS
```

### §3.4 — Value ID Pattern

```
Pattern:  {REGISTERED_PREFIX}_{VALUE}
Regex:    ^[A-Z][A-Z0-9_]{1,30}$
Examples: STATUS_ACTIVE
          WF_PENDING_APPROVAL
          CURRENCY_MYR
```

**Prefix Registration Required:** See §3.5

### §3.5 — Value Prefix Registry

Every value prefix **must be registered** before use:

| Prefix      | Value Set                         | Description           |
| ----------- | --------------------------------- | --------------------- |
| `STATUS_`   | VALUESET_GLOBAL_STATUS_GENERAL    | General status values |
| `WF_`       | VALUESET_GLOBAL_WORKFLOW_STATE    | Workflow states       |
| `APP_`      | VALUESET_GLOBAL_APPROVAL_ACTION   | Approval actions      |
| `DOC_`      | VALUESET_GLOBAL_DOCUMENT_TYPE     | Document types        |
| `PRI_`      | VALUESET_GLOBAL_PRIORITY_LEVEL    | Priority levels       |
| `RISK_`     | VALUESET_GLOBAL_RISK_FLAG         | Risk flags            |
| `COUNTRY_`  | VALUESET_GLOBAL_COUNTRIES         | Country codes         |
| `CURRENCY_` | VALUESET_GLOBAL_CURRENCIES        | Currency codes        |
| `ID_`       | VALUESET_GLOBAL_IDENTITY_TYPE     | Identity types        |
| `PARTY_`    | VALUESET_GLOBAL_PARTY_TYPE        | Party types           |
| `REL_`      | VALUESET_GLOBAL_RELATIONSHIP_TYPE | Relationship types    |
| `AUD_`      | VALUESET_GLOBAL_AUDIT_EVENT_TYPE  | Audit events          |
| `OVERRIDE_` | VALUESET_GLOBAL_OVERRIDE_TYPE     | Override types        |

### §3.6 — Forbidden Names

The following patterns are **explicitly forbidden**:

```
❌ PLANT                    (Ambiguous)
❌ ASSET_PLANT              (No registry type prefix)
❌ BIO_PLANT                (Abbreviation without context)
❌ FACTORY                  (No registry type prefix)
❌ concept_design_system    (Lowercase)
❌ Invoice                  (Mixed case)
❌ invoice_status           (Lowercase, missing prefix)
```

**Reason:** Ambiguity is technical debt.

**Requirement:** LAW-REG-001-R03 — Code Naming Pattern

### §3.7 — Namespace Ownership Law

Every namespace prefix is **owned and governed**. No namespace may be created without explicit ownership assignment.

| Namespace Type   | Example                          | Owner           | Change Authority        |
| ---------------- | -------------------------------- | --------------- | ----------------------- |
| **GLOBAL**       | `VALUESET_GLOBAL_*`              | Kernel Council  | LAW amendment only      |
| **Jurisdiction** | `VALUESET_MY_*`, `VALUESET_SG_*` | Compliance Lead | PRD + Compliance Review |
| **Domain**       | `FINANCE.*`, `GOVERNANCE.*`      | Domain Owner    | PRD + Domain Review     |
| **Tenant**       | Alias scope only                 | Tenant Admin    | Runtime (aliases only)  |

#### Rules

1. **GLOBAL namespaces** may only be modified via LAW amendment
2. **Jurisdiction namespaces** require compliance approval before creation
3. **Domain namespaces** require documented ownership in Registry
4. **Tenant namespaces** may **never** create new Code Names — aliases only
5. **Unowned namespaces are prohibited** — no orphan prefixes

> **Shadow governance prevention:** Teams cannot invent prefixes casually.
> All prefixes flow from constitutional authority.

**Requirement:** LAW-REG-001-R03a — Namespace Ownership

### §3.8 — Semantic Root Registry

Before any `CONCEPT_*` is created, the **semantic root must be registered**.

Semantic roots are the core noun that defines meaning:

| Root                     | Meaning                             | Approved By     | Standard Ref |
| ------------------------ | ----------------------------------- | --------------- | ------------ |
| `BIOLOGICAL_ASSET`       | Living asset under IAS 41           | Finance Council | IFRS:IAS41   |
| `MANUFACTURING_FACILITY` | Physical production site            | Ops Council     | INTERNAL     |
| `INVOICE`                | Commercial demand for payment       | Finance Council | INTERNAL     |
| `VENDOR`                 | External supplier of goods/services | Finance Council | INTERNAL     |

#### Why Semantic Root Registration

This prevents:

- **Synonyms** — `FACILITY`, `PLANT`, `SITE` all meaning the same thing
- **Abbreviation drift** — `BIO_ASSET` vs `BIOLOGICAL_ASSET`
- **Duplicate roots** — Two roots with identical meaning

> **No CONCEPT without registered root.**
> Roots are registered in `kernel_semantic_root_registry`.

**Requirement:** LAW-REG-001-R03b — Semantic Root Registry

### §3.9 — Context Leakage Prohibition

**Domain, jurisdiction, workflow, or lifecycle must NEVER appear in Code Name.**

#### Forbidden Patterns

| Pattern                    | Why Forbidden           |
| -------------------------- | ----------------------- |
| `CONCEPT_FINANCE_ASSET`    | Domain leaked into name |
| `CONCEPT_ACTIVE_VENDOR`    | Lifecycle state leaked  |
| `CONCEPT_APPROVED_INVOICE` | Workflow state leaked   |
| `CONCEPT_MY_TAX_CODE`      | Jurisdiction leaked     |

#### Correct Patterns

| Code Name          | Metadata                    |
| ------------------ | --------------------------- |
| `CONCEPT_ASSET`    | `domain = FINANCE`          |
| `CONCEPT_VENDOR`   | `lifecycle_stage = ACTIVE`  |
| `CONCEPT_INVOICE`  | `workflow_state = APPROVED` |
| `CONCEPT_TAX_CODE` | `jurisdiction = MY`         |

> **Context is metadata. Name is identity.**
> When domain changes, metadata updates. Name stays frozen.

**Requirement:** LAW-REG-001-R03c — Context Leakage Prohibition

---

## §4 — Registry Types

The Registry supports **exactly nine types**. This is a closed enum.

### §4.1 — Core Types (Semantic)

| Type         | Code         | Purpose                 | Example                      |
| ------------ | ------------ | ----------------------- | ---------------------------- |
| **CONCEPT**  | `CONCEPT_*`  | Business or system noun | `CONCEPT_INVOICE`            |
| **VALUESET** | `VALUESET_*` | Controlled enumeration  | `VALUESET_GLOBAL_CURRENCIES` |
| **VALUE**    | `{PREFIX}_*` | Atomic value within set | `CURRENCY_MYR`               |
| **RELATION** | `RELATION_*` | Relationship contract   | `RELATION_VENDOR_COMPANY`    |
| **EVENT**    | `EVENT_*`    | Domain or system event  | `EVENT_INVOICE_APPROVED`     |
| **POLICY**   | `POLICY_*`   | Governance rule         | `POLICY_APPROVAL_REQUIRED`   |

### §4.2 — Meta Types (Governance)

These types govern **how other types are named and created**:

| Type                 | Code        | Purpose                 | Example                        |
| -------------------- | ----------- | ----------------------- | ------------------------------ |
| **SEMANTIC_ROOT**    | `ROOT_*`    | Approved meaning core   | `ROOT_BIOLOGICAL_ASSET`        |
| **NAMESPACE_PREFIX** | `PREFIX_*`  | Controlled prefix       | `PREFIX_CONCEPT`, `PREFIX_DOC` |
| **DOCUMENT_TYPE**    | `DOCTYPE_*` | Document classification | `DOCTYPE_LAW`, `DOCTYPE_PRD`   |

### §4.3 — Meta Type Enforcement

| Rule                               | Enforcement  |
| ---------------------------------- | ------------ |
| No `CONCEPT_*` without `ROOT_*`    | ✅ CI blocks |
| No value prefix without `PREFIX_*` | ✅ CI blocks |
| No document ID without `DOCTYPE_*` | ✅ CI blocks |

#### Semantic Root Example

```json
{
  "registry_type": "SEMANTIC_ROOT",
  "code": "ROOT_BIOLOGICAL_ASSET",
  "canonical_definition": "Living plants or animals governed by IAS 41",
  "standard_ref": "IFRS:IAS41",
  "owner_role": "Finance Council",
  "lifecycle_stage": "ACTIVE"
}
```

#### Document Type Example

```json
{
  "registry_type": "DOCUMENT_TYPE",
  "code": "DOCTYPE_PRD",
  "authority_level": 2,
  "parent_type": "DOCTYPE_LAW",
  "immutable_on_approval": false
}
```

### §4.4 — Document Type Authority Levels

| Level | Type          | Parent        | Immutable on Approval |
| ----- | ------------- | ------------- | --------------------- |
| 1     | `DOCTYPE_LAW` | None          | ✅ Yes                |
| 2     | `DOCTYPE_PRD` | `DOCTYPE_LAW` | ❌ No                 |
| 3     | `DOCTYPE_SRS` | `DOCTYPE_PRD` | ❌ No                 |
| 4     | `DOCTYPE_ADR` | `DOCTYPE_SRS` | ✅ Yes                |
| 5     | `DOCTYPE_TSD` | `DOCTYPE_ADR` | ❌ No                 |
| 6     | `DOCTYPE_SOP` | `DOCTYPE_TSD` | ❌ No                 |

> **Document types are registry concepts.**
> The LAW→PRD→SRS chain is now machine-verifiable, not just conceptual.

### Adding New Types

New registry types **require LAW amendment** via:

- LAW-REG-001.Amendment-N

No ad-hoc types. Ever.

**Requirement:** LAW-REG-001-R04 — Registry Type Enum

---

## §5 — Semantic Immutability

> **A Code Name can NEVER change meaning.**

### Rules

1. **If meaning changes → new Code Name**
2. **Old Code Name → deprecated (soft delete)**
3. **Explicit lineage → links old to new**

### Example

```
Version 1.0:
  CONCEPT_ASSET = "Any resource owned by company"

Version 2.0 (WRONG):
  CONCEPT_ASSET = "Only fixed assets"  ❌ Meaning changed

Version 2.0 (CORRECT):
  CONCEPT_ASSET → deprecated
  CONCEPT_FIXED_ASSET = "Only fixed assets" (new)
  Lineage: CONCEPT_FIXED_ASSET derives_from CONCEPT_ASSET
```

### Analogies

| Domain     | Parallel                                 |
| ---------- | ---------------------------------------- |
| Accounting | Account restatement requires new account |
| Legal      | Contract amendment, not overwrite        |
| Database   | Schema evolution, not in-place mutation  |

### Definition of Meaning

The **"meaning"** of a Registry entry includes:

| Dimension                   | Description                                  |
| --------------------------- | -------------------------------------------- |
| **Accounting treatment**    | How the concept affects financial statements |
| **Legal interpretation**    | Regulatory or contractual implications       |
| **Lifecycle behavior**      | State transitions, retention, archival rules |
| **Permission implications** | Access control, approval requirements        |
| **Workflow obligations**    | Required processes, routing, notifications   |
| **Data structure**          | Schema, relationships, constraints           |

A change in **ANY** of the above constitutes a **meaning change**.

> **Meaning is not just definition.**
> "We didn't change the meaning, just the behavior" is a constitutional violation.
> Behavior IS meaning.

**Requirement:** LAW-REG-001-R05 — Semantic Immutability

---

## §6 — Domain Taxonomy

Every concept **must be assigned a domain**. Domains provide semantic grouping.

### Core Domains (Closed Enum)

| Domain Code   | Name        | Purpose                       |
| ------------- | ----------- | ----------------------------- |
| `CORE`        | Core        | Fundamental system concepts   |
| `FINANCE`     | Finance     | Financial/accounting concepts |
| `GOVERNANCE`  | Governance  | Approval, policy, compliance  |
| `WORKFLOW`    | Workflow    | Process and state management  |
| `IDENTITY`    | Identity    | Users, roles, authentication  |
| `AUDIT`       | Audit       | Logging, tracing, forensics   |
| `INTEGRATION` | Integration | External system interfaces    |
| `DOCUMENT`    | Document    | Document management           |
| `OPERATIONS`  | Operations  | Business operations           |

### Domain Hierarchy

Domains may have sub-domains:

```
FINANCE
├── FINANCE.ACCOUNTS_PAYABLE
├── FINANCE.ACCOUNTS_RECEIVABLE
├── FINANCE.GENERAL_LEDGER
└── FINANCE.TAX
```

**Requirement:** LAW-REG-001-R06 — Domain Assignment

---

## §7 — Alias System

### Purpose

Aliases allow **local language** without corrupting **canonical truth**.

### Rules

1. **Alias is for display only** — never for machine logic
2. **Multiple aliases per concept allowed**
3. **Aliases may overlap** — "Plant" can alias two concepts
4. **Alias lookup requires tenant context** to disambiguate
5. **Alias must map to valid Registry concept** — no orphan aliases

### Alias Table Structure

| Field          | Type | Purpose                    |
| -------------- | ---- | -------------------------- |
| `tenant_id`    | UUID | Scope (NULL = global)      |
| `display_name` | TEXT | Human-visible name         |
| `concept_id`   | TEXT | Registry reference         |
| `locale`       | TEXT | Language code (en, my, zh) |

### Example

```
Tenant: ACME Corp
Locale: en-MY

Aliases:
  "Supplier" → CONCEPT_VENDOR
  "SST Code" → CONCEPT_TAX_CODE
  "Plant" → CONCEPT_MANUFACTURING_FACILITY
```

**Requirement:** LAW-REG-001-R07 — Alias System

---

## §8 — Standard References

### Purpose

Link Registry concepts to external standards for compliance and interoperability.

### Format

```
{AUTHORITY}:{CODE}
```

### Examples

| Concept                  | Standard Reference |
| ------------------------ | ------------------ |
| CONCEPT_CURRENCY         | ISO:4217           |
| CONCEPT_COUNTRY          | ISO:3166-1         |
| CONCEPT_BANK_CODE        | SWIFT:BIC          |
| CONCEPT_BIOLOGICAL_ASSET | IFRS:IAS41         |
| CONCEPT_REVENUE          | IFRS:IFRS15        |
| CONCEPT_TAX_CODE         | LHDN:SST           |

### Standard Authorities (Registry)

| Authority | Full Name                                                   |
| --------- | ----------------------------------------------------------- |
| ISO       | International Organization for Standardization              |
| IFRS      | International Financial Reporting Standards                 |
| MFRS      | Malaysian Financial Reporting Standards                     |
| SWIFT     | Society for Worldwide Interbank Financial Telecommunication |
| LHDN      | Lembaga Hasil Dalam Negeri (Malaysian Tax Authority)        |
| SSM       | Suruhanjaya Syarikat Malaysia                               |
| BNM       | Bank Negara Malaysia                                        |
| INTERNAL  | Internal standard (no external reference)                   |

**Requirement:** LAW-REG-001-R08 — Standard References

---

## §9 — Lifecycle Management

Every Registry entry follows a **defined lifecycle**:

### Lifecycle Stages

```
PROPOSED → APPROVED → ACTIVE → DEPRECATED → RETIRED
```

| Stage          | Meaning                       | Can Use?       | Can Create?   |
| -------------- | ----------------------------- | -------------- | ------------- |
| **PROPOSED**   | Under review                  | ❌ No          | 🔒 Draft only |
| **APPROVED**   | Accepted, not yet deployed    | ❌ No          | ✅ Yes        |
| **ACTIVE**     | Live, enforced                | ✅ Yes         | ✅ Yes        |
| **DEPRECATED** | Sunset planned, avoid new use | ⚠️ Legacy only | ❌ No         |
| **RETIRED**    | Removed from system           | ❌ No          | ❌ No         |

### Deprecation Rules

1. **Deprecated concepts must specify `replacement_id`**
2. **Deprecated concepts must specify `sunset_date`**
3. **Grace period: minimum 90 days** before RETIRED
4. **All references must be migrated** before RETIRED

### Example

```json
{
  "concept_id": "CONCEPT_SUPPLIER",
  "lifecycle_stage": "DEPRECATED",
  "replacement_id": "CONCEPT_VENDOR",
  "deprecated_at": "2026-01-01",
  "sunset_date": "2026-04-01",
  "deprecated_reason": "Consolidated into CONCEPT_VENDOR for consistency"
}
```

**Requirement:** LAW-REG-001-R09 — Lifecycle Management

---

## §10 — Lineage Tracking

### Purpose

Track concept evolution and derivation for audit and migration.

### Lineage Types

| Type           | Meaning                         | Example                                                            |
| -------------- | ------------------------------- | ------------------------------------------------------------------ |
| `DERIVED_FROM` | Specialized version of parent   | CONCEPT_FIXED_ASSET derived_from CONCEPT_ASSET                     |
| `REPLACES`     | Successor to deprecated concept | CONCEPT_VENDOR replaces CONCEPT_SUPPLIER                           |
| `SUBSET_OF`    | Subset of values                | VALUESET_MY_CURRENCIES subset_of VALUESET_GLOBAL_CURRENCIES        |
| `COMPOSED_OF`  | Aggregate of multiple concepts  | CONCEPT_TRANSACTION composed_of [CONCEPT_INVOICE, CONCEPT_PAYMENT] |

### Lineage Table Structure

| Field            | Type | Purpose            |
| ---------------- | ---- | ------------------ |
| `child_id`       | TEXT | Derived concept    |
| `parent_id`      | TEXT | Parent concept     |
| `lineage_type`   | TEXT | Relationship type  |
| `effective_from` | DATE | When lineage began |
| `notes`          | TEXT | Explanation        |

**Requirement:** LAW-REG-001-R10 — Lineage Tracking

---

## §11 — Structural Integrity Rules

### §11.1 — No Orphan Rule

Every Registry entry **must have**:

- ✅ Category
- ✅ Domain
- ✅ Owning Authority (role, not person)
- ✅ Lifecycle status
- ✅ Version

**No ACTIVE entry without full metadata.**

#### Owning Authority Definition

Ownership is **role-based**, not personal. Valid owning authorities:

| Authority                | Scope                                 | Examples                               |
| ------------------------ | ------------------------------------- | -------------------------------------- |
| **Kernel Council**       | GLOBAL namespace, core concepts       | `CONCEPT_INVOICE`, `VALUESET_GLOBAL_*` |
| **Compliance Authority** | Jurisdiction concepts, tax/regulatory | `VALUESET_MY_*`, tax codes             |
| **Domain Owner**         | Domain-specific concepts              | Finance Lead owns `FINANCE.*`          |
| **Governance Committee** | Cross-domain policies                 | Override types, approval workflows     |

> **Personal ownership is prohibited.**
> "John owns CONCEPT_INVOICE" is invalid.
> "Kernel Council owns CONCEPT_INVOICE" is valid.
> This prevents meaning becoming orphaned when people leave.

### §11.2 — No Phantom Rule

If it exists in:

- Code
- Database
- Manifest
- UI
- API

...then it **must exist in the Registry**.

**Violation = CI failure.**

### §11.3 — No Conflict Rule

- Code Names are **globally unique**
- Aliases may overlap but **must be resolvable with context**
- Standard references must use **registered authorities**

### §11.4 — Version Law

```
Kernel Version
  └── Registry Snapshot Version
       └── Manifest Version
```

**No skips. No overrides.**

### §11.5 — Document IDs as Registry Entities

Document IDs (e.g., `LAW-REG-001`, `PRD-001`, `SRS-001`) are **first-class registry entities**.

They follow the same governance rules:

| Rule                                | Applies to Documents? |
| ----------------------------------- | --------------------- |
| No orphan (must have full metadata) | ✅ Yes                |
| No phantom (must be registered)     | ✅ Yes                |
| Version controlled                  | ✅ Yes                |
| Lifecycle managed                   | ✅ Yes                |
| Immutable once approved             | ✅ Yes (LAW, ADR)     |

> **Document governance = Registry governance.** > `REGISTRY.md` is not just an index — it is the document registry.
> All documents trace back to `sys_document_registry`.

**Requirement:** LAW-REG-001-R11 — Structural Integrity

---

## §12 — Enforcement Mechanisms

### §12.1 — CI/CD Enforcement

| Check                     | Trigger | Action                               |
| ------------------------- | ------- | ------------------------------------ |
| Naming pattern validation | PR      | Block if invalid                     |
| Phantom detection         | Build   | Fail if unregistered term used       |
| Orphan detection          | Nightly | Alert + issue creation               |
| Lifecycle compliance      | Deploy  | Block deprecated without replacement |

### §12.2 — Runtime Enforcement

| Guard              | Layer    | Response                  |
| ------------------ | -------- | ------------------------- |
| Manifest Guard     | API      | Override prompt (not 403) |
| Registry Validator | Database | Trigger rejection         |
| Alias Resolver     | UI       | Fallback to canonical     |

#### Human Override Doctrine

Human overrides are **exceptions, not precedents**.

| Rule                                      | Enforcement  |
| ----------------------------------------- | ------------ |
| May bypass enforcement temporarily        | ✅ Allowed   |
| Must always be logged with actor + reason | ✅ Required  |
| Must reference Registry Code Names        | ✅ Required  |
| May create new meanings                   | ❌ Forbidden |
| May become permanent without LAW          | ❌ Forbidden |

> **Override ≠ Amendment.**
> A human override is a documented exception.
> It never becomes precedent without constitutional process.
> "Temporary workaround" cannot become de facto law.

### §12.3 — Human Governance

| Process              | Frequency | Owner                |
| -------------------- | --------- | -------------------- |
| Registry Review      | Monthly   | Chief Architect      |
| Deprecation Planning | Quarterly | Governance Committee |
| Standard Alignment   | Annual    | Compliance Officer   |

### §12.4 — Amendment Process

1. **Proposal** — Submit LAW-REG-001.Amendment-N
2. **Review** — 7-day review period
3. **Approval** — Chief Architect + Governance Authority
4. **Effective** — Version bump to LAW-REG-001

**Requirement:** LAW-REG-001-R12 — Enforcement Mechanisms

---

## §13 — Registry–Manifest Contract

The Registry and Manifest are **constitutionally bound**. Their relationship is not optional.

### Division of Authority

| System       | Authority               | Examples                          |
| ------------ | ----------------------- | --------------------------------- |
| **Registry** | Defines WHAT EXISTS     | Concepts, values, meanings        |
| **Manifest** | Defines WHAT IS ALLOWED | Policies, restrictions, workflows |

### Manifest Powers

A Manifest **MAY**:

| Action                    | Example                                        |
| ------------------------- | ---------------------------------------------- |
| Restrict Registry entries | "Only CONCEPT_INVOICE allowed for this tenant" |
| Attach policies           | "CONCEPT_PAYMENT requires dual approval"       |
| Attach workflows          | "CONCEPT_PO triggers 3-level approval"         |
| Scope by tenant/role      | "Finance role sees FINANCE.\* only"            |

### Manifest Prohibitions

A Manifest **MUST NOT**:

| Violation                       | Why Forbidden                                           |
| ------------------------------- | ------------------------------------------------------- |
| Redefine meaning                | Meaning belongs to Registry only                        |
| Rename concepts                 | Code Names are immutable                                |
| Introduce new Code Names        | Only Registry creates concepts                          |
| Override Registry lifecycle     | Deprecated = deprecated everywhere                      |
| Create shadow concepts          | If not in Registry, it doesn't exist                    |
| Reinterpret standard references | IFRS/ISO meaning is defined in Registry, not per-tenant |

> **Violation of Registry–Manifest contract is a constitutional breach.**
> Manifests are policy. Registry is truth.
> Policy cannot rewrite truth.

**Requirement:** LAW-REG-001-R13 — Registry–Manifest Contract

---

## §14 — Document Authority Chain

Documents follow a **one-way causal chain**. No cycles. No back-references.

### Authority Hierarchy

```
LAW  →  PRD  →  SRS  →  ADR  →  TSD  →  SOP
```

| Level | Document | Governs                         | May Reference                  | May NOT Override |
| ----- | -------- | ------------------------------- | ------------------------------ | ---------------- |
| **1** | **LAW**  | Meaning, ontology, philosophy   | External standards (IFRS, ISO) | Nothing          |
| **2** | **PRD**  | Product intent & boundaries     | LAW                            | LAW              |
| **3** | **SRS**  | System obligations & invariants | PRD, LAW                       | PRD, LAW         |
| **4** | **ADR**  | Architectural choices           | SRS                            | SRS, PRD, LAW    |
| **5** | **TSD**  | Concrete technical design       | ADR                            | ADR+             |
| **6** | **SOP**  | Human execution                 | TSD                            | Everything above |

### Rules

1. **One-Way Authority** — Lower-order documents may reference higher-order documents, but no higher-order document may reference lower-order ones
2. **No Retroactive Rationalization** — "We built it, now justify it" is forbidden
3. **ADR ≠ SRS** — ADR explains _how_ SRS is satisfied, never _what_ the system is

> **LAW defines truth. PRD defines want. SRS defines must. ADR defines how.**
> This chain is non-negotiable.

**Requirement:** LAW-REG-001-R14 — Document Authority Chain

---

## §15 — Registry Entry Contract (REC)

Every registry entry **must satisfy a complete contract**. Incomplete entries are violations.

### Mandatory Fields

| Field                 | Required             | Reason              |
| --------------------- | -------------------- | ------------------- |
| `code_name`           | ✅ Always            | Machine authority   |
| `canonical_name`      | ✅ Always            | Business truth      |
| `domain`              | ✅ Always            | Disambiguation      |
| `registry_type`       | ✅ Always            | Closed enum         |
| `semantic_definition` | ✅ Always            | Prevent label drift |
| `lifecycle_stage`     | ✅ Always            | Governance          |
| `owner_role`          | ✅ Always            | No orphan meaning   |
| `version`             | ✅ Always            | Immutability        |
| `introduced_in_law`   | ✅ Always            | Traceability        |
| `accounting_impact`   | ⚠️ Finance domain    | IFRS/MFRS alignment |
| `legal_impact`        | ⚠️ Regulated domains | Compliance          |
| `standard_ref`        | ⚠️ When applicable   | External grounding  |

### Contract Enforcement

> **An ACTIVE registry entry without a complete contract is a constitutional violation.**

This mirrors **Chart of Accounts rules** — no posting account without classification.

| Lifecycle Stage | Contract Required?              |
| --------------- | ------------------------------- |
| PROPOSED        | ⚠️ Partial (draft)              |
| APPROVED        | ✅ Complete                     |
| ACTIVE          | ✅ Complete                     |
| DEPRECATED      | ✅ Complete + replacement_id    |
| RETIRED         | ✅ Complete + retirement_reason |

**Requirement:** LAW-REG-001-R15 — Registry Entry Contract

---

## §16 — Registry Decision Log (RDL)

Naming decisions are **architectural decisions**. They require formal documentation.

### When RDL is Required

| Trigger                   | Example                                                  |
| ------------------------- | -------------------------------------------------------- |
| New semantic root         | `BIOLOGICAL_ASSET`                                       |
| Domain collision          | `PLANT` (agriculture vs manufacturing)                   |
| Deprecation / replacement | `SUPPLIER` → `VENDOR`                                    |
| Standard reinterpretation | IFRS update changes meaning                              |
| Synonym rejection         | Why `FACILITY` was rejected for `MANUFACTURING_FACILITY` |

### RDL Structure

```
RDL-REG-XXX
├── Decision Summary
├── Context (why this decision arose)
├── Options Considered
├── Decision Made
├── Rationale (semantic, legal, accounting)
├── Consequences
└── Related Registry Entries
```

### Properties

- **Append-only** — RDLs cannot be edited after approval
- **Referenced** — Registry entries link to their RDL
- **Forensic** — Disputes resolved by reading RDL, not arguing semantics

> **Without RDL:**
> People argue semantics in Slack. AI loses grounding. Future teams repeat mistakes.
>
> **With RDL:**
> Meaning is forensic. Disputes end instantly. AI has rationale, not just labels.

**Requirement:** LAW-REG-001-R16 — Registry Decision Log

---

## §17 — Registry Diff Gate

Registry changes are **classified by severity**. Severity determines required authorization.

### Diff Severity Classification

| Severity  | Examples                                               | Required Authorization |
| --------- | ------------------------------------------------------ | ---------------------- |
| **PATCH** | Alias added, typo in description                       | PRD only               |
| **MINOR** | New concept, new value set                             | PRD + SRS              |
| **MAJOR** | Meaning change, deprecation, standard reinterpretation | LAW amendment          |

### Enforcement Rules

1. **MAJOR diff without LAW amendment = build failure**
2. **MINOR diff without SRS = deployment blocked**
3. **PATCH diff without PRD = audit warning**

### Diff Detection

The snapshot CI pipeline must:

1. Compute diff between current and previous snapshot
2. Classify each change by severity
3. Validate authorization exists for severity level
4. Block or warn accordingly

> **This mirrors GL account changes in finance systems.**
> You cannot redefine an account without proper authorization trail.

**Requirement:** LAW-REG-001-R17 — Registry Diff Gate

---

## §18 — Derivation Declaration

Every controlled document **must declare its derivation chain**.

### Mandatory Header Block

Every document in `docs/controlled/` must include:

```yaml
derives_from:
  - LAW-001 # Parent LAW (required for PRD)
  - LAW-REG-001 # Additional LAW references
governs:
  - CONCEPT_INVOICE # Registry concepts this doc defines/modifies
  - VALUESET_GLOBAL_WORKFLOW_STATE
```

### Derivation Rules

| Document Type | Must Declare `derives_from`         | Parent Type Required |
| ------------- | ----------------------------------- | -------------------- |
| LAW           | External standards only (IFRS, ISO) | None                 |
| PRD           | At least one LAW                    | LAW                  |
| SRS           | At least one PRD                    | PRD                  |
| ADR           | At least one SRS clause             | SRS                  |
| TSD           | At least one ADR                    | ADR                  |
| SOP           | At least one TSD                    | TSD                  |

### Enforcement

| Violation                          | Action   |
| ---------------------------------- | -------- |
| Missing `derives_from`             | CI block |
| Invalid parent type                | CI block |
| Circular reference                 | CI block |
| Orphan document (no parent exists) | CI block |

> **Documents form a semantic DAG, not a file system.**
> A PRD without LAW parent = build failure.

**Requirement:** LAW-REG-001-R18 — Derivation Declaration

---

## §19 — AI Governance

AI agents (including Lynx) are **governed participants**, not creators.

### AI Permissions

| Action                | Permission               |
| --------------------- | ------------------------ |
| Read registry entries | ✅ Allowed               |
| Read aliases          | ✅ Allowed               |
| Resolve Code Names    | ✅ Allowed               |
| Suggest new concepts  | ✅ Allowed (as proposal) |
| Create semantic roots | ❌ Forbidden             |
| Create prefixes       | ❌ Forbidden             |
| Create document types | ❌ Forbidden             |
| Invent Code Names     | ❌ Forbidden             |

### AI Output Requirements

All AI-generated content must:

1. **Resolve to existing Registry IDs** — no free-form concept invention
2. **Produce proposal objects** when suggesting new concepts:

```json
{
  "proposal_type": "NEW_CONCEPT",
  "suggested_root": "BIOLOGICAL_ASSET",
  "rationale": "Required for IAS 41 compliance",
  "requires_approval": true,
  "proposed_by": "AI:Lynx",
  "status": "PENDING_HUMAN_REVIEW"
}
```

3. **Never hallucinate** new prefixes, roots, or document types

### AI Audit Trail

All AI interactions with the Registry must be logged:

| Field                   | Required |
| ----------------------- | -------- |
| `ai_agent_id`           | ✅ Yes   |
| `action_type`           | ✅ Yes   |
| `registry_ids_accessed` | ✅ Yes   |
| `proposals_generated`   | ✅ Yes   |
| `timestamp`             | ✅ Yes   |

> **AI is governed, not creative-dangerous.**
> Lynx may assist. Lynx may not invent.

**Requirement:** LAW-REG-001-R19 — AI Governance

---

## §20 — Role-Based Ownership Enforcement

Ownership is **role-based and machine-enforced**, not personal.

### Valid Owner Roles

| Role Code                   | Scope                           | May Create               |
| --------------------------- | ------------------------------- | ------------------------ |
| `ROLE_KERNEL_COUNCIL`       | GLOBAL namespace, core concepts | Semantic roots, prefixes |
| `ROLE_COMPLIANCE_AUTHORITY` | Jurisdiction concepts           | Tax codes, regulatory    |
| `ROLE_DOMAIN_OWNER`         | Domain-specific                 | Domain concepts          |
| `ROLE_GOVERNANCE_COMMITTEE` | Cross-domain                    | Policies, workflows      |
| `ROLE_DOCUMENT_AUTHOR`      | Documents                       | PRD, SRS, TSD, SOP       |

### Ownership Validation

| Registry Field | Value                 | Validation               |
| -------------- | --------------------- | ------------------------ |
| `owner_role`   | `ROLE_KERNEL_COUNCIL` | ✅ Valid                 |
| `owner_role`   | `ROLE_FINANCE_LEAD`   | ✅ Valid (if registered) |
| `owner`        | `"Jack"`              | ❌ Invalid (personal)    |
| `owner_role`   | Missing               | ❌ Invalid (orphan)      |

### CI Enforcement

```
IF owner_role IS NULL THEN FAIL
IF owner_role NOT IN kernel_role_registry THEN FAIL
IF owner IS personal_name THEN FAIL
```

> **Personal ownership is a constitutional violation.**
> When people leave, meaning must not leave with them.

**Requirement:** LAW-REG-001-R20 — Role-Based Ownership

---

## Requirements Traceability

| Section | Requirement ID   | Title                       | SRS Reference   | Status     |
| ------- | ---------------- | --------------------------- | --------------- | ---------- |
| §0      | LAW-REG-001-R00  | Registry is Foundation      | SRS-REG-001-R01 | 🔴 OPEN    |
| §1      | LAW-REG-001-R01  | Registry is Sole Authority  | SRS-REG-001-R02 | 🔴 OPEN    |
| §2      | LAW-REG-001-R02  | Four Layer Naming           | SRS-REG-001-R03 | 🔴 OPEN    |
| §2      | LAW-REG-001-R02a | Cross-Domain Collision      | SRS-REG-001-R04 | 🔴 OPEN    |
| §3      | LAW-REG-001-R03  | Code Naming Pattern         | SRS-REG-001-R05 | 🟡 PARTIAL |
| §3.7    | LAW-REG-001-R03a | Namespace Ownership         | SRS-REG-001-R06 | 🔴 OPEN    |
| §3.8    | LAW-REG-001-R03b | Semantic Root Registry      | SRS-REG-001-R07 | 🔴 OPEN    |
| §3.9    | LAW-REG-001-R03c | Context Leakage Prohibition | SRS-REG-001-R08 | 🔴 OPEN    |
| §4      | LAW-REG-001-R04  | Registry Type Enum          | SRS-REG-001-R09 | 🟡 PARTIAL |
| §5      | LAW-REG-001-R05  | Semantic Immutability       | SRS-REG-001-R10 | 🔴 OPEN    |
| §6      | LAW-REG-001-R06  | Domain Assignment           | SRS-REG-001-R11 | 🔴 OPEN    |
| §7      | LAW-REG-001-R07  | Alias System                | SRS-REG-001-R12 | 🔴 OPEN    |
| §8      | LAW-REG-001-R08  | Standard References         | SRS-REG-001-R13 | 🔴 OPEN    |
| §9      | LAW-REG-001-R09  | Lifecycle Management        | SRS-REG-001-R14 | 🟡 PARTIAL |
| §10     | LAW-REG-001-R10  | Lineage Tracking            | SRS-REG-001-R15 | 🔴 OPEN    |
| §11     | LAW-REG-001-R11  | Structural Integrity        | SRS-REG-001-R16 | 🔴 OPEN    |
| §11.5   | LAW-REG-001-R11a | Document IDs as Registry    | SRS-REG-001-R17 | 🔴 OPEN    |
| §12     | LAW-REG-001-R12  | Enforcement Mechanisms      | SRS-REG-001-R18 | 🔴 OPEN    |
| §13     | LAW-REG-001-R13  | Registry–Manifest Contract  | SRS-REG-001-R19 | 🔴 OPEN    |
| §14     | LAW-REG-001-R14  | Document Authority Chain    | SRS-REG-001-R20 | 🔴 OPEN    |
| §15     | LAW-REG-001-R15  | Registry Entry Contract     | SRS-REG-001-R21 | 🔴 OPEN    |
| §16     | LAW-REG-001-R16  | Registry Decision Log       | SRS-REG-001-R22 | 🔴 OPEN    |
| §17     | LAW-REG-001-R17  | Registry Diff Gate          | SRS-REG-001-R23 | 🔴 OPEN    |
| §4.2    | LAW-REG-001-R04a | Meta Types (Governance)     | SRS-REG-001-R24 | 🔴 OPEN    |
| §18     | LAW-REG-001-R18  | Derivation Declaration      | SRS-REG-001-R25 | 🔴 OPEN    |
| §19     | LAW-REG-001-R19  | AI Governance               | SRS-REG-001-R26 | 🔴 OPEN    |
| §20     | LAW-REG-001-R20  | Role-Based Ownership        | SRS-REG-001-R27 | 🔴 OPEN    |

---

## Approval Record

| Action   | Actor   | Date       | Comments                                                           |
| -------- | ------- | ---------- | ------------------------------------------------------------------ |
| CREATED  | Poh Lai | 2026-01-01 | Initial draft of Registry Naming Constitution                      |
| REVIEWED | Poh Lai | 2026-01-01 | Constitutional refinements complete (17 sections, 23 requirements) |
| APPROVED | Poh Lai | 2026-01-01 | v1.0.0 — Initial constitutional freeze                             |
| AMENDED  | Poh Lai | 2026-01-01 | v1.1.0 — Added §18-§20 (Derivation, AI Governance, Role Ownership) |
| APPROVED | Poh Lai | 2026-01-01 | **FROZEN** — Changes require LAW-REG-001.Amendment-N               |

---

## Document Control

| Field              | Value                               |
| ------------------ | ----------------------------------- |
| **Document ID**    | LAW-REG-001                         |
| **Version**        | 1.1.0                               |
| **Classification** | Internal                            |
| **Retention**      | Permanent                           |
| **Registry**       | `sys_document_registry.document_id` |

---

**End of Document**
