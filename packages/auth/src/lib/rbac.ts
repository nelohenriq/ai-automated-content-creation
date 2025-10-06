import { User } from 'next-auth'
import { prisma } from '@ai-content-platform/database'

// Define roles and their permissions
export enum UserRole {
  ADMIN = 'ADMIN',
  EDITOR = 'EDITOR',
  USER = 'USER',
  VIEWER = 'VIEWER',
}

export enum Permission {
  // Content permissions
  CONTENT_CREATE = 'content:create',
  CONTENT_READ = 'content:read',
  CONTENT_UPDATE = 'content:update',
  CONTENT_DELETE = 'content:delete',
  CONTENT_PUBLISH = 'content:publish',

  // User permissions
  USER_CREATE = 'user:create',
  USER_READ = 'user:read',
  USER_UPDATE = 'user:update',
  USER_DELETE = 'user:delete',

  // Admin permissions
  ADMIN_ACCESS = 'admin:access',
  SYSTEM_CONFIG = 'system:config',
}

// Role-based permissions mapping
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.ADMIN]: [
    Permission.CONTENT_CREATE,
    Permission.CONTENT_READ,
    Permission.CONTENT_UPDATE,
    Permission.CONTENT_DELETE,
    Permission.CONTENT_PUBLISH,
    Permission.USER_CREATE,
    Permission.USER_READ,
    Permission.USER_UPDATE,
    Permission.USER_DELETE,
    Permission.ADMIN_ACCESS,
    Permission.SYSTEM_CONFIG,
  ],
  [UserRole.EDITOR]: [
    Permission.CONTENT_CREATE,
    Permission.CONTENT_READ,
    Permission.CONTENT_UPDATE,
    Permission.CONTENT_PUBLISH,
    Permission.USER_READ,
  ],
  [UserRole.USER]: [
    Permission.CONTENT_CREATE,
    Permission.CONTENT_READ,
    Permission.CONTENT_UPDATE,
    Permission.USER_READ,
  ],
  [UserRole.VIEWER]: [
    Permission.CONTENT_READ,
    Permission.USER_READ,
  ],
}

// Utility functions for permission checking
export class RBAC {
  /**
   * Check if a user has a specific permission
   */
  static async hasPermission(
    user: User | null,
    permission: Permission
  ): Promise<boolean> {
    if (!user || !user.id) {
      return false
    }

    try {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { role: true }
      })

      if (!dbUser) {
        return false
      }

      const userRole = dbUser.role as UserRole
      const permissions = ROLE_PERMISSIONS[userRole] || []

      return permissions.includes(permission)
    } catch (error) {
      console.error('Error checking permissions:', error)
      return false
    }
  }

  /**
   * Check if a user has any of the specified permissions
   */
  static async hasAnyPermission(
    user: User | null,
    permissions: Permission[]
  ): Promise<boolean> {
    if (!user || !user.id) {
      return false
    }

    for (const permission of permissions) {
      if (await this.hasPermission(user, permission)) {
        return true
      }
    }

    return false
  }

  /**
   * Check if a user has all of the specified permissions
   */
  static async hasAllPermissions(
    user: User | null,
    permissions: Permission[]
  ): Promise<boolean> {
    if (!user || !user.id) {
      return false
    }

    for (const permission of permissions) {
      if (!(await this.hasPermission(user, permission))) {
        return false
      }
    }

    return true
  }

  /**
   * Get all permissions for a user role
   */
  static getRolePermissions(role: UserRole): Permission[] {
    return ROLE_PERMISSIONS[role] || []
  }

  /**
   * Check if a role has a specific permission
   */
  static roleHasPermission(role: UserRole, permission: Permission): boolean {
    const permissions = ROLE_PERMISSIONS[role] || []
    return permissions.includes(permission)
  }

  /**
   * Get user role from user object
   */
  static getUserRole(user: User | null): UserRole {
    if (!user || !user.role) {
      return UserRole.VIEWER
    }

    return (user.role as UserRole) || UserRole.VIEWER
  }
}

// Middleware helper for protecting routes
export function requirePermission(permission: Permission) {
  return async (user: User | null): Promise<boolean> => {
    return await RBAC.hasPermission(user, permission)
  }
}

export function requireAnyPermission(...permissions: Permission[]) {
  return async (user: User | null): Promise<boolean> => {
    return await RBAC.hasAnyPermission(user, permissions)
  }
}

export function requireAllPermissions(...permissions: Permission[]) {
  return async (user: User | null): Promise<boolean> => {
    return await RBAC.hasAllPermissions(user, permissions)
  }
}

// Role hierarchy for comparison
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  [UserRole.ADMIN]: 4,
  [UserRole.EDITOR]: 3,
  [UserRole.USER]: 2,
  [UserRole.VIEWER]: 1,
}

export function hasRoleLevel(user: User | null, minRole: UserRole): boolean {
  const userRole = RBAC.getUserRole(user)
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[minRole]
}