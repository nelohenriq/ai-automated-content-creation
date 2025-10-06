import { User } from 'next-auth'
import { prisma } from '@ai-content-platform/database'

export interface UserPresenceData {
  userId: string
  status: 'online' | 'away' | 'offline'
  documentId?: string
  lastSeen: Date
  metadata?: Record<string, any>
}

export interface PresenceUpdate {
  status?: 'online' | 'away' | 'offline'
  documentId?: string
  metadata?: Record<string, any>
}

export class UserPresence {
  /**
   * Update user presence status
   */
  static async updatePresence(
    userId: string,
    update: PresenceUpdate
  ): Promise<UserPresenceData> {
    try {
      const presenceData = await prisma.userPresence.upsert({
        where: { userId },
        update: {
          status: update.status || 'online',
          documentId: update.documentId,
          lastSeen: new Date(),
          ...(update.metadata && { metadata: update.metadata }),
        },
        create: {
          userId,
          status: update.status || 'online',
          documentId: update.documentId,
          lastSeen: new Date(),
          ...(update.metadata && { metadata: update.metadata }),
        },
      })

      return {
        userId: presenceData.userId,
        status: presenceData.status as 'online' | 'away' | 'offline',
        documentId: presenceData.documentId || undefined,
        lastSeen: presenceData.lastSeen,
        metadata: presenceData.metadata as Record<string, any> | undefined,
      }
    } catch (error) {
      console.error('Error updating user presence:', error)
      throw new Error('Failed to update user presence')
    }
  }

  /**
   * Get user presence data
   */
  static async getPresence(userId: string): Promise<UserPresenceData | null> {
    try {
      const presence = await prisma.userPresence.findUnique({
        where: { userId }
      })

      if (!presence) {
        return null
      }

      return {
        userId: presence.userId,
        status: presence.status as 'online' | 'away' | 'offline',
        documentId: presence.documentId || undefined,
        lastSeen: presence.lastSeen,
        metadata: presence.metadata as Record<string, any> | undefined,
      }
    } catch (error) {
      console.error('Error getting user presence:', error)
      return null
    }
  }

  /**
   * Get presence for multiple users
   */
  static async getMultiplePresence(userIds: string[]): Promise<UserPresenceData[]> {
    try {
      const presences = await prisma.userPresence.findMany({
        where: {
          userId: { in: userIds }
        }
      })

      return presences.map(presence => ({
        userId: presence.userId,
        status: presence.status as 'online' | 'away' | 'offline',
        documentId: presence.documentId || undefined,
        lastSeen: presence.lastSeen,
        metadata: presence.metadata as Record<string, any> | undefined,
      }))
    } catch (error) {
      console.error('Error getting multiple user presence:', error)
      return []
    }
  }

  /**
   * Get users currently viewing a specific document
   */
  static async getDocumentViewers(documentId: string): Promise<UserPresenceData[]> {
    try {
      const presences = await prisma.userPresence.findMany({
        where: {
          documentId,
          status: { in: ['online', 'away'] }
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            }
          }
        }
      })

      return presences.map(presence => ({
        userId: presence.userId,
        status: presence.status as 'online' | 'away' | 'offline',
        documentId: presence.documentId || undefined,
        lastSeen: presence.lastSeen,
        metadata: presence.metadata as Record<string, any> | undefined,
      }))
    } catch (error) {
      console.error('Error getting document viewers:', error)
      return []
    }
  }

  /**
   * Mark user as offline (cleanup)
   */
  static async markOffline(userId: string): Promise<void> {
    try {
      await prisma.userPresence.updateMany({
        where: { userId },
        data: {
          status: 'offline',
          lastSeen: new Date(),
        }
      })
    } catch (error) {
      console.error('Error marking user offline:', error)
    }
  }

  /**
   * Clean up old presence records (older than specified hours)
   */
  static async cleanupOldPresence(hoursOld: number = 24): Promise<number> {
    try {
      const cutoffDate = new Date(Date.now() - hoursOld * 60 * 60 * 1000)

      const result = await prisma.userPresence.deleteMany({
        where: {
          status: 'offline',
          lastSeen: { lt: cutoffDate }
        }
      })

      return result.count
    } catch (error) {
      console.error('Error cleaning up old presence:', error)
      return 0
    }
  }

  /**
   * Get online users count
   */
  static async getOnlineUsersCount(): Promise<number> {
    try {
      return await prisma.userPresence.count({
        where: {
          status: { in: ['online', 'away'] }
        }
      })
    } catch (error) {
      console.error('Error getting online users count:', error)
      return 0
    }
  }

  /**
   * Get online users for a specific document
   */
  static async getOnlineUsersForDocument(documentId: string): Promise<UserPresenceData[]> {
    try {
      const presences = await prisma.userPresence.findMany({
        where: {
          documentId,
          status: { in: ['online', 'away'] }
        }
      })

      return presences.map(presence => ({
        userId: presence.userId,
        status: presence.status as 'online' | 'away' | 'offline',
        documentId: presence.documentId || undefined,
        lastSeen: presence.lastSeen,
        metadata: presence.metadata as Record<string, any> | undefined,
      }))
    } catch (error) {
      console.error('Error getting online users for document:', error)
      return []
    }
  }
}