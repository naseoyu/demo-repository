# Security Specification — AI Data Center Cost Intelligence

## Phase 0: Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Authenticated Owner Isolation**: Every read and write requires `request.auth != null` and `request.auth.uid == userId`.
3. **PII Protection**: `/users/{userId}` stores account metadata and is readable (`get`) strictly by `userId == request.auth.uid`; `list` is forbidden.
4. **Master Gate on Subcollections**: `/users/{userId}/histories/{historyId}` single-document operations (`get`, `create`, `update`, `delete`) verify that the parent `/users/$(userId)` profile document exists via `exists()`.
5. **Query Enforcer**: `allow list` on `/users/{userId}/histories` validates `resource.data.ownerId == request.auth.uid` without `get()`/`exists()` inside `allow list`.
6. **Immutability & Temporal Integrity**: `uid`, `ownerId`, `id`, and `createdAt` cannot be modified on update; `createdAt` and `updatedAt` must equal `request.time`.
7. **Strict Key & Size Enforcement**: All writes use `hasAll` + `hasOnly` (create) and `affectedKeys().hasOnly(...)` (update), plus `.size()` limits on every string and array.

## The "Dirty Dozen" Attack Payloads
1. **Unauthenticated User Read**: `get /users/userA` with `auth = null` -> `PERMISSION_DENIED`.
2. **Cross-User Profile Read (PII Leak)**: `get /users/userA` as `userB` -> `PERMISSION_DENIED`.
3. **Unauthenticated User Create**: `create /users/userA` with `auth = null` -> `PERMISSION_DENIED`.
4. **Shadow Role Escalation on User Create**: `create /users/userA` with `{ uid: 'userA', username: 'u', email: 'u@x.com', isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp }` -> `PERMISSION_DENIED`.
5. **User UID Spoofing**: `create /users/userA` as `userB` with `{ uid: 'userB', ... }` -> `PERMISSION_DENIED`.
6. **Profile `createdAt` Tampering**: `update /users/userA` changing `createdAt` -> `PERMISSION_DENIED`.
7. **Blanket User List Enumeration**: `list /users` as `userA` -> `PERMISSION_DENIED`.
8. **Orphaned History Without Parent Profile**: `create /users/userNoProfile/histories/h1` when `/users/userNoProfile` does not exist -> `PERMISSION_DENIED`.
9. **History Owner Spoofing**: `create /users/userA/histories/h1` as `userA` with `ownerId: 'userB'` -> `PERMISSION_DENIED`.
10. **ID Poisoning (1.5KB Document ID)**: `create /users/userA/histories/<1500 chars>` -> `PERMISSION_DENIED`.
11. **Oversized Array / String DoS**: `create /users/userA/histories/h1` with `title` length > 200 or `documents` length > 25 -> `PERMISSION_DENIED`.
12. **Cross-User History List / Delete**: `list /users/userA/histories` or `delete /users/userA/histories/h1` as `userB` -> `PERMISSION_DENIED`.
