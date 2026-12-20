/**
 * Dirty Dozen Security Rule Verification Spec for Kypria Realty CRM
 * Run against Firebase Emulator Suite (@firebase/rules-unit-testing) when emulator is active.
 */

export const DIRTY_DOZEN_CASES = [
  { name: '1. Unauthenticated property create', collection: 'properties', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: '2. Identity spoofing ownerId on create', collection: 'properties', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: '3. Self-assigned admin role on signup', collection: 'users', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: '4. Privilege escalation role update', collection: 'users', operation: 'update', expected: 'PERMISSION_DENIED' },
  { name: '5. Shadow ghost field injection', collection: 'properties', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: '6. Unverified email spoofing admin bypass', collection: 'inquiries', operation: 'list', expected: 'PERMISSION_DENIED' },
  { name: '7. Resource exhaustion oversized string (>160 chars title)', collection: 'properties', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: '8. ID poisoning invalid characters', collection: 'properties', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: '9. Timestamp forgery backdated createdAt', collection: 'inquiries', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: '10. Immutable ownerId reassignment on commission update', collection: 'commissions', operation: 'update', expected: 'PERMISSION_DENIED' },
  { name: '11. Terminal state bypass on paid commission', collection: 'commissions', operation: 'update', expected: 'PERMISSION_DENIED' },
  { name: '12. Blanket unscoped list scraping by non-admin', collection: 'inquiries', operation: 'list', expected: 'PERMISSION_DENIED' },
] as const;
