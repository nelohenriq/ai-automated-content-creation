'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { updateUserPresence, getDocumentPresence } from '@/actions/auth'

interface UserPresenceProps {
  documentId?: string
}

interface UserPresenceData {
  userId: string
  status: 'online' | 'away' | 'offline'
  documentId?: string
  lastSeen: Date
  metadata?: Record<string, any>
}

export function UserPresence({ documentId }: UserPresenceProps) {
  const { data: session } = useSession()
  const [viewers, setViewers] = useState<UserPresenceData[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // Update presence when component mounts or documentId changes
  useEffect(() => {
    if (session?.user?.id) {
      updateUserPresence('online', documentId)
    }

    // Set up periodic presence updates
    const interval = setInterval(() => {
      if (session?.user?.id) {
        updateUserPresence('online', documentId)
      }
    }, 30000) // Update every 30 seconds

    return () => clearInterval(interval)
  }, [session?.user?.id, documentId])

  // Load document viewers
  useEffect(() => {
    if (documentId) {
      loadDocumentPresence()
    }
  }, [documentId])

  const loadDocumentPresence = async () => {
    if (!documentId) return

    setIsLoading(true)
    try {
      const result = await getDocumentPresence(documentId)
      if (result.success) {
        setViewers(result.viewers)
      }
    } catch (error) {
      console.error('Failed to load document presence:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-green-500'
      case 'away':
        return 'bg-yellow-500'
      case 'offline':
        return 'bg-gray-500'
      default:
        return 'bg-gray-500'
    }
  }

  const formatLastSeen = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)

    if (minutes < 1) return 'just now'
    if (minutes < 60) return `${minutes}m ago`

    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`

    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  if (!documentId) {
    return null
  }

  return (
    <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
      <div className="flex items-center gap-1">
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
        <span className="text-sm text-gray-600">
          {viewers.length} viewing
        </span>
      </div>

      {viewers.length > 0 && (
        <div className="flex -space-x-1">
          {viewers.slice(0, 3).map((viewer) => (
            <div
              key={viewer.userId}
              className="relative"
              title={`${viewer.userId} - ${viewer.status} (${formatLastSeen(viewer.lastSeen)})`}
            >
              <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center text-xs font-medium">
                {viewer.userId.charAt(0).toUpperCase()}
              </div>
              <div
                className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 ${getStatusColor(viewer.status)} rounded-full border-2 border-white`}
              />
            </div>
          ))}
          {viewers.length > 3 && (
            <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-xs font-medium">
              +{viewers.length - 3}
            </div>
          )}
        </div>
      )}

      {isLoading && (
        <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
      )}
    </div>
  )
}