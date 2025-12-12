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
                    searchError.value = "시스템 오류: 필수 모듈(api.js)이 로드되지 않았습니다.\n새로고침을 시도해주세요.";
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
                return new Intl.NumberFormat('ko-KR', { notation: "compact", maximumFractionDigits: 1 }).format(num);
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
                    searchError.value = 'YouTube API Key가 필요합니다. 설정 메뉴에서 입력해주세요.';
                    // showSettings.value = true; // Let user click the button in error UI
                    return;
                }

                isLoading.value = true;
                loadingMessage.value = 'YouTube에서 영상을 검색하고 있습니다...';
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

                    if (!searchItems.length) throw new Error('검색 결과가 없습니다.');

                    const videoIds = searchItems.map(item => {
                        if (typeof item.id === 'string') return item.id;
                        return item.id.videoId;
                    });

                    // 2. Get Video Stats
                    loadingMessage.value = '성과 지표를 계산하고 있습니다...';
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
                            viewCount: viewCount
                        };
                    });

                    // 5. Filter & Sort
                    processedVideos.sort((a, b) => b.performanceRatio - a.performanceRatio);

                    const minRatio = parseFloat(selectedViralFilter.value) || 0;
                    const filteredVideos = processedVideos.filter(v => v.performanceRatio >= minRatio);

                    if (filteredVideos.length === 0 && processedVideos.length > 0) {
                        throw new Error(`조건에 맞는 영상이 없습니다. (바이럴 성과 ${minRatio}% 이상)`);
                    }

                    videos.value = filteredVideos;

                } catch (err) {
                    console.error("Search Error:", err);

                    let errorMsg = "알 수 없는 오류가 발생했습니다.";

                    if (err.response) {
                        if (err.response.status === 403) {
                            errorMsg = "YouTube API 하루 할당량이 초과되었습니다.\n(또는 API Key 권한 문제일 수 있습니다.)\n\n내일 다시 시도하거나, 새로운 API Key를 설정해주세요.";
                        } else if (err.response.status === 400) {
                            errorMsg = "YouTube API Key 형식이 올바르지 않습니다.\n설정 메뉴에서 키를 다시 확인해주세요.";
                        } else if (err.response.data && err.response.data.error) {
                            errorMsg = `YouTube API 오류: ${err.response.data.error.message}`;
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
                    analysisError.value = 'Gemini API Key가 필요합니다. 설정 메뉴에서 입력해주세요.';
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
                        다음 YouTube 영상의 정보를 바탕으로 분석을 수행해줘.
                        
                        [영상 정보]
                        제목: ${video.title}
                        설명: ${description}...
                        댓글 반응 (상위):
                        - ${commentsText}
                        
                        [요청 사항]
                        1. 이 영상의 댓글 반응을 요약해줘 (사람들이 무엇을 좋아하는지, 아쉬워하는지).
                        2. 이를 바탕으로 내가 만들 수 있는 '떡상(Viral) 가능한' 새로운 콘텐츠 아이디어 3가지를 제안해줘.
                        3. 영상을 제작하기 위한 '핵심 키워드' 5개를 추천해줘.
                        
                        [응답 형식 - JSON]
                        응답은 반드시 아래 JSON 형식으로만 해줘. 마크다운이나 코드블록 없이 순수 JSON 텍스트만 줘.
                        {
                            "summary": "댓글 반응 요약...",
                            "ideas": [
                                { "title": "제안 제목 1", "description": "제안 설명 1" },
                                { "title": "제안 제목 2", "description": "제안 설명 2" },
                                { "title": "제안 제목 3", "description": "제안 설명 3" }
                            ],
                            "keywords": ["키워드1", "키워드2", "키워드3", "키워드4", "키워드5"]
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
                            throw new Error("JSON 형식을 찾을 수 없습니다.");
                        }

                        analysisResult.value = JSON.parse(jsonString);

                        if (!analysisResult.value) {
                            throw new Error("AI 응답이 비어있습니다.");
                        }

                    } catch (innerErr) {
                        console.error("Inner Analysis Error", innerErr);
                        throw innerErr;
                    }

                } catch (err) {
                    console.error("Analysis Error Details:", err);
                    let errMsg = err.message || "알 수 없는 오류";
                    let isQuotaError = false;

                    if (err.response && err.response.data && err.response.data.error) {
                        errMsg = `API Error: ${err.response.data.error.message}`;
                        if (err.response.status === 429) isQuotaError = true;
                    } else if (errMsg.includes('429') || errMsg.includes('Quota')) {
                        isQuotaError = true;
                    }

                    if (isQuotaError) {
                        errMsg = "API 사용량이 초과되었습니다.";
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
                    analysisError.value = "Gemini API 키가 필요합니다.";
                    return;
                }
                selectedKeyword.value = keyword;
                scriptOutline.value = '대본을 생성하고 있습니다...';

                const video = selectedVideo.value;
                const prompt = `
                    다음 영상 주제와 키워드를 바탕으로 유튜브 영상 대본 목차(Outline)를 간단히 작성해줘.

                    [영상 정보]
                    제목: ${video.title}
                    설명: ${video.description.slice(0, 300)}...
                    
                    [선택한 키워드]
                    ${keyword}

                    [요청 사항]
                    - 서론 (Intro), 본론 (Body - 3포인트), 결론 (Outro) 구조로 작성해줘.
                    - 각 섹션 당 핵심 내용을 1-2문장으로 요약해줘.
                    - 말투는 자연스러운 구어체로 제안해줘.
                `;

                try {
                    const result = await window.geminiService.generateContent(prompt, apiKeys.gemini);
                    usedModel.value = result.usedModel;
                    scriptOutline.value = result.text;
                } catch (err) {
                    scriptOutline.value = `오류 발생: ${err.message}`;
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
                <h1>앱 실행 오류</h1>
                <p>${e.message}</p>
                <p>새로고침을 해주세요.</p>
            </div>`;
            return {};
        }
    }
}).mount('#app');
