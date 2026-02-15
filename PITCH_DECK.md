# OceanGuard - Pitch Deck for Track Judges

Use this when judges come to your table. Each section maps to a specific track prize. Lead with the relevant section depending on which judge is in front of you.

---

## ELEVATOR PITCH (Use for every judge, 15 seconds)

OceanGuard is a self-planning AI system for ocean cleanup. It takes real-time pollution data, identifies where debris is concentrated, predicts where it's heading, and then handles the entire cleanup process autonomously -- calling site contacts, generating job listings, onboarding volunteers, collecting donations, and tracking environmental impact. Start to finish, no human has to organize a thing.

---

## BEST DESIGN HACK

**What to highlight:** Aesthetic, usability, simplicity, user experience.

**Talking points:**

- The entire platform uses a consistent dark/light theme with a polished, professional design -- not a hackathon prototype, a production-ready product.
- The interactive 3D globe lets you spin, zoom, click cities, and toggle between five visual data layers (kelp forests, trash zones, ocean currents, topography, ecosystem markers) -- all with smooth animations and intuitive controls.
- The Food Chain page is a fully interactive 2D underwater scene with canvas-animated organisms, depth zones, bubbles, and kelp forests. Click any organism to explore the food web.
- Every page follows the same design language -- cards, badges, spacing, color hierarchy. Nothing feels stitched together.
- Climate scenario toggles let you visually compare optimistic, current, and pessimistic outcomes side by side.
- The cleanup dashboard shows urgency rankings, weather forecasts, donation progress bars, live call transcripts, and AI-generated jobs -- all in one view without feeling cluttered.

**Show them:** Landing page, 3D globe (toggle layers on/off), Food Chain page (click organisms, toggle climate scenarios), Cleanup Dashboard (expand an operation).

---

## BEST HACK FOR SUSTAINABILITY IN EDUCATION

**What to highlight:** Promoting sustainability in classroom settings, K-12 or college.

**Talking points:**

- The School Scoreboard is a competition system built specifically for K-12 and college students.
- Schools adopt cities being monitored by OceanGuard and earn points for real-world sustainability actions:
  - Classroom Missions (50 pts) -- in-class lessons about ocean conservation
  - Cleanup Events (200 pts + 2 pts per kg removed) -- real beach/waterway cleanups
  - Donations Raised ($1 = 1 pt) -- fundraising for cleanup operations
  - Awareness Activities (75 pts) -- community outreach and education campaigns
- Schools are ranked on a live leaderboard filterable by time period, school type (K-12 vs. college), and city.
- Each school has a profile page showing points breakdown by category, action history, and earned badges (first action, 500 points, 1000 points, $100 raised, 100kg removed).
- There's an admin review system where school actions are verified before points are awarded -- preventing gaming the system.
- The competitive format makes sustainability measurable and motivating for students instead of abstract.

**Show them:** Scoreboard leaderboard (filter by school type), click into a school profile, show the points breakdown chart, show the admin review page at /scoreboard/admin.

---

## BEST HACK FOR CLIMATE ACTION

**What to highlight:** Reducing climate impact, providing a solution to mitigate climate problems.

**Talking points:**

- OceanGuard directly addresses ocean pollution -- one of the biggest accelerators of climate change. Marine debris disrupts carbon-absorbing ecosystems like kelp forests and phytoplankton, which capture as much CO2 as all terrestrial plants combined.
- The platform doesn't just monitor -- it acts. It self-plans cleanup operations, ranks them by urgency, and handles the entire coordination process autonomously.
- The prediction engine forecasts debris drift over 6-48 hours so crews intercept pollution before it spreads further.
- The Food Chain page educates users on trophic cascades -- how losing 71% of sharks leads to phytoplankton collapse, threatening 50-80% of Earth's oxygen production.
- Climate scenario toggles show the difference between strong action (RCP 2.6), current trajectory, and worst case (RCP 8.5) on marine ecosystems.
- Carbon credit tracking measures the conservation impact of every cleanup operation.
- Solana-powered donations fund cleanup supplies directly, removing friction from climate action.

**Show them:** Food Chain page (climate scenarios), 3D globe (kelp vs. trash zones), Cleanup Dashboard (urgency rankings), Carbon Credits page.

---

## META: ON-DEVICE AI WITH EXECUTORCH

**What to highlight:** Deploying PyTorch models on-device with ExecuTorch.

**Talking points:**

- The Edge AI page showcases four ExecuTorch models designed for deployment on edge hardware -- no cloud dependency, no internet required.
- Models include coral health classification, debris detection, water quality analysis, and species identification.
- The live inference simulator demonstrates sub-5ms inference times on constrained hardware.
- This is the proof of concept for how OceanGuard will collect field data in the future -- deploying scanning models directly onto hardware at cleanup sites for real-time environmental assessment.
- ExecuTorch enables running optimized PyTorch models on mobile and embedded devices, which is critical for ocean environments where connectivity is unreliable.

**Show them:** Edge AI tab, run the inference simulator, show the four model cards with their specs and latency numbers.

---

## BEST USE OF GEMINI API

**What to highlight:** Building AI-powered features with Google Gemini.

**Talking points:**

