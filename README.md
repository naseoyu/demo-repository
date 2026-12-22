# naseoyu_DEMO — AIDC 비용 예측 Agent

FE(React·TypeScript) 루트 + BE1/BE2(Python) backend 폴더. 최신 FE main 커밋 e53f99113f9b58e5b6cf13176599960d066d8d95, BE feat/aidc-dashboard-038 커밋 cf01a53be2af3617dfed9602ab417ee8d168e035를 통합했다. 이후 개발은 이 저장소의 main을 기준으로 한다.

## Render 무료 데모 (통합 웹 서비스)

기존 무료 Docker 서비스에서 Node 프런트엔드와 Python API를 함께 실행합니다. Render의 HTTPS 기본 URL(`/`)이 공개 데모 화면이고 `/health`는 실제 백엔드 상태를 반환합니다. 별도 Cloud Run 결제 계정이 필요하지 않습니다. 기존 `DEMO_API_TOKEN`은 서버측에서만 사용하며 Python API는 컨테이너의 loopback 포트에 바인딩합니다. 공개 게스트 데모에는 실제 기업 기밀 데이터를 올리지 마세요. 무료 인스턴스는 유휴 상태에서 중지되며 첫 요청이 늦어질 수 있습니다.

### 별도 AI Studio 미리보기 연동
1. Render 대시보드 New > Blueprint에서 이 저장소를 연결한다. render.yaml이 Docker 웹 서비스(Free)를 생성하도록 설정되어 있다.
2. DEMO_API_TOKEN에는 길이 24자 이상의 무작위 비밀값을 지정한다. 공개 코드에 넣지 않는다.
3. 배포가 끝나면 서비스 HTTPS URL의 /health를 확인한다.
4. Google AI Studio Build에서 이 저장소를 Import from GitHub한다.
5. AI Studio의 서버측 Secrets에 BE_API_BASE=Render HTTPS URL, DEMO_API_TOKEN=2번과 동일한 비밀값을 지정한다. VITE_UI_PREVIEW_MOCK=false(기본값).
6. FE는 Node 서버의 /v1 프록시를 통해 BE로 요청한다. DEMO_API_TOKEN과 BE_API_BASE는 서버측 Secrets에만 설정한다. 브라우저 코드·VITE_*·공개 GitHub 파일에는 토큰을 추가하지 않는다.
7. AI Studio 미리보기에서 게스트로 A/B센터 조회 및 비용 분석을 확인한다. Cloud Run 공개 배포는 별도 결제 계정 및 사용량 요금이 발생할 수 있으므로 무료 테스트와 구분한다.

진단: Render의 /health(토큰 불필요), FE의 /api/health, FE의 /v1/usage/centers(서버 프록시를 통한 토큰 검증)를 확인한다. Render의 /v1/usage/centers에 토큰 없이 접근하면 403이 정상이다.

LLM_MODE=auto: OpenAI 키·모델을 설정하면 실제 LLM을 쓰며, 미설정 시 계산·서류 추출·Agent 정형 리포트는 실제 처리하되 LLM 생성은 템플릿/Mock을 사용한다. Render 서버 설정에 OPENAI_API_KEY와 OPENAI_MODEL을 추가할 수 있다. 키는 코드에 커밋하지 않는다.

무료 인스턴스의 SQLite와 intake 세션은 재시작 시 사라질 수 있다. 민감한 실제 고객 문서를 올리기 전에 인증/접근 통제 및 데이터 보존 정책을 확인한다. Firebase 실회원 연동은 별도 서버 자격 증명 설정이 필요하므로 데모는 게스트로 진행한다. AI Studio 미리보기는 비공개로 유지한다.

## 로컬 실행
Python 3.11+와 Node.js 22+가 필요합니다. 터미널 두 개를 저장소 루트에서 열고 BE를 먼저 켭니다.

### 1) BE (터미널 1)
Windows PowerShell:
```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install ./backend/be1 ./backend/be2
.\.venv\Scripts\python.exe -m uvicorn demo_server:app --app-dir backend --port 8010
```
macOS / Linux:
```bash
python3 -m venv .venv
.venv/bin/python -m pip install ./backend/be1 ./backend/be2
.venv/bin/python -m uvicorn demo_server:app --app-dir backend --port 8010
```
http://127.0.0.1:8010/health 에서 `"status":"ok"`가 보이면 정상입니다. DB는 자동으로 만들어집니다.

