#!/usr/bin/env node
/**
 * LAW-001 Compliance Auditor
 *
 * Validates LAW-001 (Constitution) is machine-enforceable:
 *
 * 1. CID Regex — All Clause IDs match ^LAW-\d{3}\.[A-Z]\d{2}\.\d{2}$
 * 2. No Legacy Refs — No LAW-001-R\d+ outside Legacy Mapping table
 * 3. Implemented = Evidence — All ✅ IMPLEMENTED rows have real verification_ref
 * 4. Migration Exists — All migration refs resolve to real files
 * 5. Kernel Exports Exist — All ddl refs with packages/kernel/src/*.ts exist
 *
 * Usage:
 *   pnpm audit:law
 *
 * Exit Codes:
 *   0 = All checks pass
 *   1 = Violations detected
 *   2 = LAW-001.md not found
 *
 * Authority: LAW-001.B01.14 — Enforcement Mechanisms
 */

import fs from "fs";
import path from "path";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CONFIGURATION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const LAW_001_PATH = path.join(
  process.cwd(),
  "docs",
  "registered",
  "LAW-001.md"
);

const MIGRATIONS_DIR = path.join(
  process.cwd(),
  "apps",
  "portal",
  "supabase",
  "migrations"
);

const KERNEL_SRC_DIR = path.join(process.cwd(), "packages", "kernel", "src");

// CID format: LAW-XXX.PNN.NN (per LAW-001 §C3)
const CID_REGEX = /^LAW-\d{3}\.[A-Z]\d{2}\.\d{2}$/;

// Legacy format (deprecated)
const LEGACY_REF_REGEX = /LAW-001-R\d+/g;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TYPES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

interface TraceabilityRow {
  clauseId: string;
  title: string;
  status: string;
  verificationType: string;
  verificationRef: string;
  enforcedIn: string;
  evidenceScope: string;
  lineNumber: number;
}

interface AuditResult {
  check: string;
  passed: boolean;
  violations: string[];
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UTILITIES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function loadLaw001(): string {
  if (!fs.existsSync(LAW_001_PATH)) {
    console.error(`❌ LAW-001.md not found at ${LAW_001_PATH}`);
    process.exit(2);
  }
  return fs.readFileSync(LAW_001_PATH, "utf-8");
}

/**
 * Parse traceability table rows from LAW-001.md
 * Format: | Clause ID | Title | Status | Verification Type | Verification Ref | Enforced In | Evidence Scope |
 */
function parseTraceabilityTables(content: string): TraceabilityRow[] {
  const rows: TraceabilityRow[] = [];
  const lines = content.split("\n");

  // Find all table rows that start with | LAW-001.
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("| LAW-001.")) {
      const cells = line
        .split("|")
        .map((c) => c.trim())
        .filter((c) => c.length > 0);

      if (cells.length >= 7) {
        rows.push({
          clauseId: cells[0],
          title: cells[1],
          status: cells[2],
          verificationType: cells[3],
          verificationRef: cells[4],
          enforcedIn: cells[5],
          evidenceScope: cells[6],
          lineNumber: i + 1,
        });
      }
    }
  }

  return rows;
}

/**
 * Check if a migration file exists
 */
function migrationExists(ref: string): boolean {
  // Extract filename from ref like `20260101_document_governance.sql:L52-L150`
  const match = ref.match(/`?(\d{8}_[a-z_]+\.sql)/);
  if (!match) return false;

  const filename = match[1];
  const migrationPath = path.join(MIGRATIONS_DIR, filename);
  return fs.existsSync(migrationPath);
}

/**
 * Check if a kernel source file exists
 */
function kernelFileExists(ref: string): boolean {
  // Extract filename from ref like `packages/kernel/src/semantic-roots.ts:L77-L136`
  const match = ref.match(/packages\/kernel\/src\/([a-z-]+\.ts)/);
  if (!match) return false;

  const filename = match[1];
  const filePath = path.join(KERNEL_SRC_DIR, filename);
  return fs.existsSync(filePath);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AUDIT CHECKS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Check 1: CID Regex — All Clause IDs must match the canonical format
 */
function checkCidRegex(rows: TraceabilityRow[]): AuditResult {
  const violations: string[] = [];

  for (const row of rows) {
    if (!CID_REGEX.test(row.clauseId)) {
      violations.push(`Line ${row.lineNumber}: Invalid CID "${row.clauseId}"`);
    }
  }

  return {
    check: "CID Regex Validation",
    passed: violations.length === 0,
    violations,
  };
}

/**
 * Check 2: No Legacy Refs — LAW-001-Rxx should not appear outside Legacy Mapping
 */
function checkNoLegacyRefs(content: string): AuditResult {
  const violations: string[] = [];
  const lines = content.split("\n");

  // Find the Legacy Mapping table boundaries
  let inLegacyTable = false;
  let legacyTableStart = -1;
  let legacyTableEnd = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes("Legacy ID Mapping")) {
      inLegacyTable = true;
      legacyTableStart = i;
    }
    if (inLegacyTable && line.startsWith("---") && i > legacyTableStart + 5) {
      legacyTableEnd = i;
      break;
    }
  }

  // Scan for legacy refs outside the table
  for (let i = 0; i < lines.length; i++) {
    // Skip the legacy mapping section
    if (i >= legacyTableStart && i <= legacyTableEnd) continue;

    const matches = lines[i].match(LEGACY_REF_REGEX);
    if (matches) {
      violations.push(
        `Line ${i + 1}: Legacy ref "${
          matches[0]
        }" found outside Legacy Mapping table`
      );
    }
  }

  return {
    check: "No Legacy References",
    passed: violations.length === 0,
    violations,
  };
}

