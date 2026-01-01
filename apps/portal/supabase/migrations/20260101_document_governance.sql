-- =====================================================
-- NEXUS CANON V5: DOCUMENT GOVERNANCE LAYER (PLATFORM-B)
-- =====================================================
-- Phase 2: Document Registry with Authority Chain
-- Authority: LAW-REG-001 §14, §18, §19, §20
-- Date: 2026-01-01
-- Status: PLATFORM GOVERNANCE (Governed, Auditable)
-- =====================================================
-- SPLIT: This is Platform-level (mutable, governed)
--        Kernel-level primitives live in packages/kernel/src/
-- =====================================================

-- =====================================================
-- 1. DOCUMENT TYPE REGISTRY (Platform mirror of Kernel)
-- =====================================================
-- Purpose: Runtime enforcement of document types
-- Note: Kernel TypeScript is SSOT, this is enforcement layer
-- =====================================================

CREATE TABLE IF NOT EXISTS sys_document_type_registry (
  -- Identity
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type_code TEXT NOT NULL UNIQUE, -- e.g., "DOCTYPE_LAW", "DOCTYPE_PRD"

  -- Definition (must match Kernel)
  type_name TEXT NOT NULL,
  pattern TEXT NOT NULL, -- e.g., "LAW-XXX", "PRD-XXX"
  purpose TEXT NOT NULL,

  -- Authority Chain (LAW-REG-001 §14)
  authority_level INTEGER NOT NULL CHECK (authority_level BETWEEN 1 AND 6),
  parent_type_code TEXT REFERENCES sys_document_type_registry(type_code),
  immutable_on_approval BOOLEAN NOT NULL DEFAULT false,
  approval_role TEXT NOT NULL, -- Must match kernel OwnerRole

  -- Versioning
  version TEXT NOT NULL DEFAULT '1.0.0',
  kernel_version TEXT NOT NULL, -- Version of @aibos/kernel this syncs with

  -- Audit Trail
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT type_code_format CHECK (type_code ~ '^DOCTYPE_[A-Z_]+$'),
  CONSTRAINT version_format CHECK (version ~ '^\d+\.\d+\.\d+$'),
  CONSTRAINT approval_role_format CHECK (approval_role ~ '^ROLE_[A-Z_]+$')
);

CREATE INDEX idx_sys_doctype_authority ON sys_document_type_registry(authority_level);
CREATE INDEX idx_sys_doctype_parent ON sys_document_type_registry(parent_type_code);

-- Audit trigger
CREATE TRIGGER sys_doctype_update_timestamp
  BEFORE UPDATE ON sys_document_type_registry
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE sys_document_type_registry IS 'Platform mirror of Kernel document types. Used for runtime enforcement. Kernel TypeScript is SSOT.';

-- =====================================================
-- 2. ENHANCED DOCUMENT REGISTRY
-- =====================================================
-- Purpose: Store controlled documents with derivation & governance
-- Authority: LAW-REG-001 §15, §18, §20
-- =====================================================

CREATE TABLE IF NOT EXISTS sys_document_registry (
  -- Immutable Identity
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id TEXT NOT NULL UNIQUE, -- e.g., "LAW-001", "PRD-002"

  -- Document Type (FK to sys_document_type_registry)
  document_type TEXT NOT NULL REFERENCES sys_document_type_registry(type_code),

  -- Definition
  title TEXT NOT NULL,
  abstract TEXT, -- Brief description
  file_path TEXT NOT NULL, -- Relative path in docs/controlled/

  -- Versioning
  version TEXT NOT NULL DEFAULT '1.0.0',

  -- Status (LAW-REG-001 REGISTRY.md)
  status TEXT NOT NULL CHECK (status IN (
    'DRAFT',
    'REVIEW',
    'APPROVED',
    'IMPLEMENTED',
    'SUPERSEDED',
    'DEPRECATED'
  )) DEFAULT 'DRAFT',

  -- Role-Based Ownership (LAW-REG-001 §20)
  owner_role TEXT NOT NULL, -- Must be valid ROLE_*
  author_id UUID REFERENCES auth.users(id),
  reviewer_id UUID REFERENCES auth.users(id),
  approver_id UUID REFERENCES auth.users(id),

  -- Dates
  created_date DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_date DATE,
  superseded_date DATE,

  -- Supersession
  supersedes_document_id TEXT REFERENCES sys_document_registry(document_id),
  superseded_by_document_id TEXT REFERENCES sys_document_registry(document_id),

  -- Audit Trail
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Metadata
  metadata JSONB NOT NULL DEFAULT '{}',

  -- Constraints
  CONSTRAINT document_id_format CHECK (
    document_id ~ '^(LAW|LAW-REG|PRD|SRS|ADR|TSD|SOP)-\d{3}$'
  ),
  CONSTRAINT version_format CHECK (version ~ '^\d+\.\d+\.\d+$'),
  CONSTRAINT owner_role_format CHECK (owner_role ~ '^ROLE_[A-Z_]+$')
);

