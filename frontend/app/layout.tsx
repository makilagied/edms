import type { Metadata } from 'next';
import Navigation from '@/components/Navigation';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: 'Document Management System',
  description: 'A modern document management system',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-primary via-purple-500 to-secondary">
        <Navigation />
        <main className="min-h-[calc(100vh-4rem)]">{children}</main>
      </body>
    </html>
  );
}

