// api.js

class YouTubeService {
    constructor() {
        this.baseUrl = 'https://www.googleapis.com/youtube/v3';
    }

    async search(query, publishedAfter, videoDuration, apiKey) {
        if (!apiKey) throw new Error('YouTube API Key is required.');

        const params = {
            key: apiKey,
            part: 'snippet',
            regionCode: 'US',
            maxResults: 15,
            type: 'video'
        };

        if (query) {
            params.q = query;
            params.order = 'viewCount';
        } else if (publishedAfter || videoDuration) {
            // "Search All" simulated by generic query if needed, or specific filters
            params.q = ' ';
            params.order = 'viewCount';
        } else {
            // Fallback to Most Popular if filters are empty
            return this.getMostPopular(apiKey);
        }

        if (publishedAfter && publishedAfter !== 'all') {
            params.publishedAfter = publishedAfter;
        }

        if (videoDuration) {
            params.videoDuration = videoDuration;
        }

        try {
            const res = await axios.get(`${this.baseUrl}/search`, { params });
            return res.data.items;
        } catch (error) {
            console.error('YouTube Search API Error:', error);
            throw error;
        }
    }

    async getMostPopular(apiKey) {
        try {
            const res = await axios.get(`${this.baseUrl}/videos`, {
                params: {
                    part: 'snippet,statistics',
                    chart: 'mostPopular',
                    regionCode: 'US',
                    maxResults: 15,
                    key: apiKey
                }
            });
            return res.data.items;
        } catch (error) {
            console.error('YouTube Popular API Error:', error);
            throw error;
        }
    }

    async getVideoDetails(videoIds, apiKey) {
        if (!videoIds || videoIds.length === 0) return [];
        try {
            const res = await axios.get(`${this.baseUrl}/videos`, {
                params: {
                    part: 'statistics,snippet,contentDetails',
                    id: videoIds.join(','),
                    key: apiKey
                }
            });
            return res.data.items;
        } catch (error) {
            console.error('YouTube Video Details API Error:', error);
            throw error;
        }
    }

    async getChannelDetails(channelIds, apiKey) {
        if (!channelIds || channelIds.length === 0) return [];
        try {
            const res = await axios.get(`${this.baseUrl}/channels`, {
                params: {
                    part: 'statistics',
                    id: channelIds.join(','),
                    key: apiKey
                }
            });
            return res.data.items;
        } catch (error) {
            console.error('YouTube Channel Details API Error:', error);
            throw error;
        }
    }

    async getComments(videoId, apiKey) {
        try {
            const res = await axios.get(`${this.baseUrl}/commentThreads`, {
                params: {
                    part: 'snippet',
                    videoId: videoId,
                    maxResults: 20,
                    order: 'relevance',
                    key: apiKey
                }
            });
            return res.data.items.map(item => item.snippet.topLevelComment.snippet.textDisplay);
        } catch (error) {
            console.warn('Comments disabled or error:', error);
            return [];
        }
    }
}

class GeminiService {
    constructor() {
        this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';
        this.primaryModel = 'gemini-2.0-flash-exp';
        this.fallbackModel = 'gemini-2.0-flash-lite-preview-02-05';
    }

    async generateContent(prompt, apiKey) {
        if (!apiKey) throw new Error('Gemini API Key is required.');

        // Prioritize Gemini 2.5 as requested
        const models = [
            'gemini-2.5-flash',     // Priority 1: Gemini 2.5 (User Preferred)
            'gemini-2.0-flash-exp', // Priority 2: Gemini 2.0 Flash Exp (Real 2.0)
            'gemini-1.5-pro',       // Priority 3: High Intelligence Fallback
            'gemini-1.5-flash',     // Priority 4: High Speed Fallback
            'gemini-1.5-flash-8b',  // Priority 5: Ultra Low Cost Fallback
            'gemini-1.0-pro'        // Priority 6: Legacy Fallback
        ];

        let errors = [];

        for (const model of models) {
            try {
                // Return success immediately
                return await this._callApi(model, prompt, apiKey);
            } catch (error) {
                const status = error.response ? error.response.status : (error.status || 'Unknown');
                console.warn(`Model ${model} failed (${status}):`, error.message);

                errors.push({ model, error, status });

                // Auth errors (403/401) affect all models, stop immediately
                if (status === 403 || status === 401) break;
            }
        }

        // All models failed. Error Priority:
        // 1. Auth (403/401) - Fix Key
        // 2. Quota (429) - Wait
        // 3. Fatal (404/400) - Config Error
        // 4. Primary - Generic

        const authError = errors.find(e => e.status === 403 || e.status === 401);
        const quotaError = errors.find(e => e.status === 429);
        const fatalError = errors.find(e => (e.status === 404 || e.status === 400));
        const primaryError = errors[0];

        let finalError = primaryError ? primaryError.error : new Error("Unknown Error");
        let userMsg = "AI model is not responding.";

        if (authError) {
            finalError = authError.error;
            userMsg = "API Key is invalid or expired.";
        } else if (quotaError) {
            finalError = quotaError.error;
            // Explicitly state which model hit quota if it was the primary one
            if (quotaError.model.includes('gemini-2.0') || quotaError.model.includes('gemini-2.5')) {
                userMsg = `Quota exceeded for Gemini 2.5/2.0 and backup models. (429)`;
            } else {
                userMsg = "Quota exceeded for all models including backups. (429)";
            }
        } else if (fatalError) {
            finalError = fatalError.error;
            userMsg = `Model configuration error (${fatalError.status}): ${fatalError.error.message}`;
        } else if (primaryError) {
            if (primaryError.status === 404) {
                userMsg = `Main model (${primaryError.model}) not found. (404)`;
            } else {
                userMsg = `Main model error: ${primaryError.error.message}`;
            }
        } else if (primaryError) {
            // If primary failed with specific error (e.g. 500), show that
            if (primaryError.status === 404) {
                userMsg = `Main model (${primaryError.model}) not found.`;
            } else {
                userMsg = `Main model error: ${primaryError.error.message}`;
            }
        }

        console.error("All AI models failed. Detailed errors:", errors);
        throw new Error(userMsg);
    }

    async _callApi(model, prompt, apiKey) {
        const url = `${this.baseUrl}/${model}:generateContent?key=${apiKey}`;
        const response = await axios.post(url, {
            contents: [{ parts: [{ text: prompt }] }]
        });

        const text = response.data.candidates[0].content.parts[0].text;
        return { text, usedModel: model };
    }
}

// Global Instances
window.youtubeService = new YouTubeService();
window.geminiService = new GeminiService();
