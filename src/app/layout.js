import "./globals.css";

export const metadata = {
  title: "MLVN Freelance Platform",
  description: "Marketplace Jasa Digital Indonesia",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        {children}
      </body>
    </html>
  );
}