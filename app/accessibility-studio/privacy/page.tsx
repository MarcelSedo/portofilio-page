import type { Metadata } from "next";
import { profile } from "@/content/profile";

export const metadata: Metadata = {
  title: "Privacy Policy – Accessibility Studio – Marcel Šedo",
  description:
    "Privacy policy of the Accessibility Studio browser extension: checks run locally, no data collected by the developer, optional AI review via the user's own Anthropic key.",
};

export default function AccessibilityStudioPrivacy() {
  return (
    <div className="notes mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-16 sm:px-8 sm:py-20">
      <article className="note-paper" lang="en">
        <header>
          <p className="note-kind">Accessibility Studio · browser extension (beta)</p>
          <h1 className="note-title">Privacy Policy</h1>
          <p className="mt-4 text-[15px]">
            Effective date: 23 December 2026. Applies to version 0.13.1 and later.
          </p>
        </header>

        <div className="note-body">
          <h2>Summary</h2>
          <p>
            Accessibility Studio checks the accessibility of the web page you choose to check. All checks run
            locally in your browser. The developer does not collect, receive, store, sell or share any of your
            data. There is no analytics, no tracking and no advertising.
          </p>
          <p>
            The only exception is the optional AI review. It is off unless you enter your own Anthropic API key
            and start a review yourself. You see and can edit the exact text before it is sent directly from your
            browser to Anthropic.
          </p>

          <h2>What the extension processes</h2>
          <p>
            When you open the panel or start a check, the extension reads the page in the current tab: its
            structure, text, styles, colours and form fields, to find accessibility problems. For contrast of text
            over images it may take a screenshot of the visible part of the tab.
          </p>
          <p>
            This processing happens only in your browser and only while you are using the extension. Results are
            shown in the panel and are not sent anywhere. Temporary markers drawn on the page are removed when you
            close the panel.
          </p>
          <p>
            The extension does not read or store your browsing history and does not read passwords or other
            values you type into forms.
          </p>

          <h2>What is stored on your device</h2>
          <p>The extension uses the browser&rsquo;s local extension storage (chrome.storage.local) for:</p>
          <ul>
            <li>your interface language,</li>
            <li>the last 20 colour pairs you checked in the contrast checker,</li>
            <li>the AI model you selected and your Anthropic API key, only if you enter one,</li>
            <li>
              a short record of temporary changes (for example the original zoom level of a tab), so they can be
              undone if the panel or browser closes unexpectedly.
            </li>
          </ul>
          <p>
            This data stays on your device and is never sent to the developer. The API key is not encrypted, so on
            a shared computer remove it after use. You can delete all of this data by removing the extension or
            clearing its data in your browser.
          </p>

          <h2>Optional AI review (Anthropic)</h2>
          <p>
            If you enter your own Anthropic API key and start an AI review, the extension prepares a text and shows
            it to you in the panel. You can read and edit it before sending. It contains:
          </p>
          <ul>
            <li>the address (URL) and title of the checked page,</li>
            <li>the page&rsquo;s language attribute,</li>
            <li>
              a text outline of the page as a screen reader would present it (for example headings, landmarks,
              links, buttons, text alternatives of images and form labels).
            </li>
          </ul>
          <p>
            When you send it, the request goes directly from your browser to the Anthropic API (api.anthropic.com),
            authorised with your API key. The response is text only; no code is downloaded or run.
          </p>
          <p>
            This data goes to Anthropic, not to the developer, and is processed under Anthropic&rsquo;s own terms
            and <a href="https://www.anthropic.com/legal/privacy">privacy policy</a>. Do not use the AI review on
            pages with personal or confidential information you do not want to share with Anthropic.
          </p>

          <h2>Permissions</h2>
          <ul>
            <li><strong>sidePanel</strong> – shows the extension&rsquo;s interface next to the page.</li>
            <li><strong>scripting</strong> – runs the bundled checking scripts on the page you choose to check.</li>
            <li>
              <strong>tabs</strong> – identifies the checked tab, resets results when it navigates, temporarily
              changes and restores zoom for zoom and mobile tests, and captures the visible tab for contrast
              measurement.
            </li>
            <li><strong>storage</strong> – saves the settings listed above on your device.</li>
            <li>
              <strong>activeTab</strong> – gives temporary access to the current page when you open the extension.
            </li>
            <li>
              <strong>Access to all sites (optional)</strong> – requested only if you allow it. It lets you check
              pages without reopening the extension and lets the CSS checks read the page&rsquo;s external
              stylesheets.
            </li>
          </ul>

          <h2>Data sharing and sale</h2>
          <p>
            The developer does not sell, transfer or share user data with third parties. The only transfer is the
            optional AI review to Anthropic described above, which you start yourself. Data is not used for any
            purpose unrelated to the extension&rsquo;s single purpose, and is not used to determine
            creditworthiness or for lending.
          </p>

          <h2>Children</h2>
          <p>
            The extension is a tool for web developers and designers and is not directed at children.
          </p>

          <h2>Changes to this policy</h2>
          <p>
            If this policy changes, the new version will be published at this address with a new effective date.
            Significant changes will also be mentioned in the release notes.
          </p>

          <h2>Contact</h2>
          <p>
            {profile.name}
            <br />
            <a href={`mailto:${profile.links.email}`}>{profile.links.email}</a>
            <br />
            <a href={profile.links.github}>GitHub</a>
          </p>
        </div>
      </article>
    </div>
  );
}
