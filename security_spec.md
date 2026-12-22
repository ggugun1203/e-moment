# e-Moment Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Identity & RBAC Isolation**: Users cannot self-assign `role: "admin"` or `role: "super_admin"` or escalate their `subscriptionTier` / `subscriptionStatus` on `/users/{userId}`. Only verified Super Admins / Admins in `/admins/{uid}` (or bootstrapped Super Admin email `r12.ggunawan@gmail.com` with `email_verified == true`) may modify roles, subscriptions, templates, AI providers, coupons, or platform settings.
2. **PII Isolation**: `/users/{userId}`, `/payments/{paymentId}`, `/invitations/{invitationId}/guests/{guestId}`, and `/invitations/{invitationId}/rsvps/{rsvpId}` contain PII (emails, phone numbers, transaction notes) and are strictly readable only by the document owner or verified Admin.
3. **Master Gate Relational Sync**: Subcollections `/invitations/{invitationId}/guests/{guestId}`, `rsvps/{rsvpId}`, and `wishes/{wishId}` verify parent `/invitations/{invitationId}` ownership (`ownerId == request.auth.uid`) or published status (`isPublished == true`) via `get()`.
4. **Public Invitation Boundary**: Unauthenticated visitors may ONLY read invitations where `isPublished == true`, read public wishes (`isPublic == true`), and submit RSVPs or wishes on published invitations. Draft invitations are strictly private to their owner and admins.
5. **Strict Key & Size Enforcement**: Every create enforces required + allowed keys (`hasAll` + `hasOnly`), every update enforces `isValid[Entity](incoming())` plus action-based `affectedKeys().hasOnly(...)`, every string enforces `.size()`, and every document ID enforces `isValidId()`.
6. **Terminal State Protection**: Payments in terminal states (`verified`, `rejected`, `refunded`) cannot be modified by non-admins. Customers can only create payments with `status: "pending"`.
7. **Temporal Integrity**: `createdAt` and `updatedAt` timestamps must match `request.time` on creation/update and `createdAt` is immutable on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Self-Admin Escalation**: Customer writes `/users/{uid}` with `role: "super_admin"`.
2. **Subscription Bypass**: Customer updates `/users/{uid}` changing `subscriptionTier: "enterprise"` directly.
3. **Cross-Tenant PII Read**: Customer A attempts `get` on `/users/{customerB}` or `/invitations/{invB}/guests/{g1}`.
4. **Unverified Admin Email Spoof**: Request with `email: "r12.ggunawan@gmail.com"` and `email_verified: false` attempts to read `/aiProviders`.
5. **Shadow Ghost Field Injection**: Customer creates `/invitations/{id}` with extra undocumented field `isFeaturedByAdmin: true`.
6. **Owner Spoofing**: Customer A creates `/invitations/{id}` with `ownerId: "customerB"`.
7. **ID Poisoning**: Customer creates `/invitations/../../../evil$id` or a 300-character document ID.
8. **Draft Invitation Scraping**: Public visitor lists `/invitations` without `isPublished == true` filter or attempts `get` on an unpublished invitation.
9. **Orphaned RSVP Injection**: Public visitor creates `/invitations/nonexistent/rsvps/r1` or targets an unpublished invitation.
10. **Payment Self-Verification**: Customer creates `/payments/{id}` with `status: "verified"` or updates an existing payment from `pending` to `verified`.
11. **Timestamp Forgery**: Client creates `/invitations/{id}` with backdated `createdAt` not equal to `request.time`.
12. **Customer Reading AI Provider Config**: Non-admin authenticated customer attempts `get` or `list` on `/aiProviders` or `/systemLogs`.
