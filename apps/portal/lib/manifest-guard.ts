/**
 * Manifest Guard - API-Level Enforcement Middleware
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * PRD: PRD-KERNEL_MANIFEST_NPM.md
 * ADR: ADR-001-MANIFEST-RESOLVER-PLACEMENT.md
 * Purpose: Enforce manifest governance at the API layer
 *
 * This guard:
 * 1. Extracts tenant context from request
 * 2. Resolves the applicable manifest (L1→L2→L3)
 * 3. Validates concept access against allowlist
 * 4. Checks CRUD-S permissions against user role
 * 5. Blocks unauthorized requests with 403
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

import type { ConceptId, CrudOperation } from "@aibos/kernel";
import { type NextRequest, NextResponse } from "next/server";
import {
  ManifestResolver,
  type ResolveContext,
  type ResolvedManifest,
} from "./manifest-resolver";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TYPES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Request context extracted from headers/cookies
 */
export interface RequestContext {
  /** Domain ID (e.g., "VPM") */
  domainId: string;
  /** Cluster ID (optional) */
  clusterId?: string;
  /** Tenant ID */
  tenantId?: string;
  /** User's role ID */
  roleId?: string;
  /** User ID (for audit) */
  userId?: string;
}

/**
 * Route mapping - maps URL patterns to concepts and operations
 */
export interface RouteMapping {
  /** URL pattern (regex or exact match) */
  pattern: string | RegExp;
  /** Concept this route operates on */
  conceptId: ConceptId;
  /** HTTP method to CRUD-S operation mapping */
  operations: Partial<Record<string, CrudOperation>>;
}

/**
 * Guard result
 */