/**
 * Check 3: Implemented = Evidence — All ✅ IMPLEMENTED rows need real refs
 */
function checkImplementedHasEvidence(rows: TraceabilityRow[]): AuditResult {
  const violations: string[] = [];

  const placeholderPatterns = [
    /^_\(awaits/,
    /^—$/,
    /^\(computed\)/,
    /^\(.*pending\)/i,
  ];

  for (const row of rows) {
    if (row.status.includes("IMPLEMENTED")) {
      const ref = row.verificationRef;

      // Check for placeholder patterns
      const isPlaceholder = placeholderPatterns.some((p) => p.test(ref));

      if (isPlaceholder || ref === "—" || ref.length === 0) {
        violations.push(
          `Line ${row.lineNumber}: ${row.clauseId} is IMPLEMENTED but has placeholder ref "${ref}"`
        );
      }
    }
  }

  return {
    check: "Implemented Has Evidence",
    passed: violations.length === 0,
    violations,
  };
}

/**
 * Check 4: Migration Exists — All migration refs must resolve to real files
 */
function checkMigrationExists(rows: TraceabilityRow[]): AuditResult {
  const violations: string[] = [];

  for (const row of rows) {
    if (row.verificationType === "migration") {
      const ref = row.verificationRef;
      if (!migrationExists(ref)) {
        violations.push(
          `Line ${row.lineNumber}: ${row.clauseId} references non-existent migration "${ref}"`
        );
      }
    }
  }

  return {
    check: "Migration Files Exist",
    passed: violations.length === 0,
    violations,
  };
}

/**
 * Check 5: Kernel Exports Exist — All ddl refs to kernel must resolve
 */
function checkKernelExportsExist(rows: TraceabilityRow[]): AuditResult {
  const violations: string[] = [];

  for (const row of rows) {
    if (row.verificationType === "ddl" && row.evidenceScope === "kernel") {
      const ref = row.verificationRef;

      // Handle multiple refs separated by comma
      const refs = ref.split(",").map((r) => r.trim());

      for (const singleRef of refs) {
        if (
          singleRef.includes("packages/kernel/src/") &&
          !kernelFileExists(singleRef)
        ) {
          violations.push(
            `Line ${row.lineNumber}: ${row.clauseId} references non-existent kernel file in "${singleRef}"`
          );
        }
      }
    }
  }

  return {
    check: "Kernel Files Exist",
    passed: violations.length === 0,
    violations,
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function main(): void {
  console.log("🔍 LAW-001 Compliance Audit");
  console.log("━".repeat(60));
  console.log();

  // Load and parse LAW-001
  const content = loadLaw001();
  const rows = parseTraceabilityTables(content);

  console.log(`📋 Found ${rows.length} traceability rows\n`);

  // Run all checks
  const results: AuditResult[] = [
    checkCidRegex(rows),
    checkNoLegacyRefs(content),
    checkImplementedHasEvidence(rows),
    checkMigrationExists(rows),
    checkKernelExportsExist(rows),
  ];

  // Print results
  let allPassed = true;

  for (const result of results) {
    const icon = result.passed ? "✅" : "❌";
    console.log(`${icon} ${result.check}`);

    if (!result.passed) {
      allPassed = false;
      for (const v of result.violations) {
        console.log(`   └─ ${v}`);
      }
    }
    console.log();
  }

  // Summary
  console.log("━".repeat(60));
  const passedCount = results.filter((r) => r.passed).length;
  const totalCount = results.length;

  if (allPassed) {
    console.log(
      `\n🎉 All ${totalCount} checks passed. Constitution is enforceable.\n`
    );
    process.exit(0);
  } else {
    console.log(
      `\n💥 ${
        totalCount - passedCount
      }/${totalCount} checks failed. Fix violations above.\n`
    );
    process.exit(1);
  }
}

main();
