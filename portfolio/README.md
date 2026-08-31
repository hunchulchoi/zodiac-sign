# 별자리 현장 참여형 이벤트 MVP — 위시켓 제안 포트폴리오

## 바로 보기

- [제안 포트폴리오 PowerPoint](./zodiac-event-wishket-portfolio.pptx)
- [12장 전체 미리보기](./contact-sheet.png)
- [슬라이드 HTML 원본](./slides.html)
- [개별 화면 캡처](./captures/)
- [개별 슬라이드 PNG](./rendered/)

본 자료는 프로젝트 이해를 돕기 위한 **구성 가능한 제안용 데모**입니다. 화면, 문구, 디자인, 기능 범위와 운영 방식은 실제 구축 시 발주사의 확정 요구사항에 따라 모두 변경할 수 있습니다.

## 화면 흐름과 테스트 방법

### 방문객

1. [방문객 데모](https://zodiac.devfor.link/)에서 별자리 현장 QR 12종 중 하나를 스캔하거나 별자리를 선택합니다.
2. 소원을 입력하고 필수 개인정보 동의 후 이벤트에 응모합니다.
3. 별자리·소원·날짜·시간이 합성된 결과 카드를 확인하고 저장합니다.
4. 발급된 고유 쿠폰 코드와 QR을 확인합니다.
5. 매장에서 사용 완료된 쿠폰은 `현장 쿠폰 사용 완료` 상태와 흐리게 처리된 쿠폰으로 구분됩니다.

방문객 화면은 앱 설치와 회원가입 없이 현장 QR에서 시작해 쿠폰 발급까지 혼자 완주하는 흐름을 중심으로 구성했습니다.

### 매장 직원

- 주소: [서울가든 매장 데모](https://zodiac.devfor.link/store/seoul-garden)
- 공개 데모 PIN: `261112`

PIN 인증 후 `STAR-XXXX-XXXX` 형식의 쿠폰 번호를 입력해 상태를 확인하고 사용 처리할 수 있습니다. 이미 사용된 쿠폰은 서버와 DB에서 중복 사용을 차단하며, 최근 처리 내역도 화면에서 확인할 수 있습니다.

### 관리자

- 주소: [관리자 데모](https://zodiac.devfor.link/admin)
- 이메일: `admin@zodiac-event.local`
- 비밀번호: `StarDemo2026!`

로그인 후 조회 시작일·종료일을 지정해 접속, 참여, 쿠폰 발급, 쿠폰 사용 KPI와 별자리별·시간대별·매장별 현황을 확인합니다.

위 계정은 공개 제안 데모 전용입니다. 실제 운영 환경에서는 매장별 계정 또는 전용 링크/PIN 정책과 관리자 계정 정책을 별도로 확정해야 합니다.

## 보안과 운영 범위

### 현재 MVP에 구현된 항목

- 방문자·관리자 세션 서명 및 서버 측 검증
- 매장 PIN과 관리자 비밀번호의 bcrypt 해시 저장
- 매장·관리자 로그인 및 쿠폰 사용 요청의 허용 Origin 검증
- 요청 데이터 형식과 권한의 API 재검증
- DB 유일 제약과 트랜잭션을 통한 쿠폰 중복 사용 차단
- 이벤트 목적에 필요한 데이터만 수집하는 최소화 원칙
- Traefik 도메인 라우팅, 요청 제한과 애플리케이션 헬스체크

### 운영 전환 시 적용할 제안 범위

아래 항목은 **현재 MVP 구현 완료 항목이 아니라 운영용 구축 제안**입니다.

- 개인정보 저장 시 별도 암호화와 키 관리
- 행사 종료 후 확정 보존기간에 따른 자동 파기
- AWS 관리형 DB·오브젝트 스토리지, 모니터링·백업 구성
- 부하 테스트 결과에 따른 수평 확장과 장애 대응 체계
- 운영 종료 시 집계·응모 데이터 CSV 이관

현재 데모는 단일 애플리케이션 컨테이너, PostgreSQL, S3 호환 오브젝트 스토리지와 Traefik으로 구성됩니다. 운영 트래픽 대응용 수평 확장은 별도 제안 범위입니다.

## 편집 범위

PowerPoint의 제목, 본문, 라벨, 안내 문구, 데모 계정, 보안·운영 설명, 도형은 PowerPoint에서 직접 수정할 수 있습니다. 실제 웹 화면을 보여 주는 8개 캡처만 래스터 이미지이며, 전체 슬라이드를 한 장의 이미지로 넣지 않았습니다. `rendered/`의 PNG는 검토용 미리보기로 PPT에 삽입되지 않습니다.

캡처는 공유 운영 데이터가 아닌 **애플리케이션과 동일한 격리 로컬 프로덕션 모드 스택**에서 고정 데모 데이터로 생성했습니다. 브라우저 쿠키, 저장 상태, trace, HAR, 영상, 환경 변수 값은 포트폴리오 산출물에 포함하지 않았습니다.

## 재생성 및 검증

프로젝트 루트에서 다음 순서로 실행합니다.

```bash
node portfolio/scripts/render-slides.mjs
node portfolio/scripts/build-pptx.mjs
node portfolio/scripts/create-contact-sheet.mjs
node portfolio/scripts/verify-portfolio.mjs
npm run lint
git diff --check
```

화면 캡처를 다시 만들 때 사용하는 환경 변수 이름은 다음과 같습니다. 값은 이 문서나 포트폴리오 폴더에 저장하지 않습니다.

- `CAPTURE_BASE_URL`
- `DATABASE_URL`
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_FORCE_PATH_STYLE`
- `IDENTITY_HMAC_SECRET`, `SESSION_SECRET`
- `DEMO_STORE_PIN`, `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`

캡처 재생성은 격리된 데모 DB·오브젝트 스토리지에서만 수행해야 하며, 공유 운영 데이터에는 실행하지 않습니다.
