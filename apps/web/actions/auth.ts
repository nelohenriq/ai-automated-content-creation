'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@ai-content-platform/auth'
import { prisma } from '@ai-content-platform/database'
import { UserPresence } from '@ai-content-platform/auth'
import { z } from 'zod'
import { hash } from 'bcryptjs'

// Sign up with credentials
export async function signUp(formData: FormData) {
  try {
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const name = formData.get('name') as string

    const signupSchema = z.object({
      email: z.string().email(),
      password: z.string().min(6),
      name: z.string().min(1),
    })

    const validatedData = signupSchema.parse({ email, password, name })

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email }
    })

    if (existingUser) {
      return { success: false, error: 'User already exists' }
    }

    // Hash password
    const hashedPassword = await hash(validatedData.password, 12)

    // Create user
    const user = await prisma.user.create({
      data: {
        email: validatedData.email,
        password: hashedPassword,
        name: validatedData.name,
      }
    })

    // Initialize user presence
    await UserPresence.updatePresence(user.id, { status: 'online' })

    revalidatePath('/')
    return { success: true, userId: user.id }
  } catch (error) {
    console.error('Sign up error:', error)
    return { success: false, error: 'Failed to create account' }
  }
}

// Update user profile
export async function updateProfile(formData: FormData) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return { success: false, error: 'Not authenticated' }
    }

    const name = formData.get('name') as string
    const image = formData.get('image') as string

    const profileSchema = z.object({
      name: z.string().min(1).optional(),
      image: z.string().url().optional(),
    })

    const validatedData = profileSchema.parse({ name, image })

    await prisma.user.update({
      where: { id: session.user.id },
      data: validatedData,
    })

    revalidatePath('/profile')
    return { success: true }
  } catch (error) {
    console.error('Profile update error:', error)
    return { success: false, error: 'Failed to update profile' }
  }
}

// Update user preferences
export async function updatePreferences(preferences: Record<string, any>) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return { success: false, error: 'Not authenticated' }
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: { preferences },
    })

    revalidatePath('/settings')
    return { success: true }
  } catch (error) {
    console.error('Preferences update error:', error)
    return { success: false, error: 'Failed to update preferences' }
  }
}

// Update user presence
export async function updateUserPresence(
  status: 'online' | 'away' | 'offline',
  documentId?: string
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return { success: false, error: 'Not authenticated' }
    }

    await UserPresence.updatePresence(session.user.id, { status, documentId })

    return { success: true }
  } catch (error) {
    console.error('Presence update error:', error)
    return { success: false, error: 'Failed to update presence' }
  }
}

// Get current user
export async function getCurrentUser() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return { success: false, error: 'Not authenticated' }
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        preferences: true,
        createdAt: true,
      }
    })

    if (!user) {
      return { success: false, error: 'User not found' }
    }

    return { success: true, user }
  } catch (error) {
    console.error('Get current user error:', error)
    return { success: false, error: 'Failed to get user data' }
  }
}

// Get user presence for a document
export async function getDocumentPresence(documentId: string) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return { success: false, error: 'Not authenticated' }
    }

    const viewers = await UserPresence.getDocumentViewers(documentId)

    return { success: true, viewers }
  } catch (error) {
    console.error('Get document presence error:', error)
    return { success: false, error: 'Failed to get document presence' }
  }
}

// Sign out
export async function signOut() {
  try {
    const session = await getServerSession(authOptions)

    if (session?.user?.id) {
      // Mark user as offline
      await UserPresence.markOffline(session.user.id)
    }

    revalidatePath('/')
    redirect('/auth/signin')
  } catch (error) {
    console.error('Sign out error:', error)
    redirect('/auth/signin')
  }
}