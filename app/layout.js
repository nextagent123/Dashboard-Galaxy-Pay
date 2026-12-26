import { Be_Vietnam_Pro, Google_Sans_Flex } from "next/font/google";
import "./globals.css";

const sansFlex = Google_Sans_Flex({
  variable: "--font-ui",
  subsets: ["latin", "vietnamese"],
  axes: ["ROND"],
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
  display: "swap",
});

// Chỉ dùng cho màn hình đăng nhập.
const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  preload: false,
});

export const metadata = {
  title: "Galaxy Pay · Báo cáo Khối KD",
  description: "Dashboard báo cáo hoạt động kinh doanh Galaxy Pay",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f3f1" },
    { media: "(prefers-color-scheme: dark)", color: "#17181b" },
  ],
};

// Apply the saved theme before first paint so the page never flashes the wrong palette.
// Preference is "light" (default), "dark" or "system" (follow the device).
const THEME_BOOT = `try{var t=localStorage.getItem("gpTheme");var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){document.documentElement.setAttribute("data-theme","light")}`;

export default function RootLayout({ children }) {
  return (
    <html lang="vi" className={`${sansFlex.variable} ${beVietnam.variable}`} data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
