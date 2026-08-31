# Zodiac Event MVP

현장 QR로 진입하는 별자리 소원 이벤트 MVP입니다. 방문자 결과 카드, 1회용 매장 쿠폰, 매장 사용 처리, 관리자 실시간 집계를 포함합니다.

## 실행 요건

- Node.js 22 이상
- PostgreSQL 16 이상
- S3 호환 스토리지(MinIO 또는 AWS S3)
- Playwright Chromium (`npx playwright install chromium`)

## 환경 설정

`.env.example`을 참고해 `.env`를 만듭니다. 주요 값은 다음과 같습니다.

- `DATABASE_URL`: PostgreSQL 연결 URL
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_FORCE_PATH_STYLE`
- `IDENTITY_HMAC_SECRET`, `SESSION_SECRET`: 서로 다른 32자 이상 비밀값
- `APP_ORIGIN`: 브라우저가 접속하는 정확한 공개 Origin
- `DEMO_STORE_PIN`, `DEMO_ADMIN_PASSWORD`: seed 계정 비밀번호
- `KAKAO_REST_API_KEY`, `KAKAO_CLIENT_SECRET`, `KAKAO_REDIRECT_URI`: 선택적 Kakao OAuth 설정

MinIO에서는 `S3_BUCKET` 버킷을 먼저 생성해야 합니다. 브라우저에 버킷을 공개할 필요는 없습니다.

## 로컬 실행

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

기본 데모 URL:

- 방문자: `http://localhost:3000/event?sign=aries&spot=tunnel-a`
- 매장: `http://localhost:3000/store/seoul-garden`
- 관리자: `http://localhost:3000/admin/login`
- 관리자 seed 이메일: `admin@zodiac-event.local`

PIN과 관리자 비밀번호는 문서에 고정하지 않고 각각 `DEMO_STORE_PIN`, `DEMO_ADMIN_PASSWORD` 값을 사용합니다.

## 검증

```bash
npm test
npm run test:e2e
bash tests/smoke.sh
```

시연 데이터를 초기 상태로 돌릴 때만 아래 명령을 사용합니다. production에서는 실행이 거부되며 `zodiac-starlight-2026` 이벤트의 참여·카드·쿠폰·사용 이력만 초기화합니다.

```bash
npm run demo:reset
```

E2E는 격리 포트 `3317`에서 개발 서버를 띄우며, production에서는 허용되지 않는 UUID 기반 테스트 identity를 사용합니다.

## 배포와 AWS 이관

현재 `compose.yaml`은 Traefik과 외부 PostgreSQL/MinIO Docker 네트워크를 사용합니다. AWS 이관 시 애플리케이션 코드는 유지하고 환경값만 다음처럼 교체합니다.

| 현재 | AWS |
|---|---|
| PostgreSQL 컨테이너 | Amazon RDS for PostgreSQL의 TLS 연결 URL |
| MinIO endpoint/bucket | Amazon S3 endpoint/bucket |
| `S3_FORCE_PATH_STYLE=true` | `false` |
| 단일 Docker 앱 | ECS/Fargate 또는 EC2 컨테이너 |

RDS 보안 그룹은 앱에서만 5432 접근을 허용하고, S3 권한은 해당 버킷 prefix로 제한합니다. 운영 전 Kakao callback URL과 `APP_ORIGIN`을 실제 HTTPS 도메인으로 고정합니다.

## 운영 주의

- 매장 PIN과 관리자 비밀번호는 직원별 공개 채널에 남기지 않습니다.
- 관리자 집계는 15초마다 갱신되며 숨김 탭에서는 중단됩니다.
- 다중 앱 인스턴스로 확장할 때 PIN 실패 limiter는 Redis 같은 공유 저장소로 옮겨야 합니다.
- 행사 종료 후 CSV 이관과 개인정보 파기는 본 구축 범위에서 별도 운영 절차로 확정합니다.
