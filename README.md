# 🎯 AI 퀴즈 프로그램

## 📸 화면 미리보기

| 홈 화면 | 관리자 로그인 |
|:-------:|:-----------:|
| ![홈 화면](docs/screenshot-home.png) | ![관리자 로그인](docs/screenshot-admin-login.png) |

| 퀴즈 생성 | 관리자 대시보드 |
|:--------:|:-------------:|
| ![퀴즈 생성](docs/screenshot-create.png) | ![관리자 대시보드](docs/screenshot-admin.png) |

| 퀴즈 목록 선택 |
|:-------------:|
| ![퀴즈 목록](docs/screenshot-quiz-list.png) |

---

> GPT-5.5 기반 자동 문제 생성 + Firebase 실시간 리더보드

사내 교육 및 온보딩 과정에서 임직원의 학습 효과를 높이기 위한 AI 기반 퀴즈 프로그램입니다.  
교육담당자가 주제·텍스트·PDF를 입력하면 AI가 자동으로 문제를 생성하고, 임직원은 타이머 기반 긴장감 있는 환경에서 퀴즈를 풀고 실시간 리더보드로 경쟁합니다.

---


## ✨ 주요 기능

| 기능 | 설명 |
|------|------|
| 🤖 AI 문제 자동 생성 | 주제·텍스트·PDF 입력 → GPT-5.5가 객관식/단답형 문제 자동 생성 |
| ⏱ 카운트다운 타이머 | 문제당 15/30/60/90초 설정, 잔여 시간에 따라 색상 변화 |
| 🏆 실시간 리더보드 | Firebase 기반 제출 즉시 순위 반영 |
| 📄 PDF 업로드 | PDF에서 텍스트 자동 추출 후 문제 생성 |
| 👤 간편 참여 | 코드 없이 이름·소속 입력만으로 참여 |
| 🔐 관리자 인증 | 비밀번호 기반 관리자 접근 제어 |

---

## 🛠 기술 스택

| 구분 | 기술 |
|------|------|
| 프론트엔드 | React 18 + TypeScript + Vite |
| 스타일링 | Tailwind CSS v4 |
| 상태관리 | Zustand |
| 라우팅 | React Router v6 |
| 데이터베이스 | Firebase Firestore (실시간) |
| AI | OpenAI GPT-5.5 |
| PDF 파싱 | PDF.js (pdfjs-dist v3) |

---

## 🚀 시작하기

### 1단계. 환경변수 설정

프로젝트 루트의 `.env` 파일을 확인하고 값을 채워주세요.

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_OPENAI_API_KEY=sk-...
VITE_ADMIN_PASSWORD=admin1234   # ← 반드시 변경하세요
```

### 2단계. Firebase Firestore 보안 규칙 설정

[Firebase 콘솔](https://console.firebase.google.com/) → 프로젝트 선택 → **Firestore Database** → **규칙** 탭에서 아래 내용으로 교체 후 **게시**를 클릭합니다.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

> ⚠️ MVP 전용 규칙입니다. 사내망(VPN) 환경에서만 운영하세요.

### 3단계. 의존성 설치 및 실행

```bash
npm install
npm run dev
```

브라우저에서 **http://localhost:5173** 접속

---

## 📖 사용 방법

### 교육담당자 (관리자)

```
/admin/login 접속
  └─► 비밀번호 입력 (기본값: admin1234)
        └─► 대시보드
              ├─► [퀴즈 생성] 클릭
              │     ├─ 제목 입력
              │     ├─ 입력 방식 선택: 주제 / 텍스트 / PDF 업로드
              │     ├─ 문제 수·난이도·유형·타이머·재도전 횟수 설정
              │     ├─ [AI 문제 생성하기] 클릭 → GPT-5.5 자동 생성
              │     ├─ 문제 검토·수정·삭제
              │     └─ [공개 저장] → 6자리 코드 발급
              └─► 대시보드에서 응시 현황 확인 · 공개/비공개 토글
```

### 임직원 (참여자)

```
홈 화면 (/)
  └─► 이름 + 소속 입력 (필수)
        └─► 퀴즈 목록에서 원하는 퀴즈 선택
              └─► 타이머와 함께 퀴즈 진행
                    └─► 결과 확인 + 리더보드 조회
```

---

## ⏱ 타이머 동작

| 잔여 시간 | 색상 | 효과 |
|----------|------|------|
| 50% 초과 | 🟢 초록 | 없음 |
| 10 ~ 50% | 🟡 노랑 | 없음 |
| 10% 미만 | 🔴 빨강 | 테두리 깜빡임 + 진동 |
| 0초 | 🔴 빨강 | "시간 초과!" 팝업 → 자동 오답 처리 |

---

## 📁 프로젝트 구조

```
ai-quiz/
├── public/
│   └── pdf.worker.min.js       # PDF.js 워커 (로컬 서빙)
├── src/
│   ├── lib/
│   │   ├── firebase.ts          # Firebase 초기화
│   │   ├── firestore.ts         # Firestore CRUD 함수
│   │   ├── openai.ts            # GPT-5.5 문제 생성
│   │   └── pdf.ts               # PDF 텍스트 추출
│   ├── pages/
│   │   ├── Home.tsx             # 이름·소속 입력 홈
│   │   ├── AdminLogin.tsx       # 관리자 로그인
│   │   ├── AdminDashboard.tsx   # 퀴즈 세트 관리
│   │   ├── CreateQuiz.tsx       # AI 퀴즈 생성
│   │   ├── QuizList.tsx         # 퀴즈 목록 선택
│   │   ├── QuizPlay.tsx         # 퀴즈 진행 (타이머)
│   │   ├── Results.tsx          # 결과·해설 화면
│   │   └── LeaderboardPage.tsx  # 실시간 리더보드
│   ├── components/
│   │   ├── Timer.tsx            # 원형 카운트다운 타이머
│   │   ├── AdminRoute.tsx       # 관리자 라우트 가드
│   │   └── FloatingHomeButton.tsx # 우측 하단 고정 홈 버튼
│   ├── store/
│   │   └── useStore.ts          # Zustand 전역 상태
│   └── types/
│       └── index.ts             # TypeScript 타입 정의
├── firestore.rules              # Firestore 보안 규칙
├── .env                         # 환경변수 (git 제외)
└── .gitignore
```

---

## ⚠️ 주의사항

- `.env` 파일은 절대 Git에 커밋하지 마세요 (`.gitignore`에 포함됨)
- `VITE_ADMIN_PASSWORD`는 클라이언트 번들에 포함되므로 **사내망(VPN) 전용 운영** 권장
- OpenAI API 비용이 발생합니다 (10문제 기준 GPT-5.5: 약 $0.05 ~ 0.15)
- PDF는 텍스트 기반 문서만 지원 (스캔 이미지 PDF 불가)
- Firebase Spark 무료 플랜 사용 (Cloud Functions 미사용)

---

## 🗺 향후 개발 계획 (Phase 2)

- [ ] Firebase Authentication 도입 (이메일/비밀번호 + 관리자 권한)
- [ ] PDF 드래그앤드롭 업로드
- [ ] 문제 순서 변경 (드래그앤드롭)
- [ ] 관리자 상세 대시보드 (문제별 오답률, CSV 내보내기)
- [ ] 부서별 리더보드 필터링
- [ ] QR 코드 공유 기능

---

*버전: 1.0.0 MVP | 최종 수정: 2026-06-24*
