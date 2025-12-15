# YouTube Idea Miner

**Inspired by: [YouTube Video Reference](https://www.youtube.com/watch?v=M5b0aV6EAvc)**

**YouTube Idea Miner** is a web application that leverages the YouTube Data API and Gemini API to uncover trending videos and hidden gems. It analyzes comments to generate fresh content ideas, helping creators find their next viral topic.

![YouTube Idea Miner Screen](https://placehold.co/600x400/1a1a1a/FFF?text=App+Screenshot)
*(Replace with actual screenshot)*

## ✨ Features

*   **🔍 Advanced Search & Filtering**: Search videos by keyword or explore trending content by time range (Today, This Week, This Month, etc.). Supports filtering by Short/Long form.
*   **📈 Performance Analysis**: Automatically calculates the "Performance Ratio" (Views vs. Subscribers) to highlight videos that are overperforming relative to their channel size.
*   **🤖 AI-Powered Insights**: Uses Google's **Gemini 2.5 Flash** to analyze top comments, summarize viewer reactions, and suggest 3 viral content ideas tailored to your channel.
*   **📝 Instant Script Outline**: Select a recommended keyword to instantly generate a video script outline (Intro, Body, Outro).
*   **🌍 Global Scale**: Designed for a global audience with English support and US region targeting.

## 🛠️ Tech Stack

This project is built with modern web technologies and runs directly in the browser without complex build steps.

*   **Framework**: [Vue.js 3](https://vuejs.org/) (CDN)
*   **Styling**: [Tailwind CSS](https://tailwindcss.com/) (CDN)
*   **HTTP Client**: Axios
*   **Icons**: FontAwesome
*   **AI Model**: Google Gemini 2.5 Flash / 2.0 Flash
*   **Data Source**: YouTube Data API v3

## 🧠 AI Models

This application is powered by Google's state-of-the-art **Gemini** models to provide deep insights and creative suggestions.

*   **Primary Model**: `gemini-2.5-flash` (or `gemini-2.0-flash-exp`)
    *   **Why**: Extremely fast inference speed and low latency are crucial for real-time interactive applications. It handles large context windows (video descriptions + hundreds of comments) efficiently.
*   **Fallback Strategy**:
    *   The app implements a robust fallback mechanism. If the primary model is unavailable or rate-limited, it automatically retries with `gemini-1.5-pro`, `gemini-1.5-flash`, and other accessible variants to ensure high availability.

> **⚠️ Quota Warning**: The Gemini API (especially the free tier) has daily and minute-based usage limits. If the quota for *all* configured models is exceeded, the AI analysis feature will temporarily stop working until the quota resets or a key with higher limits is provided.
>
> **📺 YouTube API Quota**: The YouTube Data API v3 has a daily quota (default 10,000 units). Search operations cost 100 units each. If search functionality stops working, you may have exceeded your daily limit.



## 🚀 Getting Started

### Prerequisites

*   A modern web browser (Chrome, Edge, Safari, Firefox).
*   **Google Cloud Project** with YouTube Data API v3 enabled.
*   **Google AI Studio** account for Gemini API key.

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/yourusername/youtube-idea-miner.git
    cd youtube-idea-miner
    ```

2.  **Configure API Keys**
    *   Rename `config_sample.js` to `config.js`.
    *   Open `config.js` and enter your API keys.

    ```javascript
    // config.js
    const CONFIG = {
        YOUTUBE_API_KEY: "YOUR_YOUTUBE_API_KEY_HERE",
        GEMINI_API_KEY: "YOUR_GEMINI_API_KEY_HERE"
    };
    ```

    > **⚠️ Security Note**: The `config.js` file is included in `.gitignore` to prevent your secret keys from being uploaded to GitHub. Never share your API keys publicly.

3.  **Run the App (Local Server Required)**
    *   **Note**: Because this app uses ES Modules (`import`/`export`), it **will not work** if you simply open `index.html` by double-clicking it. You must use a local web server.

    #### Option A: Using Python (Recommended)
    Mac/Linux usually has Python installed by default.
    1.  Open your terminal in the project folder.
    2.  Run the following command:
        ```bash
        python3 -m http.server 8000
        ```
    3.  Open your browser and go to: `http://localhost:8000`

    #### Option B: Using VS Code Live Server
    1.  Install the **Live Server** extension by Ritwick Dey in VS Code.
    2.  Right-click `index.html` and select **"Open with Live Server"**.

## 📖 Usage

1.  **Search**: Enter a topic (e.g., "AI", "Cooking") or leave it blank to see trending videos.
2.  **Filter**: Adjust the viral score, duration, and date filters to narrow down the best performing videos.
3.  **Analyze**: Click on any video card to open the analysis panel.
4.  **Generate**: Review the AI summary and click on keywords to generate a script outline.

## 🤝 Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the Branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

## 👤 Author

*   **Name**: [Your Name]
*   **Contact**: [Your Email or Profile]

---
*Powered by Google Gemini*
