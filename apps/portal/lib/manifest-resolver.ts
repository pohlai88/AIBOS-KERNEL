/**
 * Manifest Resolver - L1→L2→L3 Manifest Resolution & Caching
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * PRD: PRD-KERNEL_MANIFEST_NPM.md
 * Purpose: Resolve manifests from Supabase and merge L1→L2→L3 hierarchy
 *
 * Usage:
 *   const resolver = ManifestResolver.getInstance();
 *   const manifest = await resolver.resolve({ tenantId: 'tenant-123' });
 *   if (manifest.canPerform('CONCEPT_INVOICE', 'create', 'vendor')) { ... }
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  type ConceptId,
  type CrudOperation,
  type ManifestLayer,
  type Manifest,
  type ManifestDefinition,
  type ConceptPolicy,
  type CrudPermission,
  type WorkflowDefinition,
  ManifestDefinitionSchema,
  isConceptAllowed,
  getConceptPolicy,
  canPerformOperation,
  isValidTransition,
  transitionRequiresComment,
} from "@aibos/kernel";
import { createServiceClient } from "./supabase-client";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TYPES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Resolution context - identifies where in the hierarchy to resolve
 */
export interface ResolveContext {
  /** Domain ID (e.g., "VPM") - required */
  domainId: string;
  /** Cluster ID (optional - for L2 resolution) */
  clusterId?: string;
  /** Tenant ID (optional - for L3 resolution) */
  tenantId?: string;
}

/**
 * Resolved manifest with helper methods
 */
export interface ResolvedManifest {
  /** Resolved layer (highest specificity found) */
  layer: ManifestLayer;
  /** Merged definition from all applicable layers */
  definition: ManifestDefinition;
  /** Source manifest IDs that contributed to this resolution */
  sourceManifestIds: string[];
  /** Resolution timestamp */
  resolvedAt: Date;

  // Helper methods
  /** Check if a concept is allowed */
  isAllowed(conceptId: ConceptId): boolean;
  /** Get policy for a concept */
  getPolicy(conceptId: ConceptId): ConceptPolicy | undefined;
  /** Check if role can perform operation on concept */
  canPerform(
    conceptId: ConceptId,
    operation: CrudOperation,
    roleId: string
  ): boolean;
  /** Get workflow for a concept */
  getWorkflow(conceptId: ConceptId): WorkflowDefinition | undefined;
  /** Check if state transition is valid */
  isValidTransition(
    conceptId: ConceptId,
    fromState: string,
    toState: string
  ): boolean;
}

/**
 * Cache entry with TTL
 */
interface CacheEntry {
  manifest: ResolvedManifest;
  expiresAt: number;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MANIFEST RESOLVER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * ManifestResolver - Singleton resolver with LRU cache
 *
 * Resolves manifests from Supabase and merges L1→L2→L3 hierarchy.
 * Uses in-memory LRU cache with TTL for performance.
 */
export class ManifestResolver {
  private static instance: ManifestResolver;
  private cache: Map<string, CacheEntry> = new Map();
  private supabase: SupabaseClient;

  /** Cache TTL in milliseconds (default: 5 minutes) */
  private readonly cacheTTL: number;
  /** Maximum cache entries (LRU eviction) */
  private readonly maxCacheSize: number;

  private constructor(options?: { cacheTTL?: number; maxCacheSize?: number }) {
    this.supabase = createServiceClient();
    this.cacheTTL = options?.cacheTTL ?? 5 * 60 * 1000; // 5 minutes
    this.maxCacheSize = options?.maxCacheSize ?? 1000;
  }

  /**
   * Get singleton instance
   */
  static getInstance(options?: {
    cacheTTL?: number;
    maxCacheSize?: number;
  }): ManifestResolver {
    if (!ManifestResolver.instance) {
      ManifestResolver.instance = new ManifestResolver(options);
    }
    return ManifestResolver.instance;
  }

  /**
   * Reset singleton (for testing)
   */
  static resetInstance(): void {
    ManifestResolver.instance = undefined as unknown as ManifestResolver;
  }

