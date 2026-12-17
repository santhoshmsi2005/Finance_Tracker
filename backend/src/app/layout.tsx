import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Personal Finance Tracker API",
  description: "Backend API server for Personal Finance Tracker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
