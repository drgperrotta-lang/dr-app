import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'DR app',
  description: 'Gestionale operativo D.R. Multiservice srl',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  )
}