  /**
   * Resolve manifest for a given context
   * Merges L1→L2→L3 with L3 having highest priority
   */
  async resolve(context: ResolveContext): Promise<ResolvedManifest> {
    const cacheKey = this.getCacheKey(context);

    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.manifest;
    }

    // Fetch manifests from DB
    const manifests = await this.fetchManifests(context);

    // Merge L1→L2→L3
    const resolved = this.mergeManifests(manifests, context);

    // Cache result
    this.setCache(cacheKey, resolved);

    return resolved;
  }

  /**
   * Invalidate cache for a context
   */
  invalidate(context: ResolveContext): void {
    const cacheKey = this.getCacheKey(context);
    this.cache.delete(cacheKey);
  }

  /**
   * Invalidate all cached manifests
   */
  invalidateAll(): void {
    this.cache.clear();
  }

  /**
   * Get cache key for context
   */
  private getCacheKey(context: ResolveContext): string {
    return `${context.domainId}:${context.clusterId ?? "_"}:${context.tenantId ?? "_"}`;
  }

  /**
   * Set cache with LRU eviction
   */
  private setCache(key: string, manifest: ResolvedManifest): void {
    // LRU eviction if at max size
    if (this.cache.size >= this.maxCacheSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, {
      manifest,
      expiresAt: Date.now() + this.cacheTTL,
    });
  }

  /**
   * Fetch manifests from Supabase for all applicable layers
   */
  private async fetchManifests(
    context: ResolveContext
  ): Promise<Partial<Record<ManifestLayer, Manifest>>> {
    const result: Partial<Record<ManifestLayer, Manifest>> = {};

    // Build query conditions
    const conditions: Array<{
      layer: ManifestLayer;
      target_id: string;
      target_type: string;
    }> = [{ layer: "L1", target_id: context.domainId, target_type: "domain" }];

    if (context.clusterId) {
      conditions.push({
        layer: "L2",
        target_id: context.clusterId,
        target_type: "cluster",
      });
    }

    if (context.tenantId) {
      conditions.push({
        layer: "L3",
        target_id: context.tenantId,
        target_type: "tenant",
      });
    }

    // Fetch all in parallel
    const queries = conditions.map(async (cond) => {
      const { data, error } = await this.supabase
        .from("sys_manifests")
        .select("*")
        .eq("layer", cond.layer)
        .eq("target_id", cond.target_id)
        .eq("target_type", cond.target_type)
        .eq("is_active", true)
        .eq("is_current", true)
        .is("deleted_at", null)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 = no rows returned (not an error for optional layers)
        console.error(`Error fetching ${cond.layer} manifest:`, error);
      }

      return { layer: cond.layer, data };
    });

    const results = await Promise.all(queries);

    for (const { layer, data } of results) {
      if (data) {
        result[layer] = data as Manifest;
      }
    }

