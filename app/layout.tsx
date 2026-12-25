import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'بروستد | القائمة الإلكترونية', description: 'قائمة بروستد الإلكترونية — اطلب وجبتك المفضلة بسهولة عبر واتساب' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="ar" dir="rtl"><body>{children}</body></html>; }
