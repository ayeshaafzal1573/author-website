import { Cormorant_Garamond, DM_Sans, Inter, Libre_Caslon_Text, Playfair_Display } from "next/font/google";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap", style: ["normal", "italic"] });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], variable: "--font-cormorant", display: "swap", weight: ["400", "500", "600"], style: ["normal", "italic"] });
const libre = Libre_Caslon_Text({ subsets: ["latin"], variable: "--font-libre", display: "swap", weight: ["400", "700"], style: ["normal", "italic"] });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const fontVariables = [playfair, cormorant, libre, dmSans, inter].map((f) => f.variable).join(" ");
