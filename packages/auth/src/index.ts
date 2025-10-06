// Main exports for the auth package
export { authOptions } from './lib/auth'
export { RBAC, UserRole, Permission, hasRoleLevel } from './lib/rbac'
export { UserPresence } from './lib/presence'
export type { NextAuthOptions } from 'next-auth'

// Re-export commonly used types
export type {
  User,
  Session,
  Account,
  Profile,
} from 'next-auth'

// Re-export presence types
export type {
  UserPresenceData,
  PresenceUpdate,
} from './lib/presence'