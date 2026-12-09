import { createPermissionResolver } from '@auth0/universal-components-core';
import { render, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCoreClient } from '@/hooks/shared/use-core-client';
import { usePermissions } from '@/hooks/shared/use-permissions';
import { PermissionProvider } from '@/providers/permission-provider';
import { createMockCoreClient } from '@/tests/utils/__mocks__/core/core-client.mocks';

vi.mock('@/hooks/shared/use-core-client', () => ({
  useCoreClient: vi.fn(),
}));

const mockUseCoreClient = vi.mocked(useCoreClient);

const renderPermissions = (isAuthenticated = true) => {
  const wrapper = ({ children }: React.PropsWithChildren) => (
    <PermissionProvider isAuthenticated={isAuthenticated}>{children}</PermissionProvider>
  );
  return renderHook(() => usePermissions(), { wrapper });
};

describe('PermissionProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('when permissions are fetched successfully', () => {
    it('exposes them to descendants', async () => {
      const mockCoreClient = createMockCoreClient();
      const mockGetPermissions = vi
        .fn()
        .mockResolvedValue(['read:my_org:members', 'delete:my_org:memberships']);
      mockCoreClient.getPermissionApiClient = vi.fn().mockReturnValue({
        getPermissions: mockGetPermissions,
      });
      mockUseCoreClient.mockReturnValue({ coreClient: mockCoreClient });

      const { result } = renderPermissions(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.permissions).toEqual([
        'read:my_org:members',
        'delete:my_org:memberships',
      ]);
      expect(mockGetPermissions).toHaveBeenCalledTimes(1);
    });
  });

  describe('when no descendant reads permissions', () => {
    it('does not fetch them', async () => {
      const mockCoreClient = createMockCoreClient();
      const mockGetPermissions = vi.fn().mockResolvedValue(['read:my_org:members']);
      mockCoreClient.getPermissionApiClient = vi.fn().mockReturnValue({
        getPermissions: mockGetPermissions,
      });
      mockUseCoreClient.mockReturnValue({ coreClient: mockCoreClient });

      const { findByText } = render(
        <PermissionProvider isAuthenticated>
          <span>my account page</span>
        </PermissionProvider>,
      );

      await findByText('my account page');
      expect(mockGetPermissions).not.toHaveBeenCalled();
    });
  });

  describe('when coreClient is null', () => {
    it('sets loading to false with empty permissions', async () => {
      mockUseCoreClient.mockReturnValue({ coreClient: null });

      const { result } = renderPermissions(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.permissions).toEqual([]);
    });
  });

  describe('when isAuthenticated is false', () => {
    it('sets loading to false without fetching', async () => {
      const mockCoreClient = createMockCoreClient();
      const mockGetPermissions = vi.fn().mockResolvedValue(['read:my_org:members']);
      mockCoreClient.getPermissionApiClient = vi.fn().mockReturnValue({
        getPermissions: mockGetPermissions,
      });
      mockUseCoreClient.mockReturnValue({ coreClient: mockCoreClient });

      const { result } = renderPermissions(false);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.permissions).toEqual([]);
      expect(mockGetPermissions).not.toHaveBeenCalled();
    });
  });

  describe('when fetching permissions fails', () => {
    it('logs a warning and leaves permissions unknown', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const mockCoreClient = createMockCoreClient();
      const mockGetPermissions = vi.fn().mockRejectedValue(new Error('Fetch failed'));
      mockCoreClient.getPermissionApiClient = vi.fn().mockReturnValue({
        getPermissions: mockGetPermissions,
      });
      mockUseCoreClient.mockReturnValue({ coreClient: mockCoreClient });

      const { result } = renderPermissions(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.permissions).toBeUndefined();
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Failed to fetch permissions:',
        expect.any(Error),
      );

      consoleWarnSpy.mockRestore();
    });
  });

  describe('when permissions are unknown', () => {
    const resolveCanCreate = (result: { current: ReturnType<typeof usePermissions> }) =>
      result.current.createPermissionResolver(
        createPermissionResolver({ canCreate: ['create:my_org:member_invitations'] } as const),
      ).canCreate;

    it('grants permission flags while loading', async () => {
      const mockCoreClient = createMockCoreClient();
      let resolvePermissions: (value: string[]) => void = () => {};
      mockCoreClient.getPermissionApiClient = vi.fn().mockReturnValue({
        getPermissions: () =>
          new Promise<string[]>((resolve) => {
            resolvePermissions = resolve;
          }),
      });
      mockUseCoreClient.mockReturnValue({ coreClient: mockCoreClient });

      const { result } = renderPermissions(true);

      expect(result.current.isLoading).toBe(true);
      expect(resolveCanCreate(result)).toBe(true);

      resolvePermissions(['read:my_org:members']);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
      expect(resolveCanCreate(result)).toBe(false);
    });

    it('grants permission flags when the client cannot read them', async () => {
      const mockCoreClient = createMockCoreClient();
      mockCoreClient.getPermissionApiClient = vi.fn().mockReturnValue({
        getPermissions: vi.fn().mockResolvedValue(undefined),
      });
      mockUseCoreClient.mockReturnValue({ coreClient: mockCoreClient });

      const { result } = renderPermissions(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.permissions).toBeUndefined();
      expect(resolveCanCreate(result)).toBe(true);
    });

    it('denies permission flags when none are granted', async () => {
      const mockCoreClient = createMockCoreClient();
      mockCoreClient.getPermissionApiClient = vi.fn().mockReturnValue({
        getPermissions: vi.fn().mockResolvedValue([]),
      });
      mockUseCoreClient.mockReturnValue({ coreClient: mockCoreClient });

      const { result } = renderPermissions(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.permissions).toEqual([]);
      expect(resolveCanCreate(result)).toBe(false);
    });
  });

  describe('when disablePermissionEnforcement is true', () => {
    it('skips the fetch and grants all permission flags', async () => {
      const mockCoreClient = createMockCoreClient();
      const mockGetPermissions = vi.fn().mockResolvedValue(['read:my_org:members']);
      mockCoreClient.getPermissionApiClient = vi.fn().mockReturnValue({
        getPermissions: mockGetPermissions,
      });
      mockUseCoreClient.mockReturnValue({ coreClient: mockCoreClient });

      const wrapper = ({ children }: React.PropsWithChildren) => (
        <PermissionProvider isAuthenticated disablePermissionEnforcement>
          {children}
        </PermissionProvider>
      );
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(mockGetPermissions).not.toHaveBeenCalled();
      expect(result.current.permissions).toEqual([]);

      const { canCreate } = result.current.createPermissionResolver(
        createPermissionResolver({ canCreate: ['create:my_org:member_invitations'] } as const),
      );
      expect(canCreate).toBe(true);
    });
  });

  describe('when authentication changes', () => {
    it('clears permissions when coreClient becomes null', async () => {
      const mockCoreClient = createMockCoreClient();
      const mockGetPermissions = vi
        .fn()
        .mockResolvedValue(['read:my_org:members', 'delete:my_org:memberships']);
      mockCoreClient.getPermissionApiClient = vi.fn().mockReturnValue({
        getPermissions: mockGetPermissions,
      });
      mockUseCoreClient.mockReturnValue({ coreClient: mockCoreClient });

      const { result, rerender } = renderPermissions(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.permissions).toEqual([
        'read:my_org:members',
        'delete:my_org:memberships',
      ]);

      mockUseCoreClient.mockReturnValue({ coreClient: null });
      rerender();

      await waitFor(() => {
        expect(result.current.permissions).toEqual([]);
      });
    });
  });
});
