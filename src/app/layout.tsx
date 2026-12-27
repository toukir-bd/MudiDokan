import "./globals.scss";
import type { Metadata } from "next";
import { urbanist } from "./fonts/fonts";

export const metadata: Metadata = {
  title: { default: "MudiDokan | Store Workspace", template: "%s | MudiDokan" },
  description: "Manage products, inventory, checkout, and sales in one store workspace.",
  applicationName: "MudiDokan",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={urbanist.variable}><body className="bg-[#07100d] text-slate-700">{children}</body></html>;
}