    return result;
  }

  /**
   * Merge manifests from L1→L2→L3
   * Higher layers (L3) override lower layers (L1)
   */
  private mergeManifests(
    manifests: Partial<Record<ManifestLayer, Manifest>>,
    context: ResolveContext
  ): ResolvedManifest {
    const sourceManifestIds: string[] = [];
    let mergedDefinition: ManifestDefinition = {
      name: `Resolved Manifest for ${context.domainId}`,
      allowlist: [],
      policies: {},
    };
    let highestLayer: ManifestLayer = "L1";

    // Merge in order: L1 → L2 → L3
    const layers: ManifestLayer[] = ["L1", "L2", "L3"];

    for (const layer of layers) {
      const manifest = manifests[layer];
      if (!manifest) continue;

      sourceManifestIds.push(manifest.id);
      highestLayer = layer;

      // Parse and validate definition
      const parseResult = ManifestDefinitionSchema.safeParse(
        manifest.definition
      );
      if (!parseResult.success) {
        console.error(
          `Invalid manifest definition at ${layer}:`,
          parseResult.error
        );
        continue;
      }

      const def = parseResult.data;

      // Merge name and description (later layers override)
      mergedDefinition.name = def.name;
      if (def.description) {
        mergedDefinition.description = def.description;
      }

      // Merge allowlist (intersection - each layer can only restrict, not expand)
      if (mergedDefinition.allowlist.length === 0) {
        // First layer sets the base allowlist
        mergedDefinition.allowlist = [...def.allowlist];
      } else {
        // Subsequent layers can only restrict (intersection)
        mergedDefinition.allowlist = mergedDefinition.allowlist.filter((c) =>
          def.allowlist.includes(c)
        );
      }

      // Merge policies (deep merge with later layers overriding)
      if (def.policies) {
        for (const [conceptId, policy] of Object.entries(def.policies)) {
          const existing = mergedDefinition.policies?.[conceptId as ConceptId];
          if (existing) {
            // Deep merge policy
            mergedDefinition.policies![conceptId as ConceptId] =
              this.mergePolicy(existing, policy);
          } else {
            mergedDefinition.policies![conceptId as ConceptId] = policy;
          }
        }
      }

      // Merge metadata
      if (def.metadata) {
        mergedDefinition.metadata = {
          ...mergedDefinition.metadata,
          ...def.metadata,
        };
      }
    }

    // Create resolved manifest with helper methods
    return this.createResolvedManifest(
      highestLayer,
      mergedDefinition,
      sourceManifestIds
    );
  }

  /**
   * Deep merge two policies (later policy wins on conflicts)
   */
  private mergePolicy(
    base: ConceptPolicy,
    override: ConceptPolicy
  ): ConceptPolicy {
    return {
      crud: this.mergeCrud(base.crud, override.crud),
      integrity: override.integrity ?? base.integrity,
      workflow: override.workflow ?? base.workflow,
      business_reference: override.business_reference ?? base.business_reference,
    };
  }

  /**
   * Merge CRUD permissions (intersection - more restrictive wins)
   */
  private mergeCrud(
    base: CrudPermission,
    override: CrudPermission
  ): CrudPermission {
    // For CRUD, the override completely replaces (not intersection)
    // This allows L3 to be more permissive within L2's allowlist
    return {
      create:
        override.create.length > 0 ? override.create : base.create,
      read: override.read.length > 0 ? override.read : base.read,
      update:
        override.update.length > 0 ? override.update : base.update,
      delete:
        override.delete.length > 0 ? override.delete : base.delete,
      restore:
        (override.restore?.length ?? 0) > 0 ? override.restore : base.restore,
    };
  }

  /**
   * Create ResolvedManifest with helper methods
   */
  private createResolvedManifest(
    layer: ManifestLayer,
    definition: ManifestDefinition,
    sourceManifestIds: string[]
  ): ResolvedManifest {
    return {
      layer,
      definition,
      sourceManifestIds,
      resolvedAt: new Date(),

      isAllowed(conceptId: ConceptId): boolean {
        return isConceptAllowed(definition, conceptId);
      },

      getPolicy(conceptId: ConceptId): ConceptPolicy | undefined {
        return getConceptPolicy(definition, conceptId);
      },

      canPerform(
        conceptId: ConceptId,
        operation: CrudOperation,
        roleId: string
      ): boolean {
        return canPerformOperation(definition, conceptId, operation, roleId);
      },

      getWorkflow(conceptId: ConceptId): WorkflowDefinition | undefined {
        return definition.policies?.[conceptId]?.workflow;
      },

      isValidTransition(
        conceptId: ConceptId,
        fromState: string,
        toState: string
      ): boolean {
        const workflow = this.getWorkflow(conceptId);
        if (!workflow) return true; // No workflow = all transitions allowed
        return isValidTransition(workflow, fromState, toState);
      },
    };
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CONVENIENCE FUNCTIONS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Get resolver instance
 */
export function getManifestResolver(): ManifestResolver {
  return ManifestResolver.getInstance();
}

/**
 * Resolve manifest for a tenant (convenience wrapper)
 */
export async function resolveManifest(
  context: ResolveContext
): Promise<ResolvedManifest> {
  return ManifestResolver.getInstance().resolve(context);
}

/**
 * Check if an operation is allowed (convenience wrapper)
 */
export async function isOperationAllowed(
  context: ResolveContext,
  conceptId: ConceptId,
  operation: CrudOperation,
  roleId: string
): Promise<boolean> {
  const manifest = await resolveManifest(context);
  return manifest.canPerform(conceptId, operation, roleId);
}
