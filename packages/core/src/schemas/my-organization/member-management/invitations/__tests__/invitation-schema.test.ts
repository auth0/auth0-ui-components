import { describe, it, expect } from 'vitest';

import { createInvitationSchema } from '../invitation-schema';

describe('createInvitationSchema', () => {
  const invitees = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ email: `user${i}@example.com` }));

  it('should accept up to 10 invitees', () => {
    expect(createInvitationSchema.safeParse({ invitees: invitees(10) }).success).toBe(true);
  });

  it('should reject more than 10 invitees', () => {
    expect(createInvitationSchema.safeParse({ invitees: invitees(11) }).success).toBe(false);
  });
});