CREATE INDEX idx_sys_doc_type ON sys_document_registry(document_type);
CREATE INDEX idx_sys_doc_status ON sys_document_registry(status);
CREATE INDEX idx_sys_doc_owner ON sys_document_registry(owner_role);

-- Audit trigger
CREATE TRIGGER sys_doc_update_timestamp
  BEFORE UPDATE ON sys_document_registry
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS Policy
ALTER TABLE sys_document_registry ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Documents are readable by all authenticated users"
  ON sys_document_registry
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Documents can be modified by document authors or admins"
  ON sys_document_registry
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND (
        u.raw_user_meta_data->>'role' IN ('kernel_admin', 'document_author')
        OR u.id = author_id
      )
    )
  );

COMMENT ON TABLE sys_document_registry IS 'Platform document registry. Stores controlled documents with derivation, governance, and role-based ownership per LAW-REG-001.';

-- =====================================================
-- 3. DOCUMENT LINEAGE (Derivation Declaration)
-- =====================================================
-- Purpose: Track derives_from and governs relationships
-- Authority: LAW-REG-001 §18 — Derivation Declaration
-- =====================================================

CREATE TABLE IF NOT EXISTS sys_document_lineage (
  -- Identity
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Source Document
  document_id TEXT NOT NULL REFERENCES sys_document_registry(document_id),

  -- Relationship Type
  relationship_type TEXT NOT NULL CHECK (relationship_type IN (
    'DERIVES_FROM', -- This document derives from another
    'GOVERNS'       -- This document governs a registry concept
  )),

  -- Target (either document or registry concept)
  target_document_id TEXT, -- If DERIVES_FROM another document
  target_registry_id TEXT, -- If GOVERNS a registry concept (e.g., "CONCEPT_INVOICE")

  -- Audit Trail
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),

  -- Constraints
  CONSTRAINT lineage_target_check CHECK (
    (relationship_type = 'DERIVES_FROM' AND target_document_id IS NOT NULL AND target_registry_id IS NULL) OR
    (relationship_type = 'GOVERNS' AND target_registry_id IS NOT NULL AND target_document_id IS NULL)
  ),
  UNIQUE (document_id, relationship_type, target_document_id, target_registry_id)
);

CREATE INDEX idx_sys_lineage_doc ON sys_document_lineage(document_id);
CREATE INDEX idx_sys_lineage_type ON sys_document_lineage(relationship_type);
CREATE INDEX idx_sys_lineage_target_doc ON sys_document_lineage(target_document_id) WHERE target_document_id IS NOT NULL;
CREATE INDEX idx_sys_lineage_target_reg ON sys_document_lineage(target_registry_id) WHERE target_registry_id IS NOT NULL;

-- RLS Policy
ALTER TABLE sys_document_lineage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lineage is readable by all authenticated users"
  ON sys_document_lineage
  FOR SELECT
  TO authenticated
  USING (true);

COMMENT ON TABLE sys_document_lineage IS 'Document derivation and governance relationships. Implements LAW-REG-001 §18 derives_from and governs requirements.';

-- =====================================================
-- 4. DOCUMENT APPROVAL HISTORY
-- =====================================================
-- Purpose: Immutable audit trail of document status changes
-- Authority: LAW-REG-001 §9 — Lifecycle Management
-- =====================================================

CREATE TABLE IF NOT EXISTS sys_document_approvals (
  -- Identity
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Document Reference
  document_id TEXT NOT NULL REFERENCES sys_document_registry(document_id),
  version TEXT NOT NULL,

  -- Status Change
  previous_status TEXT,
  new_status TEXT NOT NULL,

  -- Approval Details
  action TEXT NOT NULL CHECK (action IN (
    'CREATED',
    'SUBMITTED_FOR_REVIEW',
    'APPROVED',
    'REJECTED',
    'IMPLEMENTED',
    'SUPERSEDED',
    'DEPRECATED',
    'AMENDED'
  )),
  actor_id UUID NOT NULL REFERENCES auth.users(id),
  actor_role TEXT NOT NULL,
  comments TEXT,

  -- Timestamp (immutable)
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Metadata
  metadata JSONB NOT NULL DEFAULT '{}'
);

