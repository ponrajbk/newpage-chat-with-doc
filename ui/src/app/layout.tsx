import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chat With Your Docs | Amazon Bedrock Agent",
  description: "Conversational document assistant powered by Amazon Bedrock Knowledge Bases and Amazon Bedrock Agent.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
