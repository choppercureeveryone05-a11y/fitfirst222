# FixItFirst Firestore Security Specification

## 1. Data Invariants
1. All user data (`UserProfile`, `SavedRepair`, `FavoriteProfessional`, `BookmarkedGuide`) is strictly private to its owning authenticated and email-verified user (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. Every subcollection document under `/users/{userId}/...` requires the parent `/users/{userId}` document to exist on creation (Master Gate).
3. `createdAt` and `uid`/`userId`/`id` are immutable after document creation; `createdAt` and `updatedAt` must equal `request.time`.
4. `SavedRepair.status` cannot be mutated once it reaches a terminal state (`completed` or `replaced`), though the owner may delete the record.
5. Every string, list, and map field enforces explicit type checks, key allowlists (`hasAll` + `hasOnly`), and upper size bounds to prevent resource exhaustion.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read on `/users/u1/repairs/r1`**: `request.auth == null`.
2. **Unverified email write on `/users/u1`**: `request.auth.token.email_verified == false`.
3. **Cross-user read on `/users/u2/repairs/r1` by `u1`**: `request.auth.uid != userId`.
4. **Shadow field injection on `/users/u1` create**: adding `isAdmin: true` outside `hasOnly`.
5. **Identity spoofing on `/users/u1/repairs/r1`**: setting `userId: "u2"` while authenticated as `u1`.
6. **Client-forged timestamp on `/users/u1/repairs/r1`**: `createdAt` set to a past ISO string instead of `request.time`.
7. **Orphaned subcollection write on `/users/u1/repairs/r1`**: creating a repair when `/users/u1` does not exist.
8. **ID poisoning on `/users/u1/repairs/bad$id!`**: document ID fails `^[a-zA-Z0-9_\-]+$` or exceeds 128 chars.
9. **Terminal state bypass on `/users/u1/repairs/r1`**: updating `status` from `completed` back to `in_progress`.
10. **Immutable field mutation on `/users/u1`**: changing `uid` or `createdAt` during an `update`.
11. **Array overflow on `/users/u1`**: passing `preferredCategories` with 11 items (> max 10) or non-string items.
12. **Blanket list query by another user**: listing `/users/u2/repairs` while authenticated as `u1`.
