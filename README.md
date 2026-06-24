<div align="center">
  <h1>🦸‍♂️ Community Hero</h1>
  <p>A smart platform for community reporting and issue tracking, powered by AI.</p>
</div>

## Overview
Community Hero is an application that allows users to report community issues (like potholes, graffiti, or maintenance needs) and view them on an interactive map. It uses Google's GenAI to process reports and features an automated pipeline to manage tasks and coordinate with authorities.

## Features
- **Interactive Map**: View reported issues geographically in your community.
- **Report Form**: Easily submit new issues with relevant details.
- **Authority Queue**: Track and manage issues assigned to relevant authorities.
- **Dashboard**: Get an overview of all system statistics and analytics.
- **AI Agent Pipeline**: Automated processing of reports using Google GenAI.

## Tech Stack
- **Frontend**: React (Vite), Tailwind CSS, Lucide React, Recharts
- **Backend/API**: Node.js, Express, Google GenAI SDK
- **Maps Integration**: Google Maps API

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set up environment variables:
   Copy `.env.example` to `.env` and add your Gemini API key (and Google Maps API key if required).
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
3. Run the app:
   ```bash
   npm run dev
   ```
