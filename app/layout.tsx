import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sequence Mind — RNN / LSTM / GRU Visualizer",
  description: "Paste any text. Watch three AI architectures race to learn your writing style. See exactly why your phone keyboard got smarter in 2017.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
