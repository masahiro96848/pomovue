import { M_PLUS_Rounded_1c, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { Toaster } from "sonner";

import "@/styles/globals.css";
import type { Metadata } from "next";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  display: "swap",
});

const mPlusRounded1c = M_PLUS_Rounded_1c({
  variable: "--font-m-plus-rounded-1c",
  weight: ["400", "500", "700", "800", "900"],
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pomovue.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Pomovue",
    template: "%s | Pomovue",
  },
  description: "毎週、少しずつ、時間の使い方がうまくなる。",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/images/favicon.ico", sizes: "16x16 32x32" },
      { url: "/images/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/images/apple-icon.png",
  },
  openGraph: {
    siteName: "Pomovue",
    type: "website",
    locale: "ja_JP",
    images: [{ url: "/images/opengraph-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/opengraph-image.png"],
  },
};

const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${plusJakartaSans.variable} ${mPlusRounded1c.variable} h-full antialiased`}
      style={{ colorScheme: "light" }}
    >
      <body className="bg-background text-foreground min-h-full">
        {children}
        <Toaster position="top-right" richColors closeButton />
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}');
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
