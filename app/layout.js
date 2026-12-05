import "./globals.css";

export const metadata = {
  title: "PageManager",
  description: "A simple page viewer and file storage dashboard."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
