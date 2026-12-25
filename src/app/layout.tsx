import "./globals.scss";
import type { Metadata } from "next";
import { urbanist, momo } from "./fonts/fonts";

export const metadata: Metadata = {
  title: { default: "MudiDokan | Store Workspace", template: "%s | MudiDokan" },
  description: "Manage products, inventory, checkout, and sales in one store workspace.",
  applicationName: "MudiDokan",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${urbanist.variable} ${momo.variable}`}><body className="bg-[#07100d] text-white">{children}</body></html>;
}
