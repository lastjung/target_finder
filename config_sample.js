// config_sample.js
// 
// This is a sample configuration file.
// To use this:
// 1. Rename this file to 'config.js' (or duplicate it as 'config.js')
// 2. Enter your actual API keys inside the quotes.
// 3. 'config.js' is listed in .gitignore so your keys won't be pushed to public repositories.

const CONFIG = {
    // Google Cloud Console > YouTube Data API v3
    // Required for searching videos and fetching channel statistics.
    YOUTUBE_API_KEY: "YOUR_YOUTUBE_API_KEY_HERE",

    // Google AI Studio > Gemini API
    // Required for analyzing video comments and generating ideas.
    GEMINI_API_KEY: "YOUR_GEMINI_API_KEY_HERE"
};