CREATE INDEX idx_sys_approval_doc ON sys_document_approvals(document_id);
CREATE INDEX idx_sys_approval_time ON sys_document_approvals(occurred_at DESC);
CREATE INDEX idx_sys_approval_actor ON sys_document_approvals(actor_id);

-- Immutable - no updates, no deletes
ALTER TABLE sys_document_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approvals are readable by all authenticated users"
  ON sys_document_approvals
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Approvals can only be inserted"
  ON sys_document_approvals
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

COMMENT ON TABLE sys_document_approvals IS 'Immutable audit trail of document status changes. Insert-only per governance requirements.';

-- =====================================================
-- 5. AI GOVERNANCE AUDIT LOG
-- =====================================================
-- Purpose: Track AI interactions with Registry
-- Authority: LAW-REG-001 §19 — AI Governance
-- =====================================================

CREATE TABLE IF NOT EXISTS sys_ai_governance_log (
  -- Identity
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- AI Agent Identification
  ai_agent_id TEXT NOT NULL, -- e.g., "AI:Lynx", "AI:Copilot"
  session_id UUID, -- Optional session tracking

  -- Action Details
  action_type TEXT NOT NULL CHECK (action_type IN (
    'READ_REGISTRY',      -- AI read registry concepts
    'PROPOSE_CONCEPT',    -- AI proposed new concept
    'PROPOSE_VALUE',      -- AI proposed new value
    'RESOLVE_REFERENCE',  -- AI resolved alias to concept
    'VALIDATE_SCHEMA',    -- AI validated against schema
    'GENERATE_CODE'       -- AI generated code referencing registry
  )),

  -- Registry IDs Accessed
  registry_ids_accessed JSONB NOT NULL DEFAULT '[]', -- Array of concept IDs accessed

  -- Proposals (if any)
  proposal JSONB, -- Full proposal object if action_type is PROPOSE_*
  proposal_status TEXT CHECK (proposal_status IN (
    'PENDING_HUMAN_REVIEW',
    'APPROVED',
    'REJECTED',
    'AUTO_REJECTED' -- Violated schema, prefix not registered, etc.
  )),

  -- Request Context
  user_id UUID REFERENCES auth.users(id), -- Human who triggered AI
  request_context TEXT, -- What the user asked for

  -- Timestamp
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Metadata
  metadata JSONB NOT NULL DEFAULT '{}'
);

CREATE INDEX idx_sys_ai_agent ON sys_ai_governance_log(ai_agent_id);
CREATE INDEX idx_sys_ai_action ON sys_ai_governance_log(action_type);
CREATE INDEX idx_sys_ai_time ON sys_ai_governance_log(occurred_at DESC);
CREATE INDEX idx_sys_ai_proposals ON sys_ai_governance_log(proposal_status) WHERE proposal IS NOT NULL;

-- GIN index for searching registry IDs accessed
CREATE INDEX idx_sys_ai_registry_ids ON sys_ai_governance_log USING GIN (registry_ids_accessed);

-- Immutable - no updates, no deletes
ALTER TABLE sys_ai_governance_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "AI logs are readable by admins"
  ON sys_ai_governance_log
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'role' IN ('kernel_admin', 'governance_admin')
    )
  );

CREATE POLICY "AI logs can only be inserted"
  ON sys_ai_governance_log
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

COMMENT ON TABLE sys_ai_governance_log IS 'Audit trail for AI interactions with Registry. Implements LAW-REG-001 §19 AI Governance requirements.';

-- =====================================================
-- 6. OWNER ROLE REGISTRY
-- =====================================================
-- Purpose: Registered roles for ownership validation
-- Authority: LAW-REG-001 §20 — Role-Based Ownership
-- =====================================================

CREATE TABLE IF NOT EXISTS sys_owner_role_registry (
  -- Identity
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_code TEXT NOT NULL UNIQUE, -- e.g., "ROLE_KERNEL_COUNCIL"

  -- Definition
  role_name TEXT NOT NULL,
  description TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN (
    'GLOBAL',       -- System-wide authority
    'JURISDICTION', -- Jurisdiction-specific
    'DOMAIN',       -- Domain-specific
    'TENANT'        -- Tenant-specific
  )),

  -- Capabilities
  may_create_semantic_roots BOOLEAN NOT NULL DEFAULT false,
  may_create_prefixes BOOLEAN NOT NULL DEFAULT false,
  may_create_document_types BOOLEAN NOT NULL DEFAULT false,
  may_approve_documents BOOLEAN NOT NULL DEFAULT false,

  -- Governance
  is_active BOOLEAN NOT NULL DEFAULT true,

  -- Audit Trail
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT role_code_format CHECK (role_code ~ '^ROLE_[A-Z_]+$')
);

