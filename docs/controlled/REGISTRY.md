# Document Registry

---

| Field              | Value                             |
| ------------------ | --------------------------------- |
| **Document ID**    | LAW-REG-002                       |
| **Type**           | LAW-REG (Registry Constitution)   |
| **Version**        | 1.0.0                             |
| **Status**         | ✅ APPROVED                       |
| **Parent**         | [LAW-REG-001](LAW/LAW-REG-001.md) |
| **Law Anchor**     | LAW-REG-001 §11.5, §14            |
| **Scope**          | KERNEL                            |
| **Authority**      | sys_document_registry (Database)  |
| **Effective From** | 2026-01-01                        |
| **Checksum**       | (Computed at commit)              |

---

## §0 — Why This Exists

> **READ THIS FIRST. ALWAYS.**

This Registry is **not a folder index**.
This Registry is a **Chart of Accounts for Knowledge**.

If a document is not in this Registry:

- It does not exist
- It has no authority
- It cannot be cited
- It cannot govern

If a document IS in this Registry but violates its rules:

- It is orphaned
- It is unconstitutional
- It must be corrected or retired

> **Your Document Registry ≈ Your Chart of Accounts**
> A weak registry is accounting fraud — for meaning.

**Authority:** LAW-REG-001 §11.5 — Document IDs as Registry Entities

---

## §1 — Canonical Document Flow

This is the **only allowed sequence**. No document may exist "out of order".

```
LAW
 ↓
PRD
 ↓
SRS
 ↓
ADR
 ↓
TSD
 ↓
SOP
```

| Level   | Role                  | What It Answers                 | Authority Level |
| ------- | --------------------- | ------------------------------- | --------------- |
| **LAW** | Constitutional truth  | What must never be violated?    | 1               |
| **PRD** | Business intent       | What problem are we solving?    | 2               |
| **SRS** | System contract       | What must the system guarantee? | 3               |
| **ADR** | Architectural choice  | Why this design over others?    | 4               |
| **TSD** | Engineering detail    | How exactly is it built?        | 5               |
| **SOP** | Operational execution | How humans run it safely?       | 6               |

> **Key Rule:** A lower document may **clarify** but never **redefine** an upper document.

**Authority:** LAW-REG-001 §14 — Document Authority Chain

---

## §2 — Document Types (Closed Enum)

| Type        | Code Pattern      | Purpose                           | Approval Required | Immutable |
| ----------- | ----------------- | --------------------------------- | ----------------- | --------- |
| **LAW**     | `LAW-XXX`         | Constitutional philosophy         | Kernel Council    | ✅ Yes    |
| **LAW-REG** | `LAW-REG-XXX`     | Registry constitution (supreme)   | Kernel Council    | ✅ Yes    |
| **PRD**     | `PRD-{SCOPE}-XXX` | Product requirements              | Domain Owner      | ❌ No     |
| **SRS**     | `SRS-{SCOPE}-XXX` | System requirements specification | Domain Owner      | ❌ No     |
| **ADR**     | `ADR-{SCOPE}-XXX` | Architecture decision record      | Domain Owner      | ✅ Yes    |
| **TSD**     | `TSD-{SCOPE}-XXX` | Technical specification document  | Document Author   | ❌ No     |
| **SOP**     | `SOP-{SCOPE}-XXX` | Standard operating procedure      | Document Author   | ❌ No     |

### Naming Convention (Registry-Grade)

```
{TYPE}-{SCOPE}-{SEQUENCE}
```

| Element    | Values                                           | Example  |
| ---------- | ------------------------------------------------ | -------- |
| `TYPE`     | LAW, LAW-REG, PRD, SRS, ADR, TSD, SOP            | `PRD`    |
| `SCOPE`    | KERNEL, MANIFEST, AUTH, VENDOR, CLAIM, OPS, etc. | `KERNEL` |
| `SEQUENCE` | Zero-padded 3-digit number                       | `001`    |

**Valid Examples:**

