You are a Senior Frontend Developer and AI Integration Expert. Please create a **single HTML file (index.html)** named 'YouTube Idea Miner' that works by importing external libraries (Vue.js, Tailwind CSS, etc.) via CDN.

The goal of this application is to search for videos by keyword, identify 'Viral' videos with high views relative to subscribers, analyze the comments of those videos, and receive new content idea suggestions via Gemini.

### 1. Technology Stack & Environment
- **Format**: Single `.html` file containing all CSS, JS, and HTML.
- **Framework**: Vue.js 3 (Use CDN, Options API or Composition API).
- **Style**: Tailwind CSS (Use CDN).
- **HTTP Client**: Axios (Use CDN).
- **Icons**: FontAwesome or similar CDN icon library.

### 2. Core Features & Logic (YouTube Data API v3)
YouTube API has quota limits, so calls must be efficient. The search logic follows these steps:

1.  **Keyword Search**: Use `search.list` to get a list of videos by keyword.
2.  **Get Statistics**: Use `videos.list` (statistics, snippet) with the searched video IDs to get 'views (viewCount)' and 'channel ID (channelId)'.
3.  **Get Subscribers**: Use `channels.list` (statistics) with the obtained channel IDs to get 'subscribers (subscriberCount)'.
4.  **Calculate Performance Ratio**:
    - Formula: `(Video Views / Channel Subscribers) * 100`
    - A higher ratio indicates a video that performed well relative to subscribers.
    - Sort and display the list in descending order of this 'Performance Ratio (%)'.

### 3. Core Features & Logic (Gemini API)
1.  When a user selects a specific video from the list, collect up to 50 top comments (by relevance) via `commentThreads.list`.
2.  **Call Gemini 2.5 Flash API** to request analysis.
    - **API Endpoint**: Use REST method (e.g., `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=YOUR_KEY`). *If version 2.5 is not yet on the official endpoint, fallback to `gemini-1.5-flash` but write code that is easy to modify.*
    - **Prompt Content**: Pass the video title, description, and collected comments to the AI. Construct a system prompt like "Analyze the comment reactions and content of this video, and suggest 3 new YouTube video topics and titles that people would find interesting".

### 4. UI/UX Requirements
- **API Key Input Modal**: Since it's a client-side file, save environment variables (`GEMINI_API_KEY`, `YOUTUBE_API_KEY`) in a separate file for security (do not include in git), and also create a settings button and modal window in the UI where the user can directly enter/edit them.
- **Main Layout**:
    - Top: Search bar, API settings button.
    - Left/Center: Search result list (card format). Each card should prominently display thumbnail, title, view count, subscriber count, and **Performance Ratio (%)**.
    - Right (or Modal): 'AI Analysis Result' panel. Display analysis results after a loading animation when a specific video is clicked.

### 5. Error Handling
- Handle channels with private subscriber counts (exception handling if 0 or null).
- Notify the user (Alert or Toast message) in case of API quota exceeded or key errors.

### 6. Coding Instructions
- The code must be runnable immediately by copying.
- Neatly organize business logic within script tags.
- Please add comments in English.

Based on the above requirements, please write the perfectly working HTML code.


Additional Requirements
I want to be able to search by distinguishing between short-form and long-form.

Allow me to select the viral ratio for searching as well.

Additionally, when comments are collected, analyze them immediately to show what reactions people had,

What keywords were frequently mentioned, and recommend a video topic based on that.

Recommend 5 keywords, and if I select 1 keyword from them,

Create a simple script outline for that keyword.
