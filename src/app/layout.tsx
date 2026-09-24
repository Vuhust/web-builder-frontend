import type { Metadata } from "next";
import {
  Be_Vietnam_Pro,
  DM_Sans,
  Inter,
  Merriweather,
  Playfair_Display,
  Space_Grotesk,
} from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import "@/styles/globals.css";
import { Providers } from "@/components/ui/Providers";
import { APP_NAME, APP_DESCRIPTION, APP_TAGLINE } from "@/lib/constants";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
});
const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
});
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});
const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
});
const merriweather = Merriweather({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-merriweather",
});
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: APP_DESCRIPTION,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body
        className={`${inter.variable} ${beVietnam.variable} ${spaceGrotesk.variable} ${dmSans.variable} ${merriweather.variable} ${playfair.variable} ${inter.className}`}
      >
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <main className="min-h-screen bg-slate-50">{children}</main>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
