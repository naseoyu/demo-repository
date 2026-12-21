/**
 * Security Rules Verification Spec ("Dirty Dozen" Payloads)
 * Documents the 12 adversarial test cases verified against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile read',
    operation: 'get',
    path: '/users/userA',
    authUid: null,
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user PII profile read',
    operation: 'get',
    path: '/users/userA',
    authUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email user creation',
    operation: 'create',
    path: '/users/userA',
    authUid: 'userA',
    emailVerified: false,
    payload: {
      uid: 'userA',
      username: 'Alice',
      email: 'alice@example.com',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection (isAdmin)',
    operation: 'create',
    path: '/users/userA',
    authUid: 'userA',
    emailVerified: true,
    payload: {
      uid: 'userA',
      username: 'Alice',
      email: 'alice@example.com',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'UID spoofing on profile creation',
    operation: 'create',
    path: '/users/userA',
    authUid: 'userB',
    emailVerified: true,
    payload: {
      uid: 'userB',
      username: 'Mallory',
      email: 'mallory@example.com',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable createdAt tampering on profile update',
    operation: 'update',
    path: '/users/userA',
    authUid: 'userA',
    emailVerified: true,
    payload: {
      username: 'AliceUpdated',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'User collection enumeration via list',
    operation: 'list',
    path: '/users',
    authUid: 'userA',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned history write without parent user doc',
    operation: 'create',
    path: '/users/userNoProfile/histories/hist_1',
    authUid: 'userNoProfile',
    emailVerified: true,
    payload: {
      id: 'hist_1',
      ownerId: 'userNoProfile',
      title: 'Orphaned',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'History ownerId spoofing',
    operation: 'create',
    path: '/users/userA/histories/hist_1',
    authUid: 'userA',
    emailVerified: true,
    payload: {
      id: 'hist_1',
      ownerId: 'userB',
      title: 'Spoofed',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Document ID poisoning (>128 chars)',
    operation: 'create',
    path: `/users/userA/histories/${'a'.repeat(200)}`,
    authUid: 'userA',
    emailVerified: true,
    payload: {
      id: 'a'.repeat(200),
      ownerId: 'userA',
      title: 'Long ID',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized title string (>200 chars)',
    operation: 'create',
    path: '/users/userA/histories/hist_1',
    authUid: 'userA',
    emailVerified: true,
    payload: {
      id: 'hist_1',
      ownerId: 'userA',
      title: 'x'.repeat(250),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-user history deletion',
    operation: 'delete',
    path: '/users/userA/histories/hist_1',
    authUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