### 2) FE (터미널 2)
```bash
npm install --legacy-peer-deps
npm run dev
```
`--legacy-peer-deps`가 없으면 esbuild와 vite 버전 충돌(ERESOLVE)로 설치가 멈춥니다.

브라우저에서 http://localhost:3000 을 엽니다. 종료는 각 터미널에서 Ctrl+C입니다. 두 번째 실행부터는 설치 명령을 건너뜁니다.

BE 주소가 다르면 .env.example을 .env로 복사해 BE_API_BASE를 바꿉니다. 로컬 기본값은 http://127.0.0.1:8010 입니다. 로컬에서는 DEMO_API_TOKEN을 비워 둡니다. 지정하려면 BE와 FE 양쪽에 같은 값을 넣어야 합니다.

## 데모 따라하기
로그인과 OpenAI 키 없이 게스트로 진행합니다. 금액은 모두 기준 모델의 추정값이며 실제 결산 금액이 아닙니다.

### 데모 A: 이용자 요금 견적
1. 첫 화면에서 **분석 시작하기**를 누릅니다.
2. **GPU·센터 이용자** 카드를 고르고 **이용 요금 견적으로 이동**을 누릅니다.
3. **A센터 (공기냉각)** 을 고르고 아래 값을 입력합니다.

| 항목 | 값 |
|---|---|
| AIDC 사용 시점 | 2026-10-01 |
| 사용 기간 | 12개월 |
| GPU System | 1_NVIDIA DGX H100 |
| GPU System 개수 | 12 |
| Storage 구축 용량 | 표준형 권장 스토리지 필요량 |
| 인터넷전용회선(DIA) | 10 Gbps |

4. **이용 요금 계산**을 누릅니다.

정상 결과: 총 이용요금과 월평균 이용요금이 표시된다. 공급자 가산율은 내부 10%로 적용하며 이용자에게 원가·마진 상세는 표시하지 않는다.

### 데모 B: 구축·운영자 비용 분석
서류 없이 가상 센터로 진행합니다. 데모 A에 이어서 할 때는 페이지를 새로고침합니다.

1. **분석 시작하기**를 누르고 **구축·운영자** 카드를 고른 뒤 **서류 업로드로 이동**을 누릅니다.
2. **A센터 (공기냉각)** 을 고릅니다. 나머지 조건은 자동으로 채워집니다.
3. GPU System 개수는 **12**, 분석 기간은 **48개월**로 설정하고 **가상 센터 비용 분석 시작**을 누릅니다.
4. 25개 항목의 추정값을 확인합니다. **추정 근거 보기**에서 계산 근거를 볼 수 있습니다.
5. 맨 아래 **선택 내용을 확인했습니다**를 체크하고 **분석 진행**을 누릅니다. 체크해야 버튼이 켜집니다.
6. 리포트가 나오면 **대시보드로 이동**을 누릅니다.

정상 결과: 가동 전(Y-1, 해당 시)과 가동 후 Y~Y+3년의 비용 전망, 25개/12개 항목별 연차 비용표·누적 막대그래프, GPU 감가상각비 원형 및 월별 전력료 추이를 표시한다. 실측값이 아니라 기준 모델에서 계산하고 승인한 추정 금액이다. 실제 서류 분석은 구축자용 표준 XLSX(센터 전용 기본설정 A12:F16, 25개 비용행 A5:H29)를 지원한다. 기존 10행 양식도 호환되며, 가동 시점·분석 기간·GPU 사양·감가상각·냉각 방식·회선 대역폭은 웹 입력만 적용한다. GPU 감가상각비(6번)는 웹 입력값을 바탕으로 추정하므로 G10은 비워 둔다. 공랭 예시의 금액은 데모용 가상 수치이며 실측 금액이 아니다.

### 문제가 생기면
| 증상 | 확인할 것 |
|---|---|
| 센터 목록이 안 나오거나 분석 서버에 연결할 수 없다고 나옴 | BE가 8010 포트에서 켜져 있는지, BE_API_BASE가 맞는지 |
| "Demo API authentication required" | BE와 FE의 DEMO_API_TOKEN이 같은지 |
| 채팅에서 OpenAI API 키 안내가 나옴 | 키가 없을 때의 정상 동작. 쓰려면 BE를 켜기 전에 OPENAI_API_KEY와 OPENAI_MODEL 환경 변수를 지정 |
