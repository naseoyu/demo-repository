# naseoyu_DEMO — AIDC 비용 예측 Agent

FE(React·TypeScript) 루트 + BE1/BE2(Python) backend 폴더. 원본 FE main 커밋 515218403f843a628a9841813a10d21352253b1a, BE feat/aidc-dashboard-038 커밋 5b7deb931cf7fa772de11d496d2bc6ff03cceb2a 기준.

## Render 무료 데모
1. Render 대시보드 New > Blueprint에서 이 저장소를 연결한다. render.yaml이 Docker 웹 서비스(Free)를 생성하도록 설정되어 있다.
2. DEMO_API_TOKEN에는 길이 24자 이상의 무작위 비밀값을 지정한다. 공개 코드에 넣지 않는다.
3. 배포가 끝나면 서비스 HTTPS URL의 /health를 확인한다.
4. Google AI Studio Build에서 이 저장소를 Import from GitHub한다.
5. AI Studio의 서버측 Secrets에 BE_API_BASE=Render HTTPS URL, DEMO_API_TOKEN=2번과 동일한 비밀값을 지정한다. VITE_UI_PREVIEW_MOCK=false(기본값).
6. FE는 Node 서버의 /v1 프록시를 통해 BE로 요청한다. 원본 FE와 BE의 비용 계산 및 업로드 로직은 변경하지 않았다.

LLM_MODE=auto: OpenAI 키·모델을 설정하면 실제 LLM을 쓰며, 미설정 시 계산·서류 추출·Agent 정형 리포트는 실제 처리하되 LLM 생성은 템플릿/Mock을 사용한다. Render 서버 설정에 OPENAI_API_KEY와 OPENAI_MODEL을 추가할 수 있다. 키는 코드에 커밋하지 않는다.

무료 인스턴스의 SQLite와 intake 세션은 재시작 시 사라질 수 있다. 민감한 실제 고객 문서를 올리기 전에 인증/접근 통제 및 데이터 보존 정책을 확인한다. Firebase 실회원 연동은 별도 서버 자격 증명 설정이 필요하므로 데모는 게스트로 진행한다. AI Studio 미리보기는 비공개로 유지한다.

## 로컬 실행
Python 3.11+와 Node.js 설치 후:
```bash
python -m venv .venv
# 가상환경 활성화 후
pip install ./backend/be1 ./backend/be2
python -m uvicorn demo_server:app --app-dir backend --port 8010
```
다른 터미널에서:
```bash
npm install
npm run dev
```
.env.example을 .env로 복사해 BE_API_BASE를 설정할 수 있다. 로컬 기본값은 http://127.0.0.1:8010.
