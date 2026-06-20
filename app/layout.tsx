import type { Metadata } from 'next';
import { Inter, Poppins } from 'next/font/google';
import './globals.css'; // Global styles
import { ToastProvider } from '@/components/Toast';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

const poppins = Poppins({
  subsets: ['latin'],
  variable: '--font-poppins',
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SYALL PREMIUM | Aktivasi Alight Motion Premium',
  description: 'Web verifikasi dan aktivasi premium untuk Alight Motion menggunakan API internal.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${poppins.variable}`}>
      <body suppressHydrationWarning className="bg-neutral-950 text-neutral-100 font-sans antialiased overflow-x-hidden min-h-screen">
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
