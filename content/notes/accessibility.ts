// Accessibility notes, written in English by Marcel.
import type { Note } from "./types";

export const accessibilityNotes: Note[] = [
  {
    slug: "one-card-one-action",
    category: "accessibility",
    kind: "Case study",
    title: "One card, one action: designing the ID-SK card component",
    date: "2026-12-11",
    excerpt:
      "We set out to build a card that could do everything an e-shop card does. We ended up with one that does one thing well, and a rule about underlines I now use everywhere.",
    body: [
      "ID-SK is the Slovak government design system, built on the foundations of the GOV.UK Design System. I look after its React library and work in the UX department alongside designers and accessibility specialists. This is the story of one small component, the card, and why the final version is much simpler than the one we started with.",

      "## The brief: a card that does everything",
      "The original plan was ambitious. A card should be able to hold an image, a title, a description, tags, a status badge, a date, a primary link and a couple of secondary actions. Think of a product card in a big online bookshop: the whole tile is clickable, the title is a link, the author is a link, there's a button to add it to a basket and another to save it for later.",
      "It looked flexible on paper. In practice it meant a single small rectangle full of competing targets, several of them nested inside each other.",

      "## What I noticed",
      "When the whole card is a link and there are more links and buttons inside it, you have interactive elements nested inside an interactive element. HTML doesn't allow that, and assistive technology handles it badly. A screen reader may read the whole card as one long link, or announce the inner controls in a confusing order. Keyboard users meet a focus order that jumps in and out of the same box.",
      "The harder problem is physical. On a card where almost every pixel does something, a person with a hand tremor, or anyone tapping a phone on a moving tram, regularly hits the wrong target. They meant to open the article and they saved it instead, or the other way round. Nothing tells them which part of the card will respond to their touch.",
      "There was also a semantic question underneath. Most of what the card did was take you somewhere else. That's a link, not a button. A button changes something on the current page. Mixing the two inside one component made it hard to say what the card actually was.",

      "## Cutting it back",
      "So we started removing things. Every round of discussion ended the same way: a feature was useful for one service and a barrier for everyone else. We cut the clickable tile, then the secondary actions, then most of the optional slots.",
      "We ended up almost exactly where the GOV.UK team had already been. Their pattern is deliberately plain: a heading that is a link, a short description, and nothing else that competes with it. I found that reassuring rather than disappointing. It meant we had arrived at the same answer by working through our own constraints, not by copying.",

      "## The harder question: tags and badges",
      "Some services still needed to show metadata on a card: a category, a status, a deadline. That raised the next question. If a tag sits on a card, can it be clicked? In many design systems a tag looks the same whether it filters a list or just labels something, and users can't tell which is which until they try.",
      "We separated the two ideas. A badge only describes: “New”, “Closed”, “Updated”. It is never interactive. A tag can be a link, for example to all items in the same category, but then it has to look like one.",

      "## The decision: underline means you can act",
      "The rule we settled on is simple enough to fit on a sticky note: if something is underlined, you can activate it. If it isn't, you can't.",
      "That meant the card title is an underlined link, a clickable tag is underlined, and badges are never underlined. Colour alone doesn't carry the meaning, so it also works for people who don't see colour differences and on a phone in bright sunlight. It's also a rule developers can check in a code review without opening a contrast tool.",

      "## Testing",
      "We tested the design with colleagues from our legal department: people who use government services every day but don't think about interfaces for a living. That was the point. They're closer to the people who will actually meet these cards than designers or developers are.",
      "Then the implementation was tested separately, with a keyboard and a screen reader, because a design that works in Figma can still fail in the browser: a missing focus style, a heading at the wrong level, a link whose accessible name is only “Read more”.",

      "## What I learnt",
      "- Flexibility in a design system has a cost, and users pay it, not the team that asked for the option.\n- Nested interactive elements are a sign that a component is trying to be two things at once.\n- A visual rule that everyone can remember, like “underline means action”, does more for consistency than a long page of guidelines.\n- Arriving at the same answer as GOV.UK isn't a failure of imagination. Sometimes it's evidence the answer is right.",
      "The card is now one of the least exciting components in ID-SK. I think that's the best thing I can say about it.",
    ],
  },
  {
    slug: "what-accessibility-checkers-cant-see",
    category: "accessibility",
    kind: "Essay",
    title: "What accessibility checkers can't see, and whether AI will",
    date: "2026-11-17",
    excerpt:
      "A green score in an accessibility checker tells you the code follows some rules. It doesn't tell you whether a person can buy a coat. Can AI agents close that gap?",
    body: [
      "Every team I've worked with eventually asks the same question: if the checker says we're fine, are we fine? And now there's a newer version of it: if an AI agent can use our site, does that mean disabled people can too?",
      "I want to give an honest answer to both. The short version: automated checkers are useful and badly overrated. AI agents are genuinely more interesting than checkers, and I expect them to get much better. But I don't think they can replace a human judging how a page is experienced, and the reason is not only technical.",

      "## What a checker actually checks",
      "A rule-based checker such as axe, WAVE or Lighthouse looks at the code and asks yes-or-no questions. Does this image have an `alt` attribute? Does this input have a label? Is the contrast between these two colours at least 4.5:1? Is there a `lang` attribute on the page?",
      "Those are good questions, and the answers are reliable. But notice what kind of questions they are. They check whether something is present, not whether it makes sense.",
      "How much do they catch? It depends on how you count. In 2017 the UK Government Digital Service built [a deliberately broken page](https://accessibility.blog.gov.uk/2017/02/24/what-we-found-when-we-tested-tools-on-the-worlds-least-accessible-webpage/) and ran ten tools against it. 29% of the barriers weren't found by any tool, and the best single tool found around 40%. Deque, who make axe, later [analysed their own audits](https://www.deque.com/blog/automated-testing-study-identifies-57-percent-of-digital-accessibility-issues/) and found that automated tests covered about 57% of all issues by volume.",
      "Both numbers are true, and the difference is instructive. The common problems, like missing alt text or low contrast, are both frequent and easy to automate, so counting by volume looks good. The rarer, harder problems are the ones that stop people completely, and those are exactly the ones a rule can't express.",

      "## What falls through",
      "Here is a list of things I've seen pass every automated check and still fail a real person:",
      "- An image with alt text that is present but useless: “image”, “banner_final_v3.jpg”, or a description of the wrong thing.\n- A button labelled “Submit” on a page with three forms.\n- A focus order that technically exists but jumps from the header to the footer and back to the middle.\n- A focus indicator that is there, but is a 1px dotted line nobody can see.\n- A modal that traps keyboard focus, or lets it escape behind the overlay.\n- A product filter that updates the results silently, so a screen reader user has no idea anything changed.\n- An error message that is correctly linked to its field, but says “Invalid input” and nothing else.\n- A page that works at 100% zoom and breaks at 200%, or on a phone held sideways.\n- A checkout with a ten-minute timeout that a slower user never finishes.\n- Text that is technically readable and practically incomprehensible.",
      "There's also a structural blind spot. Most scanners test the page they're given. The [WebAIM Million](https://webaim.org/projects/million/), for example, scans home pages. But the barriers that cost the most are usually deeper: in a checkout, behind a login, in a state that only exists after you've added something to the basket and made a mistake. The UK's own monitoring body says plainly that keyboard access, visible focus and reflow need manual testing because automated tools are unlikely to find them.",
      "And there's the bigger gap: accessible is not the same as usable. You can build a form that passes WCAG and takes 140 Tab presses to complete. Every field is labelled, every colour passes contrast, and it's still exhausting. WCAG describes a floor, not an experience.",

      "## Enter the agents",
      "This is where AI looks promising, and where I think the optimists have a point. A language model doesn't only check whether an `alt` attribute exists. It can read it and say: this describes a logo, but the image is a size chart. It can look at a label and notice that “Submit” is ambiguous. An agent can actually operate the page: tab through it, open the filter, fill the form, read what the accessibility tree announces.",
      "Agents read the web in a way that is closer to assistive technology than to a human eye. They depend on the same names, roles and states that a screen reader uses. So it's tempting to say: if an agent trained on good data can complete the task through the accessibility tree, the page is accessible. Maybe even more reliably than a human tester, who gets tired and skips steps.",
      "Research from this year is a useful reality check.",
      "A study that built the [A11y-CUA dataset](https://arxiv.org/abs/2602.09310) asked a strong agent, Claude Sonnet 4.5, to complete 60 everyday computer tasks under different conditions. With normal mouse and screen access it succeeded about 78% of the time. Forced to work keyboard-only, like a screen reader user, that dropped to about 42%. With a magnified viewport, like a low-vision user, to about 28%. Blind and low-vision human participants, doing the same tasks with their own tools, succeeded about 85% of the time.",
      "Another study, [“Are We There Yet?”](https://arxiv.org/abs/2609.00524), gave a screen-reader-accessible agent to eight blind users for three weeks. Across more than a thousand real commands, the best model completed about half of the tasks. The failures were very human-shaped: the agent invented controls that weren't there, couldn't find options hidden in a dialog, dropped half of a two-part instruction, or did everything right and then forgot to press Save. The participants didn't want an autonomous replacement. They wanted a collaborator that helps them understand an interface and recover when stuck.",
      "Jakob Nielsen [read the same results](https://jakobnielsenphd.substack.com/p/ux-roundup-20260925) more optimistically: half right is already competitive with how often screen-reader users succeed on badly built software, and the models improve quickly. I think that's fair. But it's an argument about agents as assistive technology, not about agents as judges of accessibility. Researchers working on agent-based checkers make the same distinction: completing a task and evaluating whether it's accessible are different abilities.",

      "## Why I don't think AI replaces the human view",
      "Suppose the agents get much better, as they will. I still see four problems.",
      "**An agent's success doesn't prove a person's success.** An agent doesn't get tired after the fortieth Tab press. It doesn't lose its place when a page reloads, if it keeps state well. It doesn't feel anxious when a payment form clears itself. It doesn't give up because it's the third bad website today. Its failures don't map onto human failures either: an agent can fail on a page that a skilled screen-reader user handles easily, and succeed on one that an older first-time user abandons. It has a different body, if you like, and accessibility is always about a particular body meeting a particular page.",
      "This is the point where my other job leaks in. I spent years on phenomenology, which is essentially the study of how things show up for someone. The cost of an inaccessible page isn't only in whether the task completes. It's in the effort, the uncertainty, the feeling of being treated as an afterthought. Those are real costs, they drive the click-away, and they only exist from the inside of an experience. A model can predict them. It can't have them.",
      "**“Good data” is human judgement in disguise.** It's true that an agent trained on excellent examples could become very good at spotting bad patterns. But where does “excellent” come from? From audits, user tests and complaints: from people. And disabled users aren't one population. Screen-reader users navigate by headings, or by links, or by searching. People with cognitive disabilities differ more from each other than from anyone else. A model learns what's typical, and accessibility is mostly about the edges.",
      "**Agents need accessibility too.** An agent reads the accessibility tree. If the tree is wrong, with unlabelled buttons or `div`s pretending to be links, the agent is blind in exactly the same places as the screen reader. So the agent can tell you something is wrong, but it can't see what a sighted user sees and compare. And that comparison is often the point.",
      "**Someone has to decide.** Accessibility involves trade-offs: how much information goes on a product card, whether a step can be removed, what an error message should say. Those are design decisions with consequences, and someone needs to be accountable for them. We already have a warning here. In 2025 the US Federal Trade Commission [ordered accessiBe to pay $1 million](https://www.ftc.gov/news-events/news/press-releases/2025/04/ftc-approves-final-order-requiring-accessibe-pay-1-million) over claims that its AI overlay could make any website WCAG-compliant. “The AI said it's fine” isn't a sign-off.",

      "## How I'd actually use AI",
      "None of this means ignoring AI. I'd use it a lot, just not as the judge:",
      "- As a first pass, beyond the rule-based checker: review alt text, labels, link text and error messages for meaning, not just presence.\n- As a tireless keyboard tester in CI: walk the checkout with Tab and Enter after every release, and flag where focus is lost or a step can't be completed.\n- As a translator: explain an audit finding to a developer in terms of their own component.\n- As a drafting tool: suggest alt text or plain-language rewrites for a human to approve.\n- As triage: help decide which pages a human expert and real users should look at first.",
      "And I'd keep people for the things only people can do: testing with disabled users, expert audits of the critical journeys, and design decisions about what the experience should be.",

      "## So, can it?",
      "My honest answer to the question I started with: AI will become very good at reading code the way assistive technology does, much better than today's checkers. It might even become nearly perfect at telling you that a page is broken. What it can't do is tell you what it's like to use, for someone who isn't it.",
      "That's not a reason to wait. It's a reason to put the agent next to the tester, not in place of them.",
    ],
  },
  {
    slug: "accessibility-is-a-business-case",
    category: "accessibility",
    kind: "Essay",
    title: "Accessibility is not a fine you avoid. It's revenue you're losing",
    date: "2026-11-17",
    excerpt:
      "Most conversations about web accessibility start with the law. I'd like to start with the checkout: who leaves it, how quickly, and how much money walks out with them.",
    body: [
      "Most conversations about web accessibility start with the law. Since June 2025 the European Accessibility Act has applied to e-commerce, so the question many companies ask is: what's the minimum we need to do to avoid a fine? I understand the question. I also think it's the wrong one, because it treats accessibility as a cost. For any business that sells online, it is closer to the opposite: a leak in the funnel that nobody is measuring.",
      "I look after a design system for public services, and before that I built an e-shop for a non-profit. In both cases the people who struggled were rarely the ones we imagined when we said “disabled users”. This essay is an attempt to explain why.",

      "## The click-away pound",
      "The best-known numbers come from the UK. The [Click-Away Pound survey](https://www.clickawaypound.com/) asked disabled people about shopping online. In its 2019 edition, 69% said they leave websites they find difficult to use. The researchers estimated the spending that walks away at £17.1 billion a year, around a tenth of all UK online spending, and up from £11.75 billion three years earlier.",
      "Two other findings matter even more for a shop owner. 83% of respondents said they limit their shopping to sites they already know are accessible, and 86% had paid more for a product on an accessible site rather than buy it cheaper somewhere harder to use. That's not a niche. That's loyalty, and it's pricing power, and it goes to whoever got there first.",
      "The global picture is similar. The [Return on Disability Group](https://www.rod-group.com/research-insights/annual-report-2024/) estimates that 1.6 billion people, about 22% of the world, live with a disability, with more than $2.6 trillion of disposable income in North America and Europe alone. Counting their friends and families, who also choose where to shop, the figure goes above $18 trillion.",

      "## They don't complain. They leave",
      "The part that surprises managers most is how silent this loss is. According to the same research, only around 8% of people with access needs contact a business about a barrier. And if they tried, many would get stuck on the contact form itself: unlabelled fields, a CAPTCHA they can't solve.",
      "So the barrier doesn't show up as a support ticket, a bad review or a complaint. It shows up as a bounce, an abandoned basket, a session that ends on the delivery page. In the analytics it looks exactly like a customer who changed their mind.",
      "It's worth reading [Rick Williams](https://abilitynet.org.uk/news-blogs/eight-websites-didnt-want-my-money-clickawaypound-2019), one of the survey's authors, who is blind, describe trying to buy things on eight well-known websites. What comes through is not anger but tiredness. Every unlabelled button is a small guess. Every focus trap in a cookie banner is a dead end. After a few of those, you don't fight the site. You go somewhere that respects your time.",
      "And the web is not getting better on its own. The [WebAIM Million 2026](https://webaim.org/projects/million/) report found detectable WCAG failures on 95.9% of the top million home pages, up from 94.8% a year before, with 56 errors per page on average. Shopping sites were among the worst. Low-contrast text alone was found on almost 84% of pages.",

      "## Who is “disabled”? More people than you think",
      "When we say accessibility, people picture a blind person with a screen reader or a wheelchair user. They matter. But if that is the whole picture, the business case looks small, and it isn't.",
      "Microsoft's inclusive design team describes a [persona spectrum](https://inclusive.microsoft.design/): the same barrier can be permanent, temporary or situational. Someone with one arm, someone with a broken wrist, and a new parent holding a baby all need the same thing from a checkout: it has to work with one hand. A blind user, someone after cataract surgery and a driver glancing at a phone all need things that don't depend on seeing every detail. Solve it for one, and you've solved it for many.",
      "The same is true of cognition. A “cognitive disadvantage” doesn't only mean an intellectual disability. It means being 78 and not trusting yourself with a form that clears when you make a mistake. It means being tired, stressed, distracted, reading in a second language, or simply not being good with technology. [Eurostat](https://ec.europa.eu/eurostat/web/interactive-publications/digitalisation-2026) reports that in 2025, 93% of people in the EU used the internet every week, yet 40% lacked basic digital skills. That is a huge number of customers who need clear labels, plain language, predictable steps and error messages that say what to do next.",
      "And then there's the sun. Pale grey text on white might look elegant on a calibrated monitor in a design studio. On a phone at a tram stop in July it's invisible. Contrast isn't a favour to a minority, it's a condition for anyone reading outside.",

      "## The silver economy",
      "This is the group I think e-shops underestimate most. A European Commission study estimated the spending of people over 50 at €3.7 trillion in 2015 and projected around €5.7 trillion by 2025. If they were a country, the study notes, they would be the third largest economy in the world.",
      "Ageing brings exactly the things accessibility guidelines describe: weaker eyesight and contrast sensitivity, less precise fine motor control, slower reactions, less patience with interfaces that change every year. Most older customers will never call themselves disabled, and they won't use assistive technology. They'll just find the font too small, the button too fiddly and the session timeout too short, and they'll leave. They are also, very often, the ones with money to spend.",

      "## What this looks like in an e-shop",
      "None of this requires a redesign. In my experience the barriers that cost the most sales are boring and specific:",
      "- Product images without alt text, so a screen reader user hears a file name instead of “navy wool coat, front view”.\n- Colour swatches and size pickers that only work with a mouse, or say nothing about which option is selected.\n- Filters that reload the page and send keyboard focus back to the top.\n- Form fields with placeholder text instead of labels, which disappears as soon as you start typing.\n- Error messages in red only, or at the top of a long form, or that clear what you entered.\n- A CAPTCHA, a timed session or a payment pop-up that can't be completed without seeing or without a mouse.\n- Low-contrast prices, disclaimers and “add to basket” buttons.",
      "Each of these is also a usability problem for everybody else. Fixing them doesn't produce a special version of the shop. It produces a better shop.",

      "## Why a chatbot or an overlay is not the answer",
      "There's a tempting shortcut: keep the inaccessible site, and add a chat assistant or an accessibility overlay on top. “If someone can't use the filters, they can just ask the bot.”",
      "I don't think this works, for three reasons. First, it doesn't remove the barrier, it moves it. The user still has to find the chat, operate it, and trust it, and chat widgets are often among the least accessible parts of a page. Second, a conversation is a slower interface than a well-built page for most tasks. Comparing three coats by price and size is easy to scan and hard to talk through. Third, it puts the work back on the customer: instead of the shop being usable, the customer has to explain what they need. I wrote about the same mistake in public services in a separate note: AI works much better as an extra way in than as a patch over something broken.",

      "## Accessible sites are easier for machines, too",
      "The newest argument surprised even me. More and more shopping will be done, or at least started, by AI agents and AI search: a browser assistant that compares products, an answer engine that summarises a page and links to it.",
      "These systems read pages in much the same way assistive technology does. OpenAI's [publisher FAQ](https://help.openai.com/en/articles/12627856-publishers-and-developers-faq) for its Atlas browser says it directly: making your website more accessible helps its agent understand it better, because the agent relies on the same labels and roles that support screen readers.",
      "I'd add one caution here, which accessibility practitioners like [Adrian Roselli](https://adrianroselli.com/2025/10/openai-aria-and-seo-making-the-web-worse.html) have made loudly: the answer is not to sprinkle ARIA everywhere. ARIA is a repair kit for when native HTML can't do the job, and pages that lean on it heavily are often less accessible, not more. What helps people and machines alike is the basics done properly:",
      "- Real headings in a logical order, so the structure of the page can be understood without seeing it.\n- Native `button`, `a`, `label`, `select` and `input` elements instead of clickable `div`s.\n- Descriptive link and button text: “Add navy wool coat to basket”, not “Click here”.\n- Meaningful alt text for product images.\n- Tables for tabular data, lists for lists, landmarks for regions.",
      "The same structure helps ordinary search, because a clear heading hierarchy and descriptive text tell a crawler what a page is about. It helps your own developers, because semantic markup is easier to maintain and test. And it makes content easier to reuse: in a feed, a voice assistant, a printout. Good structure is good for every reader, whether it's human or not.",

      "## So what would I do on Monday?",
      "- Stop asking “are we compliant?” and start asking “where do people give up?” Look at abandonment in the checkout and on forms, and test those flows with a keyboard and a screen reader.\n- Watch a few real people use the shop: someone older, someone with low vision, someone on a phone outside. Five sessions will teach you more than any automated report.\n- Fix the boring things first: contrast, labels, alt text, focus, error messages. They're cheap, and they affect everyone.\n- Build it into the design system, so every new component is accessible by default and nobody has to remember.\n- Don't buy a shortcut. An overlay or a chatbot won't fix the shop, and it can make it worse.",
      "Compliance tells you the minimum you're allowed to get away with. Customers don't shop at the minimum. They shop where it's easy, and they remember where it wasn't.",
    ],
  },
];
