import "./globals.css";

export const metadata = {
  title: "Kiln — Maker Studio",
  description: "Explore pottery, woodworking, electronics and 3D printing workshops.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
