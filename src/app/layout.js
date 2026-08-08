import { Montserrat, Baloo_2 } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
  weight: ["700"],
});

export const metadata = {
  title: "AI Project Manager",
  description:
    "Turn client messages into structured project plans, estimates and timelines.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${baloo.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--neu-bg)] text-[var(--color-text-primary)]">
        {children}
      </body>
    </html>
  );
}
