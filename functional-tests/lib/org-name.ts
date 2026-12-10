// scripts/cleanup-stale-resources.ts deletes leaked orgs by this pattern, so keep the two in sync.
export function generateOrgName(): string {
  const suffix = Math.random().toString(36).slice(2, 8);
  return `ci-org-${Date.now()}-${suffix}`;
}
