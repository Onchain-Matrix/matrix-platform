import "./globals.css";
import { Providers } from "./providers";

export const metadata = {
  title: "Onchain Matrix — Credit Platform",
  description: "Hybrid isolated lending markets for Onchain Matrix",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