CREATE TRIGGER sys_owner_role_update_timestamp
  BEFORE UPDATE ON sys_owner_role_registry
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS Policy
ALTER TABLE sys_owner_role_registry ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Roles are readable by all authenticated users"
  ON sys_owner_role_registry
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Roles can only be modified by kernel admins"
  ON sys_owner_role_registry
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'role' = 'kernel_admin'
    )
  );

COMMENT ON TABLE sys_owner_role_registry IS 'Registered owner roles. Personal ownership is prohibited per LAW-REG-001 §20.';

-- =====================================================
-- 7. ENFORCEMENT FUNCTIONS
-- =====================================================

-- Validate document derivation chain
CREATE OR REPLACE FUNCTION validate_document_lineage()
RETURNS TRIGGER AS $$
DECLARE
  source_level INTEGER;
  target_level INTEGER;
BEGIN
  IF NEW.relationship_type = 'DERIVES_FROM' AND NEW.target_document_id IS NOT NULL THEN
    -- Get authority levels
    SELECT dt.authority_level INTO source_level
    FROM sys_document_registry dr
    JOIN sys_document_type_registry dt ON dr.document_type = dt.type_code
    WHERE dr.document_id = NEW.document_id;

    SELECT dt.authority_level INTO target_level
    FROM sys_document_registry dr
    JOIN sys_document_type_registry dt ON dr.document_type = dt.type_code
    WHERE dr.document_id = NEW.target_document_id;

    -- Source must be same level or lower authority (higher number) than target
    IF source_level < target_level THEN
      RAISE EXCEPTION 'Authority violation: Document at level % cannot derive from document at level %',
        source_level, target_level;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_document_lineage
  BEFORE INSERT OR UPDATE ON sys_document_lineage
  FOR EACH ROW
  EXECUTE FUNCTION validate_document_lineage();

-- Validate owner role exists
CREATE OR REPLACE FUNCTION validate_owner_role()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM sys_owner_role_registry
    WHERE role_code = NEW.owner_role AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Invalid owner role: %. Role must be registered and active.', NEW.owner_role;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_owner_role
  BEFORE INSERT OR UPDATE ON sys_document_registry
  FOR EACH ROW
  EXECUTE FUNCTION validate_owner_role();

-- =====================================================
-- 8. SEED DATA: DOCUMENT TYPES
-- =====================================================

INSERT INTO sys_document_type_registry (
  type_code, type_name, pattern, purpose,
  authority_level, parent_type_code, immutable_on_approval,
  approval_role, version, kernel_version
) VALUES
  ('DOCTYPE_LAW', 'Law', 'LAW-XXX', 'Constitutional philosophy (immutable)',
   1, NULL, true, 'ROLE_KERNEL_COUNCIL', '1.0.0', '1.0.0'),
  ('DOCTYPE_LAW_REG', 'Registry Constitution', 'LAW-REG-XXX', 'Registry constitution (immutable, supreme)',
   1, 'DOCTYPE_LAW', true, 'ROLE_KERNEL_COUNCIL', '1.0.0', '1.0.0'),
  ('DOCTYPE_PRD', 'Product Requirements Document', 'PRD-XXX', 'Product intent and boundaries',
   2, 'DOCTYPE_LAW', false, 'ROLE_DOMAIN_OWNER', '1.0.0', '1.0.0'),
  ('DOCTYPE_SRS', 'System Requirements Specification', 'SRS-XXX', 'System obligations and invariants',
   3, 'DOCTYPE_PRD', false, 'ROLE_DOMAIN_OWNER', '1.0.0', '1.0.0'),
  ('DOCTYPE_ADR', 'Architecture Decision Record', 'ADR-XXX', 'Architectural choices and rationale',
   4, 'DOCTYPE_SRS', true, 'ROLE_DOMAIN_OWNER', '1.0.0', '1.0.0'),
  ('DOCTYPE_TSD', 'Technical Specification Document', 'TSD-XXX', 'Concrete technical design',
   5, 'DOCTYPE_ADR', false, 'ROLE_DOCUMENT_AUTHOR', '1.0.0', '1.0.0'),
  ('DOCTYPE_SOP', 'Standard Operating Procedure', 'SOP-XXX', 'Human execution procedures',
   6, 'DOCTYPE_TSD', false, 'ROLE_DOCUMENT_AUTHOR', '1.0.0', '1.0.0')
ON CONFLICT (type_code) DO NOTHING;

-- =====================================================
-- 9. SEED DATA: OWNER ROLES
-- =====================================================

