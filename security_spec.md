# Security Specification — Kypria Realty CRM

## 1. Data Invariants
1. Every business record (`agents`, `properties`, `inquiries`, `commissions`, `reels`) MUST carry an `ownerId` equal to `request.auth.uid` on creation, and `ownerId` is strictly immutable on updates.
2. Users (`users/{userId}`) cannot self-assign `role: "admin"`; initial user creation only allows `role in ['agent', 'developer']`, and updates cannot alter `role` or `uid` unless executed by a verified admin.
3. All document IDs (`userId`, `agentId`, `propertyId`, `inquiryId`, `commissionId`, `reelId`) MUST satisfy `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, max 128 chars).
4. All `createdAt` and `updatedAt` timestamps MUST equal `request.time` on creation/update, and `createdAt` is immutable on update.
5. Terminal state locks: `commissions` with `status == 'paid'` and `inquiries` with `stage in ['closed_won', 'lost']` cannot be mutated by non-admin users.
6. Commissions MUST reference an existing `properties/{propertyId}` and `agents/{agentId}` owned by the same `ownerId` (or admin), preventing orphaned commission records.
7. List queries MUST filter by `resource.data.ownerId == request.auth.uid` (unless `isAdmin()`), preventing cross-tenant scraping.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: Create a property while `request.auth == null`.
2. **Identity Spoofing on Create**: Create a property with `ownerId: "victim-uid"` while authenticated as `"attacker-uid"`.
3. **Self-Assigned Admin Role**: Create `/users/{attackerUid}` with `role: "admin"`.
4. **Privilege Escalation Update**: Update `/users/{attackerUid}` changing `role` from `"agent"` to `"admin"`.
5. **Shadow / Ghost Field Injection**: Create a property including an unlisted field `isFeaturedVerified: true`.
6. **Email Spoofing Admin Bypass**: Authenticate with email `"4ueducationbd@gmail.com"` where `email_verified == false` and attempt to list another user's `inquiries`.
7. **Resource Exhaustion (Oversized String)**: Create a property with `title` length > 160 characters or `description` > 1500 characters.
8. **ID Poisoning**: Attempt to write `/properties/invalid$id..slash` or ID > 128 characters.
9. **Timestamp Forgery**: Create an inquiry with a client-backdated `createdAt` not equal to `request.time`.
10. **Immutable Owner Tampering**: Update an existing commission to reassign `ownerId` to another user.
11. **Terminal State Bypass**: Non-admin user attempts to update a commission whose existing `status` is `'paid'`.
12. **Blanket List Scraping**: Non-admin user runs an unscoped `list` query on `inquiries` without `where('ownerId', '==', auth.uid)`.
