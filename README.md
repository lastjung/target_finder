# YouTube Idea Miner

**"https://www.youtube.com/watch?v=M5b0aV6EAvc 참조로 만들었다"**

YouTube Idea Miner는 YouTube Data API와 Gemini API를 활용하여 트렌딩 영상과 숨겨진 보석 같은 콘텐츠를 발굴하고, 댓글 분석을 통해 새로운 콘텐츠 아이디어를 생성해주는 웹 애플리케이션입니다.

![YouTube Idea Miner Logo](logo.png)

## 주요 기능 (Features)

*   **키워드 검색 및 필터링**: 특정 키워드로 영상을 검색하거나, 전체 기간, 오늘, 이번 주, 이번 달, 올해 등 기간별로 인기 영상을 검색할 수 있습니다.
*   **성과 지표 분석**: 조회수 대비 구독자 비율을 계산하여 채널 규모 대비 성과가 좋은 영상을 시각적으로 강조합니다 (Performance Ratio).
*   **AI 댓글 분석**: Google Gemini API를 사용하여 영상의 댓글을 분석하고, 시청자 반응을 요약하며 3가지 바이럴 콘텐츠 아이디어를 제안합니다.
*   **실시간 모델 정보**: 분석에 사용된 Gemini 모델의 이름(예: Gemini 2.0 Flash Lite)을 확인할 수 있습니다.

## 개발 환경 (Development Environment)

이 프로젝트는 별도의 번들링 과정 없이 브라우저에서 바로 실행할 수 있는 모던 웹 기술을 사용했습니다.

*   **Frontend Reference**: [Vue.js 3 (CDN)](https://vuejs.org/)
*   **Styling**: [Tailwind CSS (CDN)](https://tailwindcss.com/)
*   **Icons**: FontAwesome
*   **HTTP Client**: Axios
*   **APIs**:
    *   YouTube Data API v3
    *   Google Gemini API (Generative AI)

## 설치 및 설정 (Setup & Configuration)

1.  이 저장소를 클론하거나 다운로드합니다.
2.  프로젝트 루트 디렉토리에 `config.js` 파일을 생성합니다. (보안을 위해 `.gitignore`에 포함되어 있습니다.)
3.  `config.js` 파일에 아래와 같이 API 키를 입력합니다.

```javascript
// config.js
const apiKeys = {
    youtube: 'YOUR_YOUTUBE_DATA_API_KEY', // Google Cloud Console에서 발급
    gemini: 'YOUR_GEMINI_API_KEY'         // Google AI Studio에서 발급
};
```

> **주의**: `config.js` 파일은 API 키를 포함하고 있으므로 절대 GitHub 등 공개 저장소에 커밋하지 마세요.

## 사용 방법 (How to Use)

1.  `index.html` 파일을 크롬, 사파리 등 최신 웹 브라우저로 엽니다. (Live Server 확장 기능을 사용하면 더 좋습니다.)
2.  **검색**:
    *   상단 검색창에 키워드를 입력하여 관련 영상을 찾습니다.
    *   또는 키워드 없이 "검색" 버튼만 눌러 현재 인기 있는 영상을 탐색할 수 있습니다.
3.  **기간 설정**: 검색창 옆의 기간 필터(전체 기간, 오늘, 이번 주 등)를 사용하여 검색 범위를 조정한 후 "검색"을 누릅니다.
4.  **분석**: 검색 결과 리스트에서 관심 있는 영상을 클릭하면 우측(또는 하단) 패널에 상세 정보와 AI 분석 결과가 표시됩니다.

## 라이선스 (License)

This project is for educational purposes.