INSERT INTO sys_owner_role_registry (
  role_code, role_name, description, scope,
  may_create_semantic_roots, may_create_prefixes,
  may_create_document_types, may_approve_documents
) VALUES
  ('ROLE_KERNEL_COUNCIL', 'Kernel Council', 'Supreme authority over Kernel-level primitives', 'GLOBAL',
   true, true, true, true),
  ('ROLE_COMPLIANCE_AUTHORITY', 'Compliance Authority', 'Authority over jurisdiction-specific concepts', 'JURISDICTION',
   false, false, false, true),
  ('ROLE_DOMAIN_OWNER', 'Domain Owner', 'Authority over domain-specific concepts', 'DOMAIN',
   false, false, false, true),
  ('ROLE_GOVERNANCE_COMMITTEE', 'Governance Committee', 'Authority over cross-domain policies', 'GLOBAL',
   false, false, false, true),
  ('ROLE_FINANCE_COUNCIL', 'Finance Council', 'Authority over finance domain concepts', 'DOMAIN',
   true, false, false, true),
  ('ROLE_OPS_COUNCIL', 'Operations Council', 'Authority over operations domain concepts', 'DOMAIN',
   true, false, false, true),
  ('ROLE_DOCUMENT_AUTHOR', 'Document Author', 'Authority to create and update documents', 'TENANT',
   false, false, false, false)
ON CONFLICT (role_code) DO NOTHING;

-- =====================================================
-- 10. SEED DATA: EXISTING DOCUMENTS
-- =====================================================

INSERT INTO sys_document_registry (
  document_id, document_type, title, file_path,
  version, status, owner_role, created_date, effective_date
) VALUES
  ('LAW-001', 'DOCTYPE_LAW', 'The Governed Flexibility System', 'LAW/LAW-001.md',
   '1.0.0', 'APPROVED', 'ROLE_KERNEL_COUNCIL', '2026-01-01', '2026-01-01'),
  ('LAW-REG-001', 'DOCTYPE_LAW_REG', 'Registry Naming Constitution', 'LAW/LAW-REG-001.md',
   '1.1.0', 'APPROVED', 'ROLE_KERNEL_COUNCIL', '2026-01-01', '2026-01-01'),
  ('PRD-001', 'DOCTYPE_PRD', 'L0 Kernel NPM Package', 'PRD/PRD-001.md',
   '1.1.0', 'IMPLEMENTED', 'ROLE_KERNEL_COUNCIL', '2026-01-01', '2026-01-01'),
  ('PRD-002', 'DOCTYPE_PRD', 'Kernel Manifest Governance', 'PRD/PRD-002.md',
   '1.0.0', 'IMPLEMENTED', 'ROLE_KERNEL_COUNCIL', '2026-01-01', '2026-01-01'),
  ('SRS-001', 'DOCTYPE_SRS', 'Governed Flexibility - Technical Requirements', 'SRS/SRS-001.md',
   '1.0.0', 'DRAFT', 'ROLE_DOMAIN_OWNER', '2026-01-01', NULL),
  ('ADR-001', 'DOCTYPE_ADR', 'Manifest Resolver Placement', 'ADR/ADR-001.md',
   '1.0.0', 'APPROVED', 'ROLE_DOMAIN_OWNER', '2026-01-01', '2026-01-01')
ON CONFLICT (document_id) DO NOTHING;

-- =====================================================
-- 11. SEED DATA: DOCUMENT LINEAGE
-- =====================================================

-- PRDs derive from LAW
INSERT INTO sys_document_lineage (document_id, relationship_type, target_document_id)
VALUES
  ('PRD-001', 'DERIVES_FROM', 'LAW-001'),
  ('PRD-002', 'DERIVES_FROM', 'LAW-REG-001'),
  ('SRS-001', 'DERIVES_FROM', 'LAW-001'),
  ('ADR-001', 'DERIVES_FROM', 'PRD-001')
ON CONFLICT DO NOTHING;

-- Documents governing registry concepts
INSERT INTO sys_document_lineage (document_id, relationship_type, target_registry_id)
VALUES
  ('LAW-REG-001', 'GOVERNS', 'CONCEPT_DOCUMENT'),
  ('PRD-001', 'GOVERNS', 'CONCEPT_TENANT')
ON CONFLICT DO NOTHING;

-- =====================================================
-- END OF DOCUMENT GOVERNANCE MIGRATION
-- =====================================================

COMMENT ON SCHEMA public IS 'Document Governance Layer instantiated. LAW-REG-001 §14-§20 implemented. Authority chain enforced.';