export interface GuardResult {
  allowed: boolean;
  reason?: string;
  manifest?: ResolvedManifest;
  context?: RequestContext;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ROUTE MAPPINGS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * HTTP method to CRUD-S operation mapping (default)
 */
const DEFAULT_METHOD_OPERATIONS: Record<string, CrudOperation> = {
  GET: "read",
  POST: "create",
  PUT: "update",
  PATCH: "update",
  DELETE: "delete",
};

/**
 * Route to concept mappings
 * Add new routes here as the API expands
 */
const ROUTE_MAPPINGS: RouteMapping[] = [
  // Invoice routes
  {
    pattern: /^\/api\/invoices/,
    conceptId: "CONCEPT_INVOICE",
    operations: DEFAULT_METHOD_OPERATIONS,
  },
  // Vendor routes
  {
    pattern: /^\/api\/vendors/,
    conceptId: "CONCEPT_VENDOR",
    operations: DEFAULT_METHOD_OPERATIONS,
  },
  // Payment routes
  {
    pattern: /^\/api\/payments/,
    conceptId: "CONCEPT_PAYMENT",
    operations: DEFAULT_METHOD_OPERATIONS,
  },
  // Case routes
  {
    pattern: /^\/api\/cases/,
    conceptId: "CONCEPT_CASE",
    operations: DEFAULT_METHOD_OPERATIONS,
  },
  // Claim routes
  {
    pattern: /^\/api\/claims/,
    conceptId: "CONCEPT_CLAIM",
    operations: DEFAULT_METHOD_OPERATIONS,
  },
  // Company routes
  {
    pattern: /^\/api\/companies/,
    conceptId: "CONCEPT_COMPANY",
    operations: DEFAULT_METHOD_OPERATIONS,
  },
  // Document routes
  {
    pattern: /^\/api\/documents/,
    conceptId: "CONCEPT_DOCUMENT",
    operations: DEFAULT_METHOD_OPERATIONS,
  },
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PERFORMANCE OPTIMIZATION: Pre-computed route index
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Pre-computed route segment index for O(1) lookups
 * Maps the first path segment after /api/ to the route mapping
 */
const ROUTE_SEGMENT_INDEX: Map<string, RouteMapping> = new Map();

// Build the index at module load time (happens once)
for (const mapping of ROUTE_MAPPINGS) {
  // Extract the segment from regex pattern like /^\/api\/invoices/
  const patternStr =
    typeof mapping.pattern === "string"
      ? mapping.pattern
      : mapping.pattern.source;

  // Extract segment: /^\/api\/invoices/ -> "invoices"
  const match = patternStr.match(/^(?:\^)?\\?\/api\\?\/([\w-]+)/);
  if (match) {
    ROUTE_SEGMENT_INDEX.set(match[1], mapping);
  }
}

/**
 * Exempt path prefixes (pre-sorted by length for fast matching)
 */
const EXEMPT_PATH_PREFIXES = [
  "/api/aibos-css",
  "/api/analytics",
  "/api/health",
  "/api/status",
  "/api/auth",
] as const;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// HEADER CONSTANTS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Header names for context extraction */
const HEADERS = {
  DOMAIN_ID: "x-domain-id",
  CLUSTER_ID: "x-cluster-id",
  TENANT_ID: "x-tenant-id",
  ROLE_ID: "x-role-id",
  USER_ID: "x-user-id",
} as const;

/** Default domain when not specified */
const DEFAULT_DOMAIN = "VPM";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MANIFEST GUARD
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * ManifestGuard - Enforces manifest governance at API layer
 */
export class ManifestGuard {
  private resolver: ManifestResolver;
  private routeMappings: RouteMapping[];

  constructor(options?: { routeMappings?: RouteMapping[] }) {
    this.resolver = ManifestResolver.getInstance();
    this.routeMappings = options?.routeMappings ?? ROUTE_MAPPINGS;
  }

  /**
   * Extract request context from headers
   */
  extractContext(request: NextRequest): RequestContext {
    return {
      domainId: request.headers.get(HEADERS.DOMAIN_ID) ?? DEFAULT_DOMAIN,
      clusterId: request.headers.get(HEADERS.CLUSTER_ID) ?? undefined,
      tenantId: request.headers.get(HEADERS.TENANT_ID) ?? undefined,
      roleId: request.headers.get(HEADERS.ROLE_ID) ?? undefined,
      userId: request.headers.get(HEADERS.USER_ID) ?? undefined,
    };
  }

  /**
   * Find route mapping for a pathname using optimized O(1) index lookup
   */
  findRouteMapping(pathname: string): RouteMapping | undefined {
    // Fast path: extract segment and use index
    // /api/invoices/123 -> "invoices"
    const segments = pathname.split("/");
    if (segments.length >= 3 && segments[1] === "api") {
      const segment = segments[2];
      const indexed = ROUTE_SEGMENT_INDEX.get(segment);
      if (indexed) {
        return indexed;
      }
    }

    // Fallback: O(n) regex matching for complex patterns
    return this.routeMappings.find((mapping) => {
      if (typeof mapping.pattern === "string") {
        return pathname.startsWith(mapping.pattern);
      }
      return mapping.pattern.test(pathname);
    });
  }

  /**
   * Check if request is allowed by manifest
   */
  async check(request: NextRequest): Promise<GuardResult> {
    const pathname = request.nextUrl.pathname;
    const method = request.method;

    // Find route mapping
    const mapping = this.findRouteMapping(pathname);
    if (!mapping) {
      // No mapping = not governed by manifest (allow)
      return { allowed: true, reason: "Route not governed by manifest" };
    }

    // Get operation for HTTP method
    const operation = mapping.operations[method];
    if (!operation) {
      // No operation mapping = not governed (allow)
      return { allowed: true, reason: `Method ${method} not governed` };
    }

    // Extract context
    const context = this.extractContext(request);

    // Resolve manifest
    const resolveContext: ResolveContext = {
      domainId: context.domainId,
      clusterId: context.clusterId,
      tenantId: context.tenantId,
    };

    try {
      const manifest = await this.resolver.resolve(resolveContext);

      // Check if concept is allowed
      if (!manifest.isAllowed(mapping.conceptId)) {
        return {
          allowed: false,
          reason: `Concept ${mapping.conceptId} not in allowlist for ${context.domainId}`,
          manifest,
          context,
        };
      }

      // Check if operation is permitted for role
      const roleId = context.roleId ?? "anonymous";
      if (!manifest.canPerform(mapping.conceptId, operation, roleId)) {
        return {
          allowed: false,
          reason: `Role ${roleId} cannot ${operation} on ${mapping.conceptId}`,
          manifest,
          context,
        };
      }

      // Allowed
      return {
        allowed: true,
        manifest,
        context,
      };
    } catch (error) {
      // Manifest resolution failed - fail open or closed based on config
      console.error("Manifest resolution failed:", error);

      // Default: fail closed (deny access if manifest can't be resolved)
      return {
        allowed: false,
        reason: "Manifest resolution failed",
        context,
      };
    }
  }

  /**
   * Create 403 Forbidden response
   */
  createForbiddenResponse(result: GuardResult): NextResponse {
    return NextResponse.json(
      {
        error: "Forbidden",
        code: "MANIFEST_VIOLATION",
        message: result.reason ?? "Access denied by manifest policy",
        domain: result.context?.domainId,
        tenant: result.context?.tenantId,
      },
      { status: 403 }
    );
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MIDDLEWARE FUNCTION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Singleton guard instance */
let guardInstance: ManifestGuard | null = null;

/**
 * Get or create guard instance
 */
function getGuard(): ManifestGuard {
  if (!guardInstance) {
    guardInstance = new ManifestGuard();
  }
  return guardInstance;
}

/**
 * Manifest guard middleware function
 * Use this in your Next.js middleware
 *
 * @example
 * ```typescript
 * import { manifestGuardMiddleware } from './lib/manifest-guard';
 *
 * export async function middleware(request: NextRequest) {
 *   // Run manifest guard for API routes
 *   if (request.nextUrl.pathname.startsWith('/api/')) {
 *     const guardResult = await manifestGuardMiddleware(request);
 *     if (guardResult) return guardResult; // Returns 403 if denied
 *   }
 *   return NextResponse.next();
 * }
 * ```
 */
export async function manifestGuardMiddleware(
  request: NextRequest
): Promise<NextResponse | null> {
  const guard = getGuard();
  const result = await guard.check(request);

  if (!result.allowed) {
    console.warn(
      `[ManifestGuard] Blocked: ${request.method} ${request.nextUrl.pathname} - ${result.reason}`
    );
    return guard.createForbiddenResponse(result);
  }

  return null; // Allow request to continue
}

/**
 * Check if a path should be guarded (optimized)
 * Uses pre-computed exempt prefixes for fast O(1) checks
 */
export function shouldGuardPath(pathname: string): boolean {
  // Fast path: only guard API routes
  if (!pathname.startsWith("/api/")) {
    return false;
  }

  // Fast path: check exempt prefixes using pre-computed list
  // Extract segment for quick check: /api/health -> "health"
  const segments = pathname.split("/");
  if (segments.length >= 3) {
    const segment = segments[2];
    // Quick segment check against known exempts
    if (
      segment === "health" ||
      segment === "status" ||
      segment === "auth" ||
      segment === "aibos-css" ||
      segment === "analytics"
    ) {
      return false;
    }
  }

  // Default: guard the path
  return true;
}
