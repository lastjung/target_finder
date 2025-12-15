const { createApp, ref, reactive, computed, onMounted } = Vue;

createApp({
    setup() {
        try {
            // State
            const searchQuery = ref('');
            const selectedDateFilter = ref('week');
            const selectedDuration = ref(''); // '' (any), 'short', 'long'
            const selectedViralFilter = ref('0'); // 0, 100, 300, 500, 1000
            const videos = ref([]);
            const isLoading = ref(false);
            const loadingMessage = ref('');
            const hasSearched = ref(false);
            const showSettings = ref(false);
            const showAnalysis = ref(false);
            const isAnalyzing = ref(false);
            const selectedVideo = ref(null);
            const analysisResult = ref(null);
            const usedModel = ref('');
            const scriptOutline = ref('');
            const selectedKeyword = ref('');
            const analysisError = ref(null);
            const retryCountdown = ref(0);
            const searchError = ref(null);

            // Safe config access
            const safeConfig = (typeof CONFIG !== 'undefined') ? CONFIG : {};

            const apiKeys = reactive({
                youtube: safeConfig.YOUTUBE_API_KEY || '',
                gemini: safeConfig.GEMINI_API_KEY || ''
            });

            // Lifecycle
            onMounted(() => {
                const storedYoutube = localStorage.getItem('YOUTUBE_API_KEY');
                const storedGemini = localStorage.getItem('GEMINI_API_KEY');

                if (storedYoutube) apiKeys.youtube = storedYoutube;
                else if (safeConfig.YOUTUBE_API_KEY) apiKeys.youtube = safeConfig.YOUTUBE_API_KEY;

                if (storedGemini) apiKeys.gemini = storedGemini;
                else if (safeConfig.GEMINI_API_KEY) apiKeys.gemini = safeConfig.GEMINI_API_KEY;

                // Check for services
                if (!window.youtubeService || !window.geminiService) {
                    console.error("Services not loaded");
                    searchError.value = "System Error: Essential modules (api.js) not loaded.\nPlease try refreshing the page.";
                }
            });

            // Methods
            const closeSettings = () => {
                showSettings.value = false;
            };

            const saveSettings = () => {
                if (apiKeys.youtube) localStorage.setItem('YOUTUBE_API_KEY', apiKeys.youtube);
                if (apiKeys.gemini) localStorage.setItem('GEMINI_API_KEY', apiKeys.gemini);
                showSettings.value = false;
            };

            const formatNumber = (num) => {
                if (!num) return '0';
                return new Intl.NumberFormat('en-US', { notation: "compact", maximumFractionDigits: 1 }).format(num);
            };

            const formatDate = (dateString) => {
                const date = new Date(dateString);
                const now = new Date();
                const diff = (now - date) / 1000; // seconds

                if (diff < 60) return 'Just now';
                if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
                if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
                if (diff < 604800) return `${Math.floor(diff / 86400)} days ago`;
                if (diff < 2592000) return `${Math.floor(diff / 604800)} weeks ago`;
                if (diff < 31536000) return `${Math.floor(diff / 2592000)} months ago`;
                return `${Math.floor(diff / 31536000)} years ago`;
            };

            const getPerformanceColor = (ratio) => {
                if (ratio >= 50) return 'text-red-500';
                if (ratio >= 20) return 'text-orange-400';
                return 'text-green-400';
            };

            const getPerformanceColorClass = (ratio) => {
                if (ratio >= 50) return 'bg-red-500';
                if (ratio >= 20) return 'bg-orange-400';
                return 'bg-green-400';
            };

            const getPublishedAfter = (filter) => {
                const now = new Date();
                let date = new Date();

                switch (filter) {
                    case 'today': date.setDate(now.getDate() - 1); break;
                    case 'week': date.setDate(now.getDate() - 7); break;
                    case 'month': date.setMonth(now.getMonth() - 1); break;
                    case 'year': date.setFullYear(now.getFullYear() - 1); break;
                    default: return null;
                }
                return date.toISOString();
            };

            // Main Logic: Search
            const searchVideos = async () => {
                if (!apiKeys.youtube) {
                    searchError.value = 'YouTube API Key is required. Please enter it in the settings menu.';
                    // showSettings.value = true; // Let user click the button in error UI
                    return;
                }

                isLoading.value = true;
                loadingMessage.value = 'Searching for videos on YouTube...';
                hasSearched.value = true;
                videos.value = [];

                try {
                    searchError.value = null; // Reset error
                    // 1. Search (Delegated to api.js)
                    const publishedAfter = getPublishedAfter(selectedDateFilter.value);
                    const searchItems = await window.youtubeService.search(
                        searchQuery.value,
                        publishedAfter,
                        selectedDuration.value,
                        apiKeys.youtube
                    );

                    if (!searchItems.length) throw new Error('No search results found.');

                    const videoIds = searchItems.map(item => {
                        if (typeof item.id === 'string') return item.id;
                        return item.id.videoId;
                    });

                    // 2. Get Video Stats
                    loadingMessage.value = 'Calculating performance metrics...';
                    const videoDetails = await window.youtubeService.getVideoDetails(videoIds, apiKeys.youtube);

                    // 3. Get Channel Stats
                    const channelIds = videoDetails.map(v => v.snippet.channelId);
                    const channels = await window.youtubeService.getChannelDetails(channelIds, apiKeys.youtube);

                    const channelMap = {};
                    channels.forEach(ch => {
                        const subs = ch.statistics.subscriberCount;
                        channelMap[ch.id] = subs ? parseInt(subs) : 0;
                    });

                    // 4. Calculate Ratios
                    const processedVideos = videoDetails.map(v => {
                        const viewCount = parseInt(v.statistics.viewCount || 0);
                        const channelId = v.snippet.channelId;
                        const subscriberCount = channelMap[channelId] || 1;

                        let ratio = 0;
                        if (subscriberCount > 0) {
                            ratio = (viewCount / subscriberCount) * 100;
                        }

                        return {
                            id: v.id,
                            title: v.snippet.title,
                            thumbnail: v.snippet.thumbnails.medium.url,
                            channelTitle: v.snippet.channelTitle,
                            channelId: channelId,
                            subscriberCount: subscriberCount,
                            description: v.snippet.description,
                            performanceRatio: ratio,
                            viewCount: viewCount,
                            publishedAt: v.snippet.publishedAt
                        };
                    });

                    // 5. Filter & Sort
                    processedVideos.sort((a, b) => b.performanceRatio - a.performanceRatio);

                    const minRatio = parseFloat(selectedViralFilter.value) || 0;
                    const filteredVideos = processedVideos.filter(v => v.performanceRatio >= minRatio);

                    if (filteredVideos.length === 0 && processedVideos.length > 0) {
                        throw new Error(`No videos found matching the criteria. (Viral Score >= ${minRatio}%)`);
                    }

                    videos.value = filteredVideos;

                } catch (err) {
                    console.error("Search Error:", err);

                    let errorMsg = "An unknown error occurred.";

                    if (err.response) {
                        if (err.response.status === 403) {
                            errorMsg = "YouTube API daily quota exceeded.\n(Or it could be an API Key permission issue.)\n\nPlease try again tomorrow or check your API Key.";
                        } else if (err.response.status === 400) {
                            errorMsg = "Invalid YouTube API Key format.\nPlease check your key in the settings menu.";
                        } else if (err.response.data && err.response.data.error) {
                            errorMsg = `YouTube API Error: ${err.response.data.error.message}`;
                        }
                    } else if (err.message) {
                        errorMsg = err.message;
                    }

                    searchError.value = errorMsg;
                } finally {
                    isLoading.value = false;
                }
            };

            // Main Logic: Analyze
            const analyzeVideo = async (video) => {
                if (!apiKeys.gemini) {
                    analysisError.value = 'Gemini API Key is required. Please enter it in the settings menu.';
                    showAnalysis.value = true;
                    // showSettings.value = true; // Let user decide to open settings from error UI
                    return;
                }

                selectedVideo.value = video;
                showAnalysis.value = true;
                isAnalyzing.value = true;
                analysisResult.value = null;
                analysisError.value = null;
                // Temporarily set to primary model so user sees what we ARE trying to use
                usedModel.value = 'gemini-2.5-flash';

                try {
                    // 1. Get Comments
                    const comments = await window.youtubeService.getComments(video.id, apiKeys.youtube);
                    const commentsText = comments.slice(0, 30).join('\n- ');

                    let aiResult = null;

                    // Critical Section
                    try {
                        if (!video) throw new Error("Video is null");
                        const description = (video.description || '').slice(0, 300);

                        const prompt = `
                        Analyze the following YouTube video information.
                        
                        [Video Info]
                        Title: ${video.title}
                        Description: ${description}...
                        Top Comments:
                        - ${commentsText}
                        
                        [Request]
                        1. Summarize the viewer reactions based on the comments (what they like/dislike).
                        2. Suggest 3 viral content ideas I can make based on this.
                        3. Recommend 5 core keywords for video creation.
                        
                        [Response Format - JSON]
                        You must respond in the following JSON format ONLY. Do not use Markdown or code blocks.
                        {
                            "summary": "Summary of viewer reactions...",
                            "ideas": [
                                { "title": "Idea Title 1", "description": "Idea Description 1" },
                                { "title": "Idea Title 2", "description": "Idea Description 2" },
                                { "title": "Idea Title 3", "description": "Idea Description 3" }
                            ],
                            "keywords": ["Keyword1", "Keyword2", "Keyword3", "Keyword4", "Keyword5"]
                        }
                        `;

                        aiResult = await window.geminiService.generateContent(prompt, apiKeys.gemini);
                        usedModel.value = aiResult.usedModel;

                        // JSON Parsing
                        let jsonString = aiResult.text;
                        const startIndex = jsonString.indexOf('{');
                        const endIndex = jsonString.lastIndexOf('}');

                        if (startIndex !== -1 && endIndex !== -1) {
                            jsonString = jsonString.substring(startIndex, endIndex + 1);
                        } else {
                            throw new Error("Could not find JSON format.");
                        }

                        analysisResult.value = JSON.parse(jsonString);

                        if (!analysisResult.value) {
                            throw new Error("AI response is empty.");
                        }

                    } catch (innerErr) {
                        console.error("Inner Analysis Error", innerErr);
                        throw innerErr;
                    }

                } catch (err) {
                    console.error("Analysis Error Details:", err);
                    let errMsg = err.message || "Unknown error";
                    let isQuotaError = false;

                    if (err.response && err.response.data && err.response.data.error) {
                        errMsg = `API Error: ${err.response.data.error.message}`;
                        if (err.response.status === 429) isQuotaError = true;
                    } else if (errMsg.includes('429') || errMsg.includes('Quota')) {
                        isQuotaError = true;
                    }

                    if (isQuotaError) {
                        errMsg = "API quota exceeded.";
                        retryCountdown.value = 60; // 60 seconds cooldown

                        const timer = setInterval(() => {
                            retryCountdown.value--;
                            if (retryCountdown.value <= 0) {
                                clearInterval(timer);
                            }
                        }, 1000);
                    }

                    analysisError.value = errMsg;
                    showAnalysis.value = true;
                } finally {
                    isAnalyzing.value = false;
                }
            };

            const generateScript = async (keyword) => {
                if (!apiKeys.gemini) {
                    analysisError.value = "Gemini API Key is required.";
                    return;
                }
                selectedKeyword.value = keyword;
                scriptOutline.value = 'Generating script...';

                const video = selectedVideo.value;
                const prompt = `
                    Create a simple YouTube video script outline based on the following video topic and keyword.

                    [Video Info]
                    Title: ${video.title}
                    Description: ${video.description.slice(0, 300)}...
                    
                    [Selected Keyword]
                    ${keyword}

                    [Request]
                    - Structure: Intro, Body (3 points), Outro.
                    - Summarize key points for each section in 1-2 sentences.
                    - Use a natural, conversational tone in English.
                `;

                try {
                    const result = await window.geminiService.generateContent(prompt, apiKeys.gemini);
                    usedModel.value = result.usedModel;
                    scriptOutline.value = result.text;
                } catch (err) {
                    scriptOutline.value = `Error occurred: ${err.message}`;
                }
            };

            return {
                searchQuery,
                selectedDateFilter,
                selectedDuration,
                selectedViralFilter,
                videos,
                isLoading,
                loadingMessage,
                hasSearched,
                showSettings,
                apiKeys,
                saveSettings,
                formatNumber,
                getPerformanceColor,
                getPerformanceColorClass,
                searchVideos,
                analyzeVideo,
                showAnalysis,
                selectedVideo,
                isAnalyzing,
                analysisResult,
                usedModel,
                scriptOutline,
                selectedKeyword,
                analysisError,
                retryCountdown,
                searchError,
                generateScript,
                closeSettings,
                formatDate,
                formattedUsedModel: computed(() => {
                    const m = usedModel.value || '';
                    if (m === '') return 'Gemini Powered';
                    // User requested exact model name display without aliasing
                    return m.replace(/^models\//, '');
                })
            };
        } catch (e) {
            console.error(e);
            document.body.innerHTML = `<div style="color:red; padding:20px; text-align:center;">
                <h1>App Execution Error</h1>
                <p>${e.message}</p>
                <p>Please refresh the page.</p>
            </div>`;
            return {};
        }
    }
}).mount('#app');