- `LAW-001` — Constitutional law (no scope needed)
- `LAW-REG-001` — Registry constitution
- `PRD-KERNEL-001` — Kernel product requirements
- `SRS-MANIFEST-001` — Manifest system requirements
- `ADR-KERNEL-003` — Kernel architecture decision
- `TSD-AUTH-002` — Authentication technical spec
- `SOP-OPS-004` — Operations procedure

**Invalid Examples (ORPHANS):**

- ❌ `PRD-Manifest.md` — Wrong format
- ❌ `kernel_notes.md` — Not registry-compliant
- ❌ `final_version_v3.md` — Orphan file

**Authority:** LAW-REG-001 §3 — Code Naming Patterns

---

## §3 — Mandatory Registry Fields

Every document **MUST** have these fields. Missing = does not exist.

| Field                | Purpose                             | Mutability   |
| -------------------- | ----------------------------------- | ------------ |
| `document_id`        | Immutable identifier (never reused) | ❄️ Frozen    |
| `document_type`      | LAW / PRD / SRS / ADR / TSD / SOP   | ❄️ Frozen    |
| `version`            | Semantic version (X.Y.Z)            | 🔒 Versioned |
| `status`             | DRAFT / REVIEW / APPROVED / etc.    | 🔒 Versioned |
| `parent_id`          | Upstream authority document         | ❄️ Frozen    |
| `law_anchor`         | Which LAW authorizes this           | ❄️ Frozen    |
| `scope`              | KERNEL / DOMAIN / CLUSTER / CELL    | ❄️ Frozen    |
| `effective_from`     | When binding                        | 🔒 Versioned |
| `effective_to`       | When superseded (NULL if active)    | 🔒 Versioned |
| `checksum`           | Content hash (SHA-256)              | 🔄 Computed  |
| `implementation_ref` | Code / migration / package          | 🔒 Versioned |

> **If ANY field is missing, the document DOES NOT EXIST.**

**Authority:** LAW-REG-001 §15 — Registry Entry Contract

---

## §4 — Document Status Lifecycle

```
DRAFT → REVIEW → APPROVED → [IMPLEMENTED] → SUPERSEDED → RETIRED
```

| Status         | Meaning                        | Binding? | Editable? |
| -------------- | ------------------------------ | -------- | --------- |
| 📝 DRAFT       | Work in progress               | ❌ No    | ✅ Yes    |
| 🔍 REVIEW      | Under review, pending approval | ❌ No    | ✅ Yes    |
| ✅ APPROVED    | Active and binding             | ✅ Yes   | ❌ No     |
| 🚀 IMPLEMENTED | Code/DB deployed               | ✅ Yes   | ❌ No     |
| ⚠️ SUPERSEDED  | Replaced by newer version      | ❌ No    | ❌ No     |
| ❌ RETIRED     | No longer applicable           | ❌ No    | ❌ No     |

**Authority:** LAW-REG-001 §9 — Lifecycle Management

---

## §5 — Anti-Orphan Rules (Hard Law)

A document is **INVALID** if:

| Violation                             | Result     |
| ------------------------------------- | ---------- |
| No `parent_id`                        | ❌ ORPHAN  |
| Parent is not APPROVED                | ❌ ORPHAN  |
| `law_anchor` does not exist           | ❌ ORPHAN  |
| Scope contradicts parent              | ❌ ORPHAN  |
| Exists in filesystem but not registry | ❌ PHANTOM |
| Exists in registry but not filesystem | ❌ GHOST   |

> **ORPHAN, PHANTOM, GHOST = Constitutional Violation**

This mirrors:

- No GL account without parent
- No journal without COA
- No posting without period

**Authority:** LAW-REG-001 §11 — Structural Integrity Rules

---

## §6 — Drift Handling (No Silent Mutation)

### §6.1 — Drift Definition

Drift occurs if **ANY** of the following change without approval:

- Content hash
- Scope
- Authority
- Semantic meaning
- Referenced concepts
- Implementation linkage

### §6.2 — What Happens on Drift (Automatic)

**The original document is NEVER edited.**

Instead:

1. **Mark original as SUPERSEDED:**

   ```
   status = SUPERSEDED
   effective_to = now()
   ```

2. **Generate copy version:**

   ```
   PRD-KERNEL-001 v1.0.0 → PRD-KERNEL-001 v1.1.0
   ```

