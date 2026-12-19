import "./globals.css";
import Motion from "@/components/ui/MotionRoot";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata = { title: "AttendIQ | Smart Attendance", description: "AI-assisted attendance management for universities" };

const themeScript = `try{var t=localStorage.getItem('attendiq-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.classList.toggle('dark',t==='dark')}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <Motion><ToastProvider>{children}</ToastProvider></Motion>
      </body>
    </html>
  );
}
