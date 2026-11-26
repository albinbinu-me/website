import type { Access, FieldAccess } from 'payload';

export type UserRole = 'admin' | 'editor';

interface AuthUser {
  id: number | string;
  role?: UserRole;
}

export const isAdmin: Access = ({ req }) => {
  const user = req.user as AuthUser | null | undefined;
  return user?.role === 'admin';
};

export const isAdminOrEditor: Access = ({ req }) => {
  const user = req.user as AuthUser | null | undefined;
  return user?.role === 'admin' || user?.role === 'editor';
};

export const isAdminPanelUser = ({ req }: { req: { user?: unknown } }): boolean => {
  const user = req.user as AuthUser | null | undefined;
  return user?.role === 'admin' || user?.role === 'editor';
};

export const isAdminOrSelf: Access = ({ req }) => {
  const user = req.user as AuthUser | null | undefined;
  if (!user) {
    return false;
  }
  if (user.role === 'admin') {
    return true;
  }
  return {
    id: {
      equals: user.id,
    },
  };
};

export const isAdminFieldAccess: FieldAccess = ({ req }) => {
  const user = req.user as AuthUser | null | undefined;
  return user?.role === 'admin';
};

export const publicRead: Access = () => true;
