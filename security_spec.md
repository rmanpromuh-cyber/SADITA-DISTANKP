# SADITA Security Specification (Phase 0)

## 1. Data Invariants
1. User profiles (`/users/{userId}`) require verified email auth; self-registration cannot assign `admin` or `operator` roles unless the user is the bootstrapped admin email (`rmanpromuh@gmail.com`).
2. Archive records (`/archives/{archiveId}`), attachments (`/archiveAttachments/{archiveId}`), Berita Acara (`/beritaAcara/{baId}`), and classification codes (`/archiveCodes/{codeId}`) may only be created or updated by active `admin` or `operator` users; deletion is restricted to `admin` (except attachments replaced/removed by `operator` or `admin`).
3. Every string, number, and array field enforces strict type and length limits synchronized with `firebase-blueprint.json`.
4. `createdBy` and `createdAt` remain immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. Optional fields (`stikerBoxPrinted`, `stikerBoxPrintedAt`, `beritaAcaraId`, `beritaAcaraNomor`, `tanggalSerahTerima`, `attachmentName`, `attachmentMime`, `photoURL`) are validated if present and guarded against arbitrary ghost fields via `hasOnly()`.

## 2. Adversarial Test Matrix ("Dirty Dozen")
1. Unauthenticated read/list on `/archives` -> `PERMISSION_DENIED`
2. Unverified email (`email_verified == false`) attempting admin check or write -> `PERMISSION_DENIED`
3. Non-admin self-registration attempting `role: "admin"` -> `PERMISSION_DENIED`
4. `viewer` user attempting `create`/`update` on `/archives` or `/archiveCodes` -> `PERMISSION_DENIED`
5. `operator` user attempting `delete` on `/archives` or `/beritaAcara` -> `PERMISSION_DENIED`
6. Non-owner reading another user's PII doc `/users/{otherUid}` -> `PERMISSION_DENIED`
7. Shadow/Ghost field injection (e.g., `isAdminOverride: true`) on `/archives` create or update -> `PERMISSION_DENIED`
8. Spoofed `createdBy` UID not matching `request.auth.uid` on create -> `PERMISSION_DENIED`
9. Client-forged `createdAt` or `updatedAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`
10. Resource exhaustion: 2KB+ document ID or 500KB+ `uraianMasalah` string -> `PERMISSION_DENIED`
11. Invalid `stikerBoxPrinted: "yes"` (wrong type) or oversized `stikerBoxPrintedAt` (> 32 chars) -> `PERMISSION_DENIED`
12. `beritaAcara` with empty or >100 `archiveIds` list -> `PERMISSION_DENIED`
