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
      <body>
        <Navigation />
        <main className="main-content">{children}</main>
      </body>
    </html>
  );
}

