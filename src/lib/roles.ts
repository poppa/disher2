export const roles = { user: 'user', editor: 'editor', admin: 'admin' } as const;
export const roleValues = [roles.user, roles.editor, roles.admin] as const;
export const assignableRoles = [roles.editor, roles.admin] as const;

export type Role = (typeof roles)[keyof typeof roles];
export type AssignableRole = (typeof assignableRoles)[number];

export const roleLabels: Record<Role, string> = {
  user: 'User',
  editor: 'Editor',
  admin: 'Admin'
};

export function isAssignableRole(value: unknown): value is AssignableRole {
  return assignableRoles.some((role) => role === value);
}