- The AI Reports page uses Gemini 2.0 Flash to generate comprehensive environmental analysis reports with real-time streaming.
- Users select a date range and report type, and Gemini analyzes real data from our database -- kelp health ratings, trash levels, city scores, track movements -- and produces a full written report with specific recommendations.
- The reports aren't canned templates. Gemini receives live data context from all 20 monitored cities, including current kelp density, trash concentrations, and historical trends, then generates unique analysis each time.
- Streaming means the report writes itself in front of you in real time -- the text appears word by word as Gemini generates it.
- This turns raw environmental data into actionable intelligence that cleanup coordinators can actually use.

**Show them:** AI Reports page, generate a report with a date range, watch the streaming output fill in live.

---

## BEST USE OF ELEVENLABS

**What to highlight:** Natural, human-sounding audio for immersive experiences.

**Talking points:**

- ElevenLabs powers the voice in our AI robocalling system. When OceanGuard calls site contacts to screen cleanup locations, the voice on the other end is generated by ElevenLabs -- natural, conversational, not robotic.
- The AI agent uses ElevenLabs TTS to speak dynamically generated responses. Every call is different because the AI is responding to what the person actually says -- asking follow-up questions about access, permits, timing, conditions, and safety.
- We also have a fallback system -- if ElevenLabs audio isn't available, the call seamlessly switches to Twilio's built-in voice (Polly.Amy, British accent) to match the tone.
- The dashboard narration feature also uses voice synthesis to read out the ocean health status aloud.
- ElevenLabs makes the difference between a system that feels automated and one that feels like you're talking to a real person.

**Show them:** Cleanup Dashboard, expand an operation, hit the call button, watch the live transcript as the AI speaks with ElevenLabs voice. If possible, put it on speaker so judges can hear the voice quality.

---

## BEST USE OF SOLANA

**What to highlight:** Fast, efficient blockchain transactions.

**Talking points:**

- The cleanup donation system runs entirely on Solana devnet with real on-chain transactions.
- Users can generate a Solana wallet directly in the browser, request a devnet airdrop for test SOL, and donate to specific cleanup operations.
- Donations are categorized by purpose -- trash bags and supplies, safety equipment, drone maintenance, research funding -- so donors know exactly what they're funding.
- Each donation creates a real Solana transaction with a verifiable signature that links to Solana Explorer.
- Donations can be linked to specific cleanup operations, and the funding progress updates in real time with a GoFundMe-style progress bar.
- We chose Solana for near-zero transaction costs and instant confirmation -- critical for a donation system where you don't want fees eating into contributions.

**Show them:** Cleanup Dashboard, scroll to donation section, generate a wallet, request airdrop, make a donation, show the transaction signature on Solana Explorer.

---

## BEST USE OF SNOWFLAKE API

**What to highlight:** LLM-powered analysis using Snowflake's REST API.

**Talking points:**

- The Analytics page integrates Snowflake Cortex for AI-powered data analysis on our ocean monitoring dataset.
- Users can run three types of analysis -- overview, predictions, and city comparison -- all powered by Snowflake's LLM capabilities through their REST API.
- There's also a custom query mode where users can ask natural language questions about the data and Snowflake Cortex generates analytical responses.
- The AI conversation response system also uses Snowflake Cortex as a fallback LLM -- if the primary model (OpenAI) is unavailable, the robocalling system seamlessly switches to Snowflake for generating conversational responses.
- Snowflake handles the heavy analytical lifting -- trend detection, anomaly identification, and cross-city comparison -- that would take hours to do manually.

**Show them:** Analytics page, run an AI analysis (overview or comparison), show the custom query feature, mention the Snowflake fallback in the calling system.

---

## BEST USE OF MONGODB ATLAS

**What to highlight:** Cloud database for data management.

**Talking points:**

- MongoDB Atlas serves as our data mirroring layer for redundancy and resilience.
- Every critical data type -- drone scans, city monitors, kelp/trash tracks, cleanup operations, donations, and alerts -- is synced to MongoDB Atlas in real time.
- This ensures that if the primary PostgreSQL database has issues, there's a complete mirror of all environmental data in MongoDB.
- The sync runs automatically in the background -- no manual intervention required.
- For a platform coordinating real cleanup operations, data loss isn't an option. MongoDB Atlas gives us that safety net with their free tier, no credit card required.

**Show them:** Mention the mirroring architecture, show the technology page where data flow is visualized. If you have MongoDB Atlas dashboard access, show the collections with real synced data.

---

## QUICK REFERENCE: WHICH FEATURES TO SHOW EACH JUDGE

| Judge | Primary Feature | Secondary Features |
|-------|----------------|-------------------|
| Best Design | 3D Globe + Food Chain | Landing page, Cleanup Dashboard layout |
| Sustainability in Education | School Scoreboard | Admin review, points system |
| Climate Action | Food Chain (climate scenarios) | Predictions, Carbon Credits |
| Meta (ExecuTorch) | Edge AI page | Inference simulator |
| Gemini | AI Reports (streaming) | Data context from 20 cities |
| ElevenLabs | Robocalling (live call) | Voice narration |
| Solana | Donation system | Wallet generation, tx signatures |
| Snowflake | Analytics AI analysis | Custom queries, calling fallback |
| MongoDB | Data mirroring architecture | Technology page |
