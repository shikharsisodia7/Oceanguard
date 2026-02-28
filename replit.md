# OceanGuard - AI Ocean Health Intelligence Platform

## Overview
OceanGuard is an AI-powered drone ocean health monitoring platform. Its primary purpose is to provide real-time insights into ocean conditions, facilitate cleanup operations, and promote environmental sustainability. Key capabilities include live data from simulated drone scans, AI-driven environmental reports, blockchain-based carbon credit tracking, comprehensive analytics, and interactive visualizations. The platform aims to be a leading solution in ocean conservation, leveraging advanced AI and data science to address critical environmental challenges.

## User Preferences
- Professional, polished design (not "vibe coded")
- No hackathon presentation labels visible to users
- All track integrations presented as natural product features

## System Architecture
The platform is built with a **React + TypeScript + Vite + Tailwind CSS** frontend, utilizing **Shadcn/UI** for components, **Recharts** for data visualization, and **Framer Motion** for animations. Interactive 3D visualizations are powered by `react-globe.gl` and **Three.js**. The backend is an **Express.js** application, using **Drizzle ORM** with **PostgreSQL**.

Key architectural decisions include:
- **Real-time Data Processing**: Background generators for drone scans and global tracking data, with frontend polling for live updates.
- **AI Integration**:
    - **OpenAI gpt-4o-mini** (with **Groq Llama 3.3 70B** as primary, OpenAI as fallback) for the AI sustainability chatbot (GreenBot) and AI job listing generation.
    - **Gemini 2.0 Flash** for streaming AI environmental reports.
    - **Snowflake Cortex AI** for LLM-powered ocean data analysis and conversational response generation for call verification.
- **Voice Features**: Browser SpeechSynthesis API for dashboard narration and **ElevenLabs** for advanced TTS in call verification and live operations alerts.
- **3D Globe Visualization**: An interactive `react-globe.gl` instance displays city markers, kelp/trash overlays, and animated movement predictions. Topographic texture switching, animated ocean currents, pulsing kelp forest rings, and ecosystem info markers enhance the interactive experience.
- **Data Management**: **PostgreSQL** serves as the primary database, with **MongoDB Atlas** for data mirroring of scans, cities, tracks, cleanups, donations, and alerts.
- **Blockchain Integration**: **Solana devnet** is used for processing cleanup supply donations, enabling transparent and traceable funding.
- **Interactive Experiences**:
    - **Drone Demo**: A full drone operator console simulation (`/drone-demo`) with SVG map, waypoint placement, animated drone flight, canvas camera feed (RGB/IR), live HUD telemetry (battery, signal, altitude, speed, GPS), probabilistic detection system, scan mode, mission reports (Groq AI), voice narration (ElevenLabs), and mission replay.
    - **Ocean Response Game**: A real-time pollution response game on a California coast SVG map with resource management and AI briefings.
    - **LIVE OPS**: A real-time incident feed simulating ocean threats and cyber attacks, featuring an incident console, AI briefings, voice alerts, and a scoring system.
    - **Responsible AI Dashboard**: A dedicated page for ethical AI principles, model audit trails, social impact metrics, and an AI decision pipeline.
- **UI/UX Design**: A professional, polished design with dark/light mode support, a persistent sidebar navigation, and a focus on intuitive data presentation.
- **System Design**: A global seed system initializes 20 cities with historical data, and a real-time global tracking engine continuously updates city-specific kelp and trash levels.

## External Dependencies
- **OpenAI**: For AI chatbot (GreenBot), AI job listing generation, and sentiment analysis.
- **Google Gemini**: For AI-powered environmental reports.
- **Groq**: Primary fast AI provider for chatbot (Llama 3.3 70B).
- **ElevenLabs**: For advanced Text-to-Speech in call verification and live operation alerts.
- **Solana**: For blockchain-based cleanup donations (devnet).
- **Snowflake**: For LLM-powered ocean data analysis and AI-generated conversational responses.
- **Twilio**: For voice call handling, speech recognition, and webhooks in the verification calling system.
- **MongoDB Atlas**: For mirroring operational data.
- **Web Speech API**: Browser-native API for voice narration on the dashboard.
- **CrowdStrike**: Integrated for cyber defense mini-mode within the LIVE OPS feature.
- **WebSpatial**: Mentioned as an AR/VR integration in the Technology page, implying potential future or conceptual AR/VR features.
- **Drizzle ORM**: Used for database interaction with PostgreSQL.
- **react-globe.gl / Three.js**: For interactive 3D globe visualization.