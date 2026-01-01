# Document Registry Index

---

> **This is a DATA file, not a LAW.**
>
> This file is the **lookup table** for all registered documents.
> It exists for discoverability — not governance.
>
> Governance rules live in [LAW-001](LAW-001.md).

---

## Active Documents (Authoritative)

| Doc ID         | Title                       | Version | Status      | Authority      | Checksum (SHA-256)               | Supersedes  | Notes                                  |
| -------------- | --------------------------- | ------- | ----------- | -------------- | -------------------------------- | ----------- | -------------------------------------- |
| LAW-001        | Constitution (LAW-001)      | v2.0.7  | ✅ APPROVED | ABSOLUTE       | `sys_document_registry.checksum` | LAW-REG-001 | Governance Constitution for NexusCanon |
| PRD-KERNEL-001 | Kernel Manifest NPM Package | v1.1.0  | ✅ APPROVED | LAW-001        | _(computed)_                     | —           | `@aibos/kernel` package                |
| PRD-KERNEL-002 | Hierarchical Config System  | v1.0.0  | ✅ APPROVED | LAW-001        | _(computed)_                     | —           | L1-L3 manifest governance              |
| PRD-KERNEL-003 | Semantic Governance Layer   | v1.0.0  | ✅ APPROVED | LAW-001        | _(computed)_                     | —           | Semantic roots, prefixes, doctypes     |
| SRS-KERNEL-001 | Governed Flexibility Spec   | v1.0.0  | 📝 DRAFT    | PRD-KERNEL-001 | _(computed)_                     | —           | Technical requirements                 |
| ADR-KERNEL-001 | Manifest Resolver Placement | v1.0.0  | ✅ APPROVED | SRS-KERNEL-001 | _(computed)_                     | —           | Resolver in portal, not kernel         |

---

## Superseded Documents (Archive)

| Doc ID      | Title                        | Final Version | Superseded By | Date       |
| ----------- | ---------------------------- | ------------- | ------------- | ---------- |
| LAW-001     | Governed Flexibility System  | v1.0.0        | LAW-001 v2.0  | 2026-01-01 |
| LAW-REG-001 | Registry Naming Constitution | v1.1.0        | LAW-001 v2.0  | 2026-01-01 |

---

## File Locations

| Type | Directory                      |
| ---- | ------------------------------ |
| LAW  | `docs/registered/LAW-001.md`   |
| PRD  | `docs/registered/PRD/PRD-*.md` |
| SRS  | `docs/registered/SRS/SRS-*.md` |
| ADR  | `docs/registered/ADR/ADR-*.md` |
| TSD  | `docs/registered/TSD/TSD-*.md` |
| SOP  | `docs/registered/SOP/SOP-*.md` |

---

## Index Rules (per LAW-001 §C3)

1. ❌ No narrative in Index — this is lookup only
2. ❌ No duplicated rules — LAW is meaning, Index is pointer
3. ✅ Index = lookup + integrity verification
4. ✅ All checksums computed via SHA-256 (LAW-001 Canonical Checksum Rule)
5. ✅ All documents must exist in registry AND filesystem (anti-phantom/ghost)
6. ✅ `_(computed)_` = placeholder; **authoritative checksum lives in `sys_document_registry.checksum`** (Index is non-authoritative for checksum values)

---

## Legacy Notice

Documents in `docs/controlled/` are **SUPERSEDED**.
All active documents now live in `docs/registered/`.

---

_Last updated: 2026-01-01_
