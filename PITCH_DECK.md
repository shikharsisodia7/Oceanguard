# OceanGuard - Pitch Deck Source Document

**PURPOSE:** Feed this entire document to an AI slide deck generator (Gamma, Beautiful.ai, Canva AI, etc.) to create a visual pitch deck. Each section below is one track's pitch. Include the referenced screenshots as slide images.

**INSTRUCTIONS FOR THE AI SLIDE GENERATOR:**
- Create a separate slide deck (or section) for EACH track below.
- Use a dark ocean-themed color palette (deep navy #0a1628, teal accents #06b6d4, white text).
- Each track section should be 3-5 slides: Title, Problem, Our Solution, Live Feature Screenshots, Why We Should Win.
- Use the screenshots referenced in each section as slide images. The screenshot descriptions tell you what's being shown.
- Keep text minimal on slides -- bullet points, not paragraphs. The talking points are for the presenter, not the slides.

---

# GLOBAL ELEVATOR PITCH (Slide 1 of every deck)

**Slide Title:** OceanGuard -- AI That Plans Ocean Cleanups

**Slide Text:**
- Self-planning AI system for ocean cleanup
- Takes real-time pollution data and handles everything autonomously
- Scouting locations, calling contacts, posting jobs, onboarding volunteers, collecting donations, tracking impact
- End to end. No human organizes a thing.

**Slide Image:** Screenshot of the OceanGuard landing page hero section

---

# TRACK 1: BEST DESIGN HACK

**Prize:** Best aesthetic appeal, usability, simplicity, and overall UX.

### Slide 1 -- Title
**OceanGuard -- Best Design Hack**
A production-ready ocean intelligence platform with consistent design language across every page.

### Slide 2 -- Design Philosophy
- Unified dark/light theme system across all pages
- Consistent card layouts, spacing, color hierarchy, and typography
- No page feels stitched together -- every component shares the same design language
- Professional, polished UI -- not a hackathon prototype

### Slide 3 -- Interactive 3D Globe
- Spin, zoom, click any of 20 monitored cities worldwide
- Five toggleable data layers: kelp forests (green), trash zones (red), ocean currents (cyan), topography, ecosystem markers
- Smooth layer animations with slide-in control panel
- Prediction arcs showing debris drift over 6-48 hours

**Screenshot:** 3D globe zoomed into a city with multiple layers toggled on, layer control panel visible on the right

### Slide 4 -- Interactive Food Chain
- Fully animated 2D underwater scene with canvas rendering
- Clickable organisms across all trophic levels
- Climate scenario toggles (RCP 2.6 / Current / RCP 8.5) that visually shift the entire page
- Depth zones, bubbles, kelp forests, moving silhouettes

**Screenshot:** Food Chain page with an organism selected and the info panel open, climate scenario toggle visible

### Slide 5 -- Cleanup Dashboard
- Urgency rankings, weather forecasts, donation progress bars, live call transcripts, AI-generated job listings -- all in one view
- Expandable operations with contextual detail
- Zero clutter despite high information density

**Screenshot:** Cleanup Dashboard with an operation expanded showing job listings and call button

---

# TRACK 2: BEST HACK FOR SUSTAINABILITY IN EDUCATION

**Prize:** Promoting sustainability in classroom settings, K-12 or college.

### Slide 1 -- Title
**OceanGuard -- Sustainability in Education**
A competition system that makes ocean conservation measurable, motivating, and trackable for students.

### Slide 2 -- The Problem
- Students hear about sustainability but have no way to measure their impact
- Schools lack structured programs connecting classroom learning to real-world action
- There's no competitive incentive to keep students engaged long-term

### Slide 3 -- School Scoreboard
- Schools adopt real cities monitored by OceanGuard
- Earn points for verified real-world actions:
  - Classroom Missions: 50 pts (in-class ocean conservation lessons)
  - Cleanup Events: 200 pts + 2 pts per kg removed
  - Donations Raised: $1 = 1 pt
  - Awareness Activities: 75 pts (community outreach)
- Live leaderboard filterable by time period, school type (K-12 vs. college), and city

**Screenshot:** School Scoreboard leaderboard showing ranked schools with points, actions, and badges

### Slide 4 -- School Profiles & Badges
- Each school has a profile with points breakdown by category (bar chart)
- Action history with timestamps and verification status
- Earnable badges: First Action, 500 Points, 1000 Points, $100 Raised, 100kg Removed

**Screenshot:** A school's profile page showing the points breakdown chart and badge collection

### Slide 5 -- Admin Review System
- School-submitted actions require admin verification before points are awarded
- Prevents gaming the system
- Admin dashboard at /scoreboard/admin for reviewing pending actions

**Screenshot:** Admin review page showing pending actions with approve/reject options

---

# TRACK 3: BEST HACK FOR CLIMATE ACTION

**Prize:** Reducing climate impact or mitigating a climate problem.

### Slide 1 -- Title
**OceanGuard -- Climate Action Through Autonomous Cleanup**
An AI system that doesn't just monitor ocean pollution -- it organizes the response.

### Slide 2 -- The Problem
- Ocean pollution accelerates climate change by destroying carbon-absorbing ecosystems
- Phytoplankton produce 50-80% of Earth's oxygen -- declined 40% since 1950
- Kelp forests sequester 20x more carbon per hectare than terrestrial forests
- Debris, microplastics, and chemical runoff are killing these ecosystems
- Nobody is coordinating a systematic response

### Slide 3 -- How OceanGuard Fights Climate Change
- Monitors 20 cities worldwide for kelp health and trash levels in real time
- Prediction engine forecasts debris drift 6-48 hours ahead
- Self-plans cleanup operations ranked by urgency
- AI calls site contacts, generates job listings, collects donations
- Carbon credit tracking measures conservation impact of every cleanup

### Slide 4 -- Climate Education
- Interactive Food Chain page shows trophic cascades: sharks down 71% leads to phytoplankton collapse
- Climate scenario explorer: compare RCP 2.6 (strong action) vs. current trajectory vs. RCP 8.5 (worst case)
- Worst case: 70% phytoplankton loss, 90% kelp forest loss

**Screenshot:** Food Chain page with pessimistic climate scenario toggled, showing the cascade visualization and stats

### Slide 5 -- End-to-End Impact
- From detection to cleanup to carbon tracking -- one platform
- Solana donations fund supplies directly with zero friction
- School Scoreboard gets the next generation involved

**Screenshot:** Carbon Credits page showing the transaction ledger and accumulation chart

---

# TRACK 4: META -- ON-DEVICE AI WITH EXECUTORCH

**Prize:** Best use of ExecuTorch for on-device AI.

### Slide 1 -- Title
**OceanGuard -- Edge AI for Ocean Monitoring**
Deploying PyTorch models directly onto field hardware for offline, real-time environmental scanning.

### Slide 2 -- Why On-Device Matters
- Ocean cleanup sites have unreliable or no internet connectivity
- Cloud-dependent AI creates latency that slows real-time decision-making
- Field hardware needs to classify threats instantly without round-trips to a server
- ExecuTorch makes this possible by optimizing PyTorch models for edge deployment

### Slide 3 -- Four ExecuTorch Models
- Coral Health Classification -- assess reef damage in real time
- Debris Detection -- identify and categorize marine trash
- Water Quality Analysis -- measure pollution indicators on-site
- Species Identification -- catalog marine life during surveys
- All running at sub-5ms inference on constrained hardware

**Screenshot:** Edge AI page showing the four model cards with specs and latency numbers

### Slide 4 -- Live Inference Simulator
- Interactive simulator demonstrates real-time inference on sample data
- Shows model confidence, classification results, and processing time
- Proof of concept for future hardware deployment at cleanup sites

**Screenshot:** Edge AI page with the inference simulator running, showing results

---

# TRACK 5: BEST USE OF GEMINI API

**Prize:** Best AI-powered app using Google Gemini.

### Slide 1 -- Title
**OceanGuard -- Gemini-Powered Environmental Intelligence**
Turning raw ocean data into actionable reports with Gemini 2.0 Flash streaming.

### Slide 2 -- What We Built
- AI Reports page generates comprehensive environmental analysis
- Gemini 2.0 Flash analyzes live data from all 20 monitored cities
- Input: kelp health ratings, trash levels, city scores, track movements, historical trends
- Output: full written report with specific findings and recommendations

### Slide 3 -- Real-Time Streaming
- Reports generate with live streaming -- text appears word by word as Gemini writes
- Users select date range and report type for targeted analysis
- Every report is unique because it's built from current database state
- Not canned templates -- genuine AI analysis of real environmental data

**Screenshot:** AI Reports page mid-generation, showing streamed text appearing in real time

### Slide 4 -- Why Gemini
- Gemini 2.0 Flash provides fast, high-quality analysis with streaming support
- Handles complex multi-city datasets with kelp density, trash concentrations, and trend data
- Transforms data that would take hours to analyze manually into instant actionable intelligence

**Screenshot:** A completed AI report showing analysis with city-specific findings

---

# TRACK 6: BEST USE OF ELEVENLABS

**Prize:** Natural, human-sounding audio for immersive experiences.

### Slide 1 -- Title
**OceanGuard -- AI Voice That Makes Real Phone Calls**
ElevenLabs powers a conversational AI agent that screens cleanup sites over the phone.

### Slide 2 -- The Feature
- OceanGuard autonomously calls site contacts to screen cleanup locations
- The voice on the other end is ElevenLabs -- natural, human-sounding, not robotic
- Full multi-turn conversation: the AI introduces itself, explains the proposed cleanup, asks follow-up questions
- Topics covered: access, permits, timing, site conditions, safety concerns

### Slide 3 -- How It Works
- AI generates dynamic responses based on what the person actually says (OpenAI + Snowflake fallback)
- ElevenLabs converts each response to speech in real time
- Twilio handles the phone call and speech recognition
- Live transcript updates on the dashboard as the call happens
- Fallback: if ElevenLabs audio is unavailable, seamlessly switches to Polly.Amy (British accent) to match tone

**Screenshot:** Cleanup Dashboard with an expanded operation showing the call button and a live transcript of an ongoing call

### Slide 4 -- Why ElevenLabs Matters
- The difference between a system that feels automated and one that feels like a real person
- Natural voice builds trust with site contacts -- they're more likely to engage
- Dynamic TTS means every call sounds different because every response is generated fresh

---

# TRACK 7: BEST USE OF SOLANA

**Prize:** Best use of Solana's fast, low-cost blockchain.

### Slide 1 -- Title
**OceanGuard -- Blockchain-Powered Cleanup Donations**
Real Solana transactions funding real ocean cleanup operations.

### Slide 2 -- What We Built
- Full donation system running on Solana devnet
- Users generate a wallet in-browser, request a devnet airdrop, and donate
- Donations linked to specific cleanup operations with GoFundMe-style progress bars
- Four supply categories: Trash Bags & Supplies, Safety Equipment, Drone Maintenance, Research Fund

### Slide 3 -- Real On-Chain Transactions
- Every donation creates a real Solana transaction with a verifiable signature
- Transaction signatures link directly to Solana Explorer
- Donation records stored in database and synced with blockchain state
- Funding progress updates in real time per operation

**Screenshot:** Donation section showing wallet balance, donation form with supply categories, and a completed transaction with Solana Explorer link

### Slide 4 -- Why Solana
- Near-zero transaction costs -- fees don't eat into donations
- Instant confirmation -- donors see their impact immediately
- Transparent -- every transaction is publicly verifiable on-chain
- Scalable -- can handle high-frequency micro-donations without bottlenecks

---

# TRACK 8: BEST USE OF SNOWFLAKE API

**Prize:** Best use of Snowflake's LLM capabilities via REST API.

### Slide 1 -- Title
**OceanGuard -- Snowflake Cortex for Ocean Data Intelligence**
LLM-powered analysis and a dual-role integration as both analytics engine and calling fallback.

### Slide 2 -- Analytics Integration
- Analytics page integrates Snowflake Cortex for AI-powered data analysis
- Three analysis modes: Overview, Predictions, City Comparison
- Custom query mode: ask natural language questions about ocean data
- Snowflake handles trend detection, anomaly identification, and cross-city comparison

**Screenshot:** Analytics page showing an AI-generated analysis result from Snowflake Cortex

### Slide 3 -- Calling System Fallback
- Snowflake Cortex also serves as the fallback LLM for the robocalling system
- If the primary model (OpenAI) is unavailable, the system seamlessly switches to Snowflake for generating conversational responses
- Ensures the calling system never goes down -- always has an LLM available
- Dual-role: analytics engine + reliability layer

### Slide 4 -- Why Snowflake
- Single CURL command to add LLM capabilities
- Handles complex analytical queries on structured environmental data
- Free student trial made it accessible for our team
- REST API integration was straightforward and fast to implement

---

# TRACK 9: BEST USE OF MONGODB ATLAS

**Prize:** Best use of MongoDB Atlas for data management.

### Slide 1 -- Title
**OceanGuard -- MongoDB Atlas for Data Resilience**
Real-time mirroring of all critical environmental data for zero-downtime operations.

### Slide 2 -- What We Built
- MongoDB Atlas mirrors every critical data type in real time:
  - Drone scans, city monitors, kelp/trash tracks
  - Cleanup operations, donations, alerts
- Automatic background sync -- no manual intervention
- Complete data redundancy alongside our primary PostgreSQL database

### Slide 3 -- Why It Matters
- OceanGuard coordinates real cleanup operations -- data loss isn't an option
- If the primary database has issues, MongoDB Atlas has a complete copy
- Environmental data is irreplaceable -- you can't re-scan yesterday's ocean conditions
- Atlas free tier made this possible with no credit card required

**Screenshot:** Technology page showing the data flow architecture diagram

---

# TRACK 10: BEST .TECH DOMAIN NAME

**Prize:** .Tech domain for up to 10 years + desktop microphones.

### Slide 1 -- Title
**OceanGuard.tech -- The Future of Ocean Conservation**
A platform built to last, deserving of a domain that reflects its ambition.

### Slide 2 -- Why OceanGuard Deserves a .Tech Domain
- OceanGuard isn't a weekend project -- it's a production-ready platform with 10+ integrated features
- The .tech domain represents exactly what we are: a technology-first approach to environmental action
- OceanGuard.tech would be the permanent home for:
  - Real-time ocean monitoring across 20 cities
  - Autonomous cleanup coordination powered by AI
  - School competition platform for the next generation
  - Public donation portal for direct environmental impact

### Slide 3 -- Built to Expand
- The platform is designed for real-world deployment beyond the hackathon
- Hosting on a .tech domain gives us a professional, memorable presence
- Desktop mics would enable our team to continue collaborating remotely as we scale
- A 10-year domain commitment matches our long-term vision for ocean conservation technology

**Screenshot:** Landing page hero section showing the full OceanGuard branding

---

# QUICK REFERENCE TABLE

| Track | Slides Focus | Key Screenshot |
|-------|-------------|----------------|
| Best Design | 3D Globe, Food Chain, Dashboard UX | Globe with layers + Food Chain |
| Sustainability in Education | School Scoreboard, points, admin | Leaderboard + school profile |
| Climate Action | Food Chain cascades, predictions | Climate scenarios + Carbon Credits |
| Meta (ExecuTorch) | Edge AI models, inference sim | Edge AI page with simulator |
| Gemini API | AI Reports, streaming | Report mid-generation |
| ElevenLabs | Robocalling voice, live transcript | Call transcript on dashboard |
| Solana | Donations, wallet, tx signatures | Donation form + Explorer link |
| Snowflake API | Analytics AI, calling fallback | Analytics AI analysis result |
| MongoDB Atlas | Data mirroring architecture | Technology data flow diagram |
| .Tech Domain | Platform vision, expansion | Landing page hero |