3. **New document requirements:**
   - References original
   - Records drift reason
   - Requires full approval chain again
   - Diff preserved permanently

### §6.3 — No Minor Edits

> **There is no such thing as "minor edit".**

| Change Type     | Action Required                 |
| --------------- | ------------------------------- |
| Meaning changes | → New version                   |
| Typo only       | → ERRATA appendix (not rewrite) |

**Authority:** LAW-REG-001 §5 — Semantic Immutability

---

## §7 — Immutability Rule

> **Approved LAW documents are immutable except via Amendment documents.**

Once a LAW or LAW-REG document reaches ✅ APPROVED status:

- The **Document ID** is frozen permanently
- The **file path** is frozen permanently
- Content changes require **LAW-XXX.Amendment-N** document
- Version bumps require formal amendment process

This mirrors the **semantic immutability principle** in [LAW-REG-001](LAW/LAW-REG-001.md).

---

## §8 — Active Documents

### Constitutional (LAW) — Authority Level 1

| ID          | Title                           | Version | Status      | Scope  | Law Anchor  | File                                 |
| ----------- | ------------------------------- | ------- | ----------- | ------ | ----------- | ------------------------------------ |
| LAW-001     | The Governed Flexibility System | 1.0.0   | ✅ APPROVED | KERNEL | —           | [LAW-001.md](LAW/LAW-001.md)         |
| LAW-REG-001 | Registry Naming Constitution    | 1.1.0   | ✅ APPROVED | KERNEL | LAW-001     | [LAW-REG-001.md](LAW/LAW-REG-001.md) |
| LAW-REG-002 | Document Registry Constitution  | 1.0.0   | ✅ APPROVED | KERNEL | LAW-REG-001 | (This document)                      |

### Product Requirements (PRD) — Authority Level 2

| ID             | Title                      | Version | Status         | Scope  | Parent      | Law Anchor                      | File                         |
| -------------- | -------------------------- | ------- | -------------- | ------ | ----------- | ------------------------------- | ---------------------------- |
| PRD-KERNEL-001 | L0 Kernel NPM Package      | 1.1.0   | ✅ IMPLEMENTED | KERNEL | LAW-REG-001 | LAW-REG-001 §4                  | [PRD-001.md](PRD/PRD-001.md) |
| PRD-KERNEL-002 | Kernel Manifest Governance | 1.0.0   | ✅ IMPLEMENTED | KERNEL | LAW-REG-001 | LAW-REG-001 §13                 | [PRD-002.md](PRD/PRD-002.md) |
| PRD-KERNEL-003 | Semantic Governance Layer  | 1.0.0   | ✅ IMPLEMENTED | KERNEL | LAW-REG-001 | LAW-REG-001 §3.8, §4.2, §18-§20 | [PRD-003.md](PRD/PRD-003.md) |

### System Requirements (SRS) — Authority Level 3

| ID             | Title                                         | Version | Status   | Scope  | Parent         | Law Anchor | File                         |
| -------------- | --------------------------------------------- | ------- | -------- | ------ | -------------- | ---------- | ---------------------------- |
| SRS-KERNEL-001 | Governed Flexibility - Technical Requirements | 1.0.0   | 📝 DRAFT | KERNEL | PRD-KERNEL-001 | LAW-001    | [SRS-001.md](SRS/SRS-001.md) |

### Architecture Decisions (ADR) — Authority Level 4

| ID             | Title                       | Version | Status      | Scope  | Parent         | Law Anchor | File                         |
| -------------- | --------------------------- | ------- | ----------- | ------ | -------------- | ---------- | ---------------------------- |
| ADR-KERNEL-001 | Manifest Resolver Placement | 1.0.0   | ✅ APPROVED | KERNEL | SRS-KERNEL-001 | LAW-001 §2 | [ADR-001.md](ADR/ADR-001.md) |

### Technical Specifications (TSD) — Authority Level 5

| ID         | Title | Version | Status | Scope | Parent | Law Anchor | File |
| ---------- | ----- | ------- | ------ | ----- | ------ | ---------- | ---- |
| (None yet) |       |         |        |       |        |            |      |

