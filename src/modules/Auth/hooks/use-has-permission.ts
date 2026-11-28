import { useAuthStore } from '../stores/auth.store';

/**
 * Mirrors web `hasPermission`: string | string[] → any-of.
 * UX only — the backend remains the real enforcement layer.
 */
export function useHasPermission(permission: string | string[]): boolean {
  const permissions = useAuthStore((s) => s.permissions);
  const list = Array.isArray(permission) ? permission : [permission];
  return list.some((p) => permissions.includes(p));
}
