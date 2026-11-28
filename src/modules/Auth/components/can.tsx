import React, { type ReactNode } from 'react';
import { useHasPermission } from '../hooks/use-has-permission';

interface CanProps {
  permission: string | string[];
  children: ReactNode;
}

/**
 * Route/component-level guard — equivalent of the web `<Can>`.
 * Renders children only when the user has (any of) the permission(s).
 */
export function Can({ permission, children }: CanProps) {
  const allowed = useHasPermission(permission);
  return allowed ? <>{children}</> : null;
}

export default Can;
