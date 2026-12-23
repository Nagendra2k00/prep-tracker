import "@fontsource-variable/archivo";
import "@fontsource/jetbrains-mono";
import "@fontsource/kalam/400.css";
import "@fontsource/kalam/700.css";
import "./globals.css";
import "./notes.css";

export const metadata = {
  title: { default: "Prep Tracker", template: "%s | Prep Tracker" },
  description: "A 29-day full-stack interview plan with lessons, LeetCode practice and progress tracking.",
};
export const viewport = { themeColor: "#000000", colorScheme: "dark" };
export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
