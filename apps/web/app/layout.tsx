import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: {
    default: 'AI Content Platform',
    template: '%s | AI Content Platform',
  },
  description: 'Transform PDF documents into newsletters, podcasts, and blogs with advanced AI technology.',
  keywords: ['AI', 'content generation', 'PDF processing', 'automation'],
  authors: [{ name: 'AI Content Platform' }],
  creator: 'AI Content Platform',
  publisher: 'AI Content Platform',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    title: 'AI Content Platform',
    description: 'Transform PDF documents into newsletters, podcasts, and blogs',
    siteName: 'AI Content Platform',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Content Platform',
    description: 'Transform PDF documents into newsletters, podcasts, and blogs',
    creator: '@aicontent',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={`${inter.className} font-sans antialiased`}>
        <div id="modal-root" />
        <div id="tooltip-root" />
        {children}
      </body>
    </html>
  )
}