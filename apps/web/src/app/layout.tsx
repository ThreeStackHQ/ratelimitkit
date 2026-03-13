import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'RateLimitKit — Rate Limiting as a Service for Indie SaaS',
  description:
    'Add production-grade rate limiting to any API in 2 lines of code. Sliding window, token bucket, per-user quotas. $9/mo.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://ratelimitkit.threestack.io'),
  openGraph: {
    title: 'RateLimitKit — Rate Limiting as a Service',
    description: 'Add production-grade rate limiting to any API in 2 lines of code.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RateLimitKit',
    description: 'Rate limiting as a service for indie SaaS — $9/mo',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
