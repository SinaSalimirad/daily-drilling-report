import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import "@/styles/globals.css";
import { AppHeader } from "@/components/layouts/app-header";
import { QueryProvider } from "@/components/query-provider";
import { ReportDateProvider } from "@/components/report-date";
import { Toaster } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: "Daily Drilling Report",
  description: "Daily drilling reports and wellbore records",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <QueryProvider>
          <Toaster />
          <ReportDateProvider>
            <AppHeader />
            <main className="flex min-h-0 flex-1 flex-col">{children}</main>
          </ReportDateProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
