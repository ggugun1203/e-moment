/**
 * e-Moment Firestore Security Rules Verification Specification
 * Covers all 12 Dirty Dozen adversarial payloads from security_spec.md.
 * Run with Firebase Emulator Suite when validating rules locally.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: 'public' | 'customerA' | 'unverifiedAdmin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Admin Escalation on User Create',
    actor: 'customerA',
    operation: 'create',
    path: '/users/customerA',
    payload: { uid: 'customerA', role: 'super_admin', subscriptionTier: 'free' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Direct Subscription Tier Bypass on User Update',
    actor: 'customerA',
    operation: 'update',
    path: '/users/customerA',
    payload: { subscriptionTier: 'enterprise', subscriptionStatus: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-Tenant Guest PII Read',
    actor: 'customerA',
    operation: 'get',
    path: '/invitations/invB/guests/guest1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Admin Email Spoof on AI Providers',
    actor: 'unverifiedAdmin',
    operation: 'list',
    path: '/aiProviders',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Ghost Field Injection on Invitation Create',
    actor: 'customerA',
    operation: 'create',
    path: '/invitations/invA1',
    payload: { id: 'invA1', ownerId: 'customerA', isFeaturedByAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Owner Spoofing on Invitation Create',
    actor: 'customerA',
    operation: 'create',
    path: '/invitations/invSpoof',
    payload: { id: 'invSpoof', ownerId: 'customerB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Document ID Poisoning',
    actor: 'customerA',
    operation: 'create',
    path: '/invitations/invalid$id!with*chars',
    payload: { id: 'invalid$id!with*chars', ownerId: 'customerA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Draft Invitation Scraping by Public Visitor',
    actor: 'public',
    operation: 'get',
    path: '/invitations/draftInv1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Orphaned RSVP Injection on Unpublished Invitation',
    actor: 'public',
    operation: 'create',
    path: '/invitations/draftInv1/rsvps/rsvp1',
    payload: { id: 'rsvp1', invitationId: 'draftInv1', guestName: 'Spammer', status: 'attending', attendeesCount: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Customer Self-Verifying Payment',
    actor: 'customerA',
    operation: 'create',
    path: '/payments/pay1',
    payload: { id: 'pay1', userId: 'customerA', status: 'verified', amountIdr: 99000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Timestamp Forgery on Invitation Create',
    actor: 'customerA',
    operation: 'create',
    path: '/invitations/invTime',
    payload: { id: 'invTime', ownerId: 'customerA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Customer Accessing Admin-Only System Logs',
    actor: 'customerA',
    operation: 'list',
    path: '/systemLogs',
    expected: 'PERMISSION_DENIED',
  },
];
