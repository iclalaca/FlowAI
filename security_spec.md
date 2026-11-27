# FlowAI Firestore Security Specification

## Data Invariants
1. **Strict Ownership Isolation**: Every document under `/users/{userId}`, `/users/{userId}/customArticles/{articleId}`, `/users/{userId}/readArticles/{articleId}`, and `/users/{userId}/vocabulary/{wordId}` belongs exclusively to `userId`. Cross-user reads, lists, creates, updates, and deletes are forbidden.
2. **Verified Email Identity**: Write operations require `request.auth != null && request.auth.token.email_verified == true`, and incoming `uid`/`userId` fields must match `request.auth.uid`.
3. **Strict Schema & Bounds Enforcement**: Every document creation and update enforces exact allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), valid string lengths, bounded `paragraphs` arrays (`1..50` items), and valid enum values.
4. **Server Timestamp Integrity**: `createdAt`, `updatedAt`, `readAt`, and `savedAt` must equal `request.time`. `createdAt` and owner UIDs are immutable after creation.
5. **Path Variable Hardening**: All path IDs (`userId`, `articleId`, `wordId`) must match `^[a-zA-Z0-9_-]+$` and be `<= 128` characters.

## Dirty Dozen Adversarial Payloads
1. **Cross-User Profile Read**: Unauthenticated or different-user `get` on `/users/otherUid` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Creating `/users/{uid}/vocabulary/{id}` when `email_verified == false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: Creating `/users/{uid}/customArticles/{id}` with `userId: "victimUid"` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Creating `/users/{uid}` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Creating `/users/{uid}/vocabulary/invalid..id/slash` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Creating `/users/{uid}/vocabulary/{id}` with a backdated `savedAt` timestamp instead of `request.time` -> `PERMISSION_DENIED`.
7. **Unbounded Paragraph Array DoS**: Creating `/users/{uid}/customArticles/{id}` with 51 paragraphs or an empty array -> `PERMISSION_DENIED`.
8. **Type Poisoning in Array**: Creating `/users/{uid}/customArticles/{id}` with `paragraphs: [12345]` -> `PERMISSION_DENIED`.
9. **Invalid Category Enum**: Creating `/users/{uid}/customArticles/{id}` with `category: "Unknown"` -> `PERMISSION_DENIED`.
10. **Oversized Title Payload**: Creating `/users/{uid}/customArticles/{id}` with a 500-character title -> `PERMISSION_DENIED`.
11. **Immutable Owner Mutation on Update**: Updating `/users/{uid}` to change `uid` or `createdAt` -> `PERMISSION_DENIED`.
12. **Blanket Collection Scraping**: Listing `/users/{otherUid}/vocabulary` from another account -> `PERMISSION_DENIED`.
