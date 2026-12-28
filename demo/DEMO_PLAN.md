# NexusAgent client demo: plan, script and outreach copy

Target client: US businesses with customers on site and one or more locations.
The video leads with a restaurant and then shows hotels, auto service and retail.

## 1. The product

**What it does.** A customer taps one button on a tablet or counter screen and talks to an AI
agent about their visit. The agent replies out loud, asks for contact details when something
went wrong, and gives the customer a reference number. The manager sees a ticket with a summary,
the customer's number, a priority and a deadline.

**Who it is for.** Owners and operations managers who serve customers in person, above all those with several locations.

**The problem it solves.** Most unhappy customers say nothing at the time. The business learns
about it from a public review, or never.

**Built with.** Next.js 15, React 19 and Tailwind for the app, MongoDB for the data, and OpenAI for
listening, thinking and speaking (ElevenLabs is an optional voice).

### Features, ranked by value to a client

| # | Feature | Why a client pays for it | In the video |
|---|---|---|---|
| 1 | Spoken feedback in under a minute | Customers who skip forms will talk | Scene 4 |
| 2 | Complaints become tickets with a contact, priority and deadline | An unhappy customer can be called back | Scene 5 |
| 3 | Follow-up status: Pending, Contacted, Resolved | Nothing is forgotten, and someone owns it | Scene 5 |
| 4 | Top issues, satisfaction and ratings in one view | Shows what to fix first | Scene 6 |
| 5 | Compare locations, issue heat map, regional totals | Finds the branch or problem that needs help | Scene 7 |
| 6 | Your own brand, agent name, voice, questions and knowledge | Feels like part of the business | Scene 8 |
| 7 | Three agent types: reviews, complaints, support | One product for several jobs | Scene 8 |
| 8 | Reference number for the customer | Shows the customer they were heard | Scene 4 |
| 9 | Works in the browser | Nothing to install | Scene 9 |
| 10 | Manager and admin access | Managers see their location, owners see all | Not shown |
| 11 | Email alerts for new complaints | Urgent issues reach someone fast | Not shown |
| 12 | English, Urdu and Hindi | Serves more customers | Not shown (no Spanish yet) |

### User flows, ranked the same way

1. **Customer:** taps the microphone, talks, gives contact details, gets a reference number.
2. **Manager:** opens Reviews, opens the ticket, calls the customer, marks it Contacted, then Resolved.
3. **Owner:** opens the overview, sees the top issues, compares locations in Reports.
4. **Staff:** signs in once on the counter device and leaves it ready for customers.
5. **Admin:** adds locations and their sign-ins on the Shops tab.

## 2. Scene plan

Total length: **2 minutes 5 seconds**. "Click path" is what `record/record.mjs` does in the real app. Scenes without one are animated titles. The AI Scripto logo stays on screen in every scene.

### Scene 1: The customer you never hear from (0:00 to 0:09, 9.5 seconds)

- **On screen:** A customer walks out of a bright doorway. "No complaint" and "No call" appear, the door shuts, and a question mark is left.
- **Voiceover:** "A customer just walked out, unhappy. They didn't complain. They didn't call. They just won't be back. And you'll never know why."

### Scene 2: Why feedback gets lost (0:09 to 0:17, 8 seconds)

- **On screen:** Empty comment cards and unread survey emails, then a one-star public review drops on top.
- **Voiceover:** "Comment cards sit empty. Survey emails get ignored. And by the time the bad review goes public, it's too late."

### Scene 3: Meet NexusAgent (0:17 to 0:28, 11 seconds)

- **On screen:** The NexusAgent name, then the agent on a counter screen.
- **Voiceover:** "Meet NexusAgent, from AI Scripto. An AI voice agent at your front counter. Customers just talk, and you find out exactly what to fix."

### Scene 4: A real conversation (0:28 to 1:01, 33 seconds)

- **On screen:** The real agent at Copper Fern Kitchen, Austin. The customer, Michael, talks; Ava answers; a reference number appears.
- **Click path:** Open the voice agent. Tap the microphone, speak, tap to send. Wait for Ava's reply. Tap, give name and number, tap to send. The conversation saves itself and shows the reference card.
- **Voiceover:** "Watch. One tap, and the customer speaks. No forms. No typing. Done in under a minute."
- **Conversation:**
  - Michael: "Honestly, not great. We waited forty minutes for a table, and then the food came out cold."
  - Ava: "I'm so sorry. That's not the evening you came here for. Can I get your name and number, so our manager can make it right?"
  - Michael: "Sure. It's Michael Carter. Five one two, five five five, zero one four two."
  - Ava: "Thank you, Michael. Our manager will call you personally."

### Scene 5: From complaint to follow-up (1:01 to 1:11, 9.5 seconds)

- **On screen:** The same complaint on the manager's dashboard: summary, contact, priority and deadline.
- **Click path:** Dashboard, Reviews tab. Click the Michael Carter row. In the ticket, click Mark Contacted.
- **Voiceover:** "Seconds later, it's on the manager's screen. What went wrong, who to call, and a deadline to make it right. One click, and your team owns the follow-up."

### Scene 6: See what customers love (1:11 to 1:18, 7 seconds)

- **On screen:** Satisfaction, ratings and sentiment, then the top issues and suggestions.
- **Click path:** Dashboard overview. Scroll from Business health to Outlet Performance, then to Top Issues Requiring Attention.
- **Voiceover:** "And every conversation adds up. See what customers love, and what keeps going wrong."

