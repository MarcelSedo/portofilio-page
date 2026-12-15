import type { Metadata } from "next";
import { Inter, Press_Start_2P } from "next/font/google";
import "./globals.css";
import "./forest.css";
import "./contact.css";
import "./about.css";
import "./notes.css";
import "./folk-perch.css";
import "./wizard-launcher.css";
import "./experience-map.css";
import "./portfolio.css";
import "./emma.css";
import "./points.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ForestScene } from "@/components/ForestScene";
import { FolkProvider } from "@/components/folk/FolkProvider";
import { WizardProvider } from "@/components/wizard/WizardProvider";
import { WizardLauncher } from "@/components/wizard/WizardLauncher";
import { PointsProvider } from "@/components/points/PointsProvider";
import { QuestToast } from "@/components/points/QuestToast";
import { ConsoleQuest } from "@/components/ConsoleQuest";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });
const pressStart = Press_Start_2P({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-press-start" });

export const metadata: Metadata = {
  title: "Marcel Šedo – Design Engineer",
  description:
    "Design engineer between design and code: runs ID‑SK, Slovakia's national design system (modelled on GOV.UK), builds accessible interfaces and small browser games. Open to UK roles and remote work.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${pressStart.variable}`}>
      <body className="bg-[#0b1428]">
        <PointsProvider>
        <WizardProvider>
          <FolkProvider>
            <div className="scene-wrap">
              <SiteHeader />
              <main id="main" tabIndex={-1} className="scene-main flex-1 focus:outline-none">
                {children}
              </main>
              <ForestScene />
            </div>
            <SiteFooter />
            <WizardLauncher />
            <QuestToast />
            <ConsoleQuest />
          </FolkProvider>
        </WizardProvider>
        </PointsProvider>
      </body>
    </html>
  );
}