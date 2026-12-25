import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { auth } from "@/auth";
import { AppSessionProvider } from "@/components/app-session-provider";
import { BagDrawer } from "@/components/bag-drawer";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { CartProvider } from "@/context/cart-context";
import { ThemeProvider } from "@/context/theme-context";
import { ToastProvider } from "@/context/toast-context";
import { WishlistProvider } from "@/context/wishlist-context";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Aura Shop | Curated Tech & Everyday Essentials",
  description:
    "Modern e-commerce storefront for curated workspace hardware, audio gear, and everyday essentials.",
};

const themeScript = `
(function() {
  try {
    var stored = localStorage.getItem('aura-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${spaceGrotesk.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen flex flex-col bg-bg text-text">
        <ThemeProvider>
          <ToastProvider>
            <AppSessionProvider session={session}>
              <CartProvider>
                <WishlistProvider>
                  <Navbar />
                  <BagDrawer />
                  <main className="flex-1 pt-[136px]">{children}</main>
                  <Footer />
                </WishlistProvider>
              </CartProvider>
            </AppSessionProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