### Standard Operating Procedures (SOP) — Authority Level 6

| ID         | Title | Version | Status | Scope | Parent | Law Anchor | File |
| ---------- | ----- | ------- | ------ | ----- | ------ | ---------- | ---- |
| (None yet) |       |         |        |       |        |            |      |

---

## §9 — Directory Structure

```
docs/controlled/
├── REGISTRY.md          ← LAW-REG-002 (This document)
├── LAW/                  ← Constitutional documents (Level 1)
│   ├── LAW-001.md
│   └── LAW-REG-001.md
├── PRD/                  ← Product Requirements (Level 2)
│   ├── PRD-001.md        → PRD-KERNEL-001
│   ├── PRD-002.md        → PRD-KERNEL-002
│   └── PRD-003.md        → PRD-KERNEL-003 (NEW)
├── SRS/                  ← System Requirements (Level 3)
│   └── SRS-001.md        → SRS-KERNEL-001
├── ADR/                  ← Architecture Decisions (Level 4)
│   └── ADR-001.md        → ADR-KERNEL-001
├── TSD/                  ← Technical Specifications (Level 5)
└── SOP/                  ← Operating Procedures (Level 6)
```

> **File naming:** Files use short form (PRD-001.md) but registry IDs are canonical (PRD-KERNEL-001).
> This is an **alias** — the registry ID is authoritative.

---

## §10 — Database Sync

This registry is synchronized with:

```sql
SELECT
  document_id,
  document_type,
  title,
  version,
  status,
  parent_id,
  law_anchor,
  scope,
  effective_from,
  effective_to,
  checksum,
  implementation_ref,
  file_path
FROM sys_document_registry
WHERE status != 'RETIRED'
ORDER BY
  CASE document_type
    WHEN 'LAW' THEN 1
    WHEN 'LAW-REG' THEN 1
    WHEN 'PRD' THEN 2
    WHEN 'SRS' THEN 3
    WHEN 'ADR' THEN 4
    WHEN 'TSD' THEN 5
    WHEN 'SOP' THEN 6
  END,
  document_id;
```

Any discrepancy between this file and the database is a **documentation drift violation**.

---

## §11 — Adding New Documents

### Step-by-Step Process

1. **Reserve ID** — Insert row in `sys_document_registry` with status = 'DRAFT'
2. **Validate Parent** — Ensure `parent_id` exists and is APPROVED
3. **Set Law Anchor** — Link to authorizing LAW section
4. **Create File** — Create `docs/controlled/{TYPE}/{ID}.md`
5. **Use Template** — Include all mandatory header fields
6. **Extract Requirements** — Add to `sys_document_requirements`
7. **Submit for Review** — Update status to 'REVIEW'
8. **Compute Checksum** — Hash content before approval
9. **Approve** — Update status to 'APPROVED', record in `sys_document_approvals`
10. **Update Registry** — Add entry to this file

### Validation Checklist

- [ ] Document ID follows `{TYPE}-{SCOPE}-{SEQUENCE}` format
- [ ] All mandatory fields present in header
- [ ] `parent_id` is APPROVED document
- [ ] `law_anchor` references existing LAW section
- [ ] File path matches registry entry
- [ ] No orphan references
- [ ] Checksum computed

---

## §12 — Approval Record

| Action   | Actor   | Date       | Comments                                                |
| -------- | ------- | ---------- | ------------------------------------------------------- |
| CREATED  | Poh Lai | 2026-01-01 | Elevated from REG-001 to constitutional LAW-REG-002     |
| APPROVED | Poh Lai | 2026-01-01 | Chart of Accounts-grade registry discipline established |

---

## §13 — Document Control

| Field              | Value                               |
| ------------------ | ----------------------------------- |
| **Document ID**    | LAW-REG-002                         |
| **Version**        | 1.0.0                               |
| **Classification** | Internal                            |
| **Retention**      | Permanent                           |
| **Registry**       | `sys_document_registry.document_id` |
| **Checksum**       | (Computed at commit)                |

---

**Registry Maintainer:** Kernel Council
**Last Sync:** 2026-01-01

---

**End of Document**
