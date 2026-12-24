# MitraDesk Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict PII Ownership Isolation**: Every retailer, lead, and call log contains phone numbers and personal details (PII). All read (`get`, `list`) and write (`create`, `update`, `delete`) operations under `/users/{userId}/...` are strictly restricted to the authenticated, email-verified user whose `request.auth.uid == userId` AND whose document `ownerId == request.auth.uid`.
2. **Master Gate Enforcement**: No subcollection write (`retailers`, `leads`, `callLogs`) may succeed unless the parent `/users/{userId}` document exists.
3. **Immutable Audit Fields**: `ownerId` and `createdAt` can never change after creation; `createdAt == request.time` on create and `updatedAt == request.time` on both create and update.
4. **Terminal State Lock on Converted Leads**: Once a `Lead` document has `status == 'converted'`, no further updates are permitted so onboarding history cannot be tampered with.
5. **Strict Key & Size Boundaries**: No shadow/ghost fields allowed (`keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update). Every string and bounded array (`customCompanies.size() <= 20`) enforces strict `.size()` and regex limits.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Cross-User Retailer Read**: User B attempts `get` on `/users/userA/retailers/r1`.
2. **Blanket List Scraping**: User B attempts `list` on `/users/userA/retailers` without matching `ownerId`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` creates a retailer.
4. **Identity Spoofing on Create**: User A writes `/users/userA/retailers/r1` with `ownerId: "userB"`.
5. **Shadow / Ghost Field Injection**: User A adds `{ ..., isAdmin: true }` when creating a retailer.
6. **Oversized ID Poisoning**: User A writes `/users/userA/retailers/<200-char-id>`.
7. **Invalid Mobile Format**: User A submits `mobile: "abc123"` instead of `^[0-9]{10,15}$`.
8. **Backdated Client Timestamp**: User A sets `createdAt` to a client timestamp instead of `request.time`.
9. **Immutable Field Mutation**: User A updates `ownerId` or `createdAt` on an existing retailer.
10. **Terminal Converted Lead Tampering**: User A updates a lead whose `existing().status == 'converted'`.
11. **Value Poisoning on Allowed Key**: User A updates `details` with a 5000-char string (exceeding `maxLength: 1000`).
12. **Unbounded Array Exhaustion**: User A updates `customCompanies` with 25 elements (exceeding `<= 20`) or non-string first element.
