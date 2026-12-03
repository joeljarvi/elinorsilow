import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { STIX_Two_Text } from "next/font/google";
import "./globals.css";
import { WorksProvider } from "@/context/WorksContext";
import { ExhibitionsProvider } from "@/context/ExhibitionsContext";
import { ThemeProvider } from "@/context/theme-provider";
import { InfoProvider } from "@/context/InfoContext";
import { UIProvider } from "@/context/UIContext";
import { IndexProvider } from "@/context/IndexContext";
import ESNav from "@/components/ESNav";
// The trumpet screen saver (ESScreenSaver) is off for now.
import PageLoader from "@/components/PageLoader";

// Gensco (font-gensco).
const gensco = localFont({
  src: "../../public/fonts/gensco-webfont.woff2",
  variable: "--font-gensco",
});

// STIX Two Text (Google Fonts) — the site's text face (font-stix). A
// variable font: every weight 400–700, plus italics.
const stixTwoText = STIX_Two_Text({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-stix",
});

export const metadata: Metadata = {
  title: "elinorsilow.com",
  description: "The artist known as Elinor Silow",
};

// Safari's status bar / toolbar tint: the page background (white; neutral-
// 950 in dark mode — globals.css --background).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${gensco.variable} ${stixTwoText.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          // A new key: the site has no theme toggle now, so it follows the
          // device; a choice saved by the old toggle ("theme") would keep
          // overriding that.
          storageKey="es-theme"
          disableTransitionOnChange
        >
          <WorksProvider>
            <ExhibitionsProvider>
              <InfoProvider>
                <UIProvider>
                  <IndexProvider>
                    <ESNav />
                    <PageLoader />
                    {children}
                  </IndexProvider>
                </UIProvider>
              </InfoProvider>
            </ExhibitionsProvider>
          </WorksProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
