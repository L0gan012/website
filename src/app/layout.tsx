import localFont from "next/font/local";
import "./globals.css";
import "./mobile.css";

const heading = localFont({
  src: "./fonts/fredoka.ttf",
  weight: "300 700",
  variable: "--noodlin-font-heading",
});
const body = localFont({
  src: [
    { path: "./fonts/nunito.ttf", weight: "200 1000", style: "normal" },
    { path: "./fonts/nunito-italic.ttf", weight: "200 1000", style: "italic" },
  ],
  variable: "--noodlin-font-body",
});

export const metadata = {
  title: "Noodlin — Maker Studio",
  description:
    "Explore pottery, woodworking, electronics and 3D printing workshops.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={heading.variable + " " + body.variable}>
      <body>{children}</body>
    </html>
  );
}