### Scene 7: Compare every location (1:18 to 1:25, 7 seconds)

- **On screen:** Eight locations side by side, then the heat map with one row lit up.
- **Click path:** Reports tab, All Time, Apply Filters (done before recording). Click Issue Heat Map.
- **Voiceover:** "Compare every location. Spot the pattern. And fix small problems, before they cost you customers."

### Scene 8: One agent, many industries (1:25 to 1:40, 15.5 seconds)

- **On screen:** The same agent for a restaurant, a hotel, an auto shop and a store, each in its own colors, then all four together.
- **Click path:** Open each business's agent and tap the microphone.
- **Voiceover:** "Restaurants can save a bad night. Hotels can fix the room before checkout. Auto shops hear how the service really went. Retailers learn what shoppers couldn't find. Same agent. Your brand, your questions, your voice."

### Scene 9: Why it is easy to start (1:40 to 1:53, 13 seconds)

- **On screen:** Three cards (No app, No forms, Runs in the browser), then three benefits with check marks.
- **Voiceover:** "No app to download. No forms to fill. It runs in the browser, on a tablet you already have. Hear more customers. Win back unhappy ones. And always know what to fix first."

### Scene 10: Book your free consultation (1:53 to 2:05, 11.5 seconds)

- **On screen:** AI Scripto logo, the question, the booking button, support@aiscripto.com and the web address.
- **Voiceover:** "So, what would your customers tell you? Book your free consultation with AI Scripto. Fifteen minutes is all it takes."

**How it persuades.** The hook opens a question (why did they leave?) before naming any product.
The problem scene shows the cost: a public one-star review. One customer, Michael, carries the story from
complaint to follow-up. The industry scene lets each viewer see their own business. The last line
turns the question on the viewer, and the ask is small: fifteen minutes, free.

## 3. Setup, demo data and screens to avoid

Setup and build commands are in [README.md](README.md). `./build.sh all` does everything below by itself.

**Demo data (all fictional).** Copper Fern Kitchen, a restaurant group with 8 US locations (Austin, Dallas,
Chicago, Phoenix, Denver, Nashville, Tampa, San Diego) and 497 customer conversations; plus Bluestem Suites (hotel),
Redline Ridge Auto Care and Willow & Wren Home (retail). Phone numbers use the reserved 555-01xx range.

| Screen | Problem | What the video does |
|---|---|---|
| Staff sign-in (`/agent-login`) | Internal screen, no value to a client | Never shown |
| Overview, "Ask about your reviews" | The AI search is switched off in this version | Never shown |
| Reports | Empty until you press Apply Filters | Filters are applied before recording |
| Dashboard and Shops | Says "Province", lists Pakistani locations, uses British dates | A US copy of the app is recorded |
| Overview with little data | Charts look empty | Seeded with 497 conversations |
| Website widget | Switched off in this version | Not promised in the video |

**Fix in the product before a US launch**

1. The US wording, states and dates exist only in the demo copy.
2. In `src/hooks/use-audio-player.ts`, when a reply arrives slower than it is spoken, one sentence can repeat and the next is skipped.
3. `support` agents do not save the customer's contact details to the dashboard.
4. `npm ci` fails because `package-lock.json` does not match `package.json`.

The app does not answer phone calls, so the video does not say it does.

## 4. Automation

| Job | File |
|---|---|
| Walk through the app and record it at 1920x1080 and 1080x1920 | `record/record.mjs` |
| Edit it into 16:9, 9:16, 4:5 and a 57-second story, each opening on its cover | `video/`, `build.sh` |
| Voiceover (Kokoro, runs locally, no credits) | `audio/voiceover.py` |
| Music, sound effects and mix | `audio/mix.py` |
| Titles, zooms, cursor, captions, call to action (Remotion) | `video/` |
| Run it all and merge with ffmpeg | `build.sh` |

## 5. Lead generation copy

**Call to action:** Book a free 15-minute consultation

**Spoken:** "So, what would your customers tell you? Book your free consultation with AI Scripto. Fifteen minutes is all it takes."

### Cold email

> **Subject:** The customers who don't complain
>
> Hi {first name},
>
> When someone leaves {business} unhappy, how do you find out? For most owners it's a public review, or not at all.
>
> We built NexusAgent for that moment. A customer taps a tablet at your counter and just talks. If something went wrong, your manager gets a ticket with what happened, who to call and a deadline to make it right.
>
> Here it is in two minutes: {video link}
>
> Would a free 15-minute call next week be useful? I'll show you how it would sound with your name and your questions.
>
> {your name}
> AI Scripto · support@aiscripto.com · aiscripto.com/contact

### LinkedIn message

> Hi {first name}, quick question: when a customer leaves {business} unhappy, how do you hear about it? We made a tablet agent that lets them just say it, and sends your manager who to call and why. Two-minute demo: {video link}. Happy to show you a version with your brand on it, free, 15 minutes.

### Three titles, with thumbnail text

| Video title | Thumbnail text |
|---|---|
| Your Unhappiest Customers Never Complain. Here's How to Hear Them. | They won't tell you. |
| Watch an AI Agent Turn a Bad Night Into a Second Chance | Win them back |
| What If Every Customer Told You the Truth? (2-Minute Demo) | What would they say? |

Send the video only where you may contact people: US email law (CAN-SPAM) asks for a real sender, a postal address and a way to opt out.
