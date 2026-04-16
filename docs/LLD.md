# LLD: 사내 간식 주문 관리 시스템

> 최종 수정일: 2026-04-16
> 상태: 초안 (Draft)
> 상위 문서: [PRD](./PRD.md)

---

## 1. 기술 스택 (Tech Stack)

| 계층 | 기술 | 버전 | 선택 이유 |
|---|---|---|---|
| Frontend | React | 18+ | 기존 CRA 프로젝트 활용, 컴포넌트 기반 UI |
| 상태 관리 | React Context + useReducer | - | 소규모 앱, 별도 라이브러리 불필요 |
| 스타일링 | CSS Modules 또는 styled-components | - | 컴포넌트 단위 스타일 격리 |
| Backend | Node.js + Express | 18+ / 4.x | JS 통일, 간단한 REST API |
| 상품 검색 | Naver Shopping API | v1 | 무료, 안정적, 전 쇼핑몰 상품 검색 |
| 환경변수 | dotenv | 최신 | API 키 관리 (.env 파일) |
| DB | SQLite | 3.x | 설치 불필요, 파일 기반, 소규모 적합 |
| ORM | better-sqlite3 | 최신 | 동기식 API, 간단 |
| 스케줄러 | node-cron | 최신 | 마감/알림 자동 실행 |
| 슬랙 연동 | @slack/bolt | 최신 | 공식 SDK, Block Kit 지원 |
| 배포 | 회사 내부 서버 | - | Docker 또는 직접 실행 |

---

## 2. 시스템 아키텍처

```
┌─────────────┐     ┌──────────────────────────────────────┐     ┌─────────────────┐
│   Slack API  │◄───►│              Node.js Server           │────►│ Naver Shopping  │
└─────────────┘     │                                      │     │ API             │
                    │  ┌────────────┐  ┌────────────────┐  │     └─────────────────┘
┌─────────────┐     │  │  Express   │  │  node-cron     │  │
│   Browser   │◄───►│  │  REST API  │  │  스케줄러       │  │
│  (React SPA)│     │  └────────────┘  └────────────────┘  │
└─────────────┘     │  ┌────────────┐  ┌────────────────┐  │
                    │  │  Naver API │  │  Slack Bolt    │  │
                    │  │  검색 모듈  │  │  봇            │  │
                    │  └────────────┘  └────────────────┘  │
                    │  ┌────────────────────────────────┐  │
                    │  │         SQLite (DB)             │  │
                    │  └────────────────────────────────┘  │
                    └──────────────────────────────────────┘
```

### 디렉토리 구조
```
coupang/
├── docs/                    # 문서 (BRD, PRD, LLD, DESIGN)
├── src/                     # React 프론트엔드
│   ├── components/          # UI 컴포넌트
│   │   ├── EntryPage/       # 진입 화면 (이름 선택)
│   │   ├── MainPage/        # 메인 주문 페이지
│   │   ├── SettingsPage/    # 설정 페이지
│   │   ├── OrderPage/       # 주문 관리 페이지 (마감 후)
│   │   └── common/          # 공통 컴포넌트 (Header, ItemCard 등)
│   ├── contexts/            # React Context (예산, 사용자, 라운드)
│   ├── hooks/               # 커스텀 훅
│   ├── services/            # API 호출 함수
│   ├── utils/               # 유틸리티 함수
│   ├── App.js
│   └── index.js
├── server/                  # Node.js 백엔드
│   ├── index.js             # Express 서버 진입점
│   ├── routes/              # API 라우트
│   │   ├── rounds.js        # 라운드 CRUD
│   │   ├── items.js         # 간식 항목 CRUD
│   │   ├── categories.js    # 카테고리 CRUD
│   │   ├── defaults.js      # 고정 간식 CRUD
│   │   ├── settings.js      # 시스템 설정
│   │   └── scrape.js        # 네이버 쇼핑 검색
│   ├── services/            # 비즈니스 로직
│   │   ├── scraper.js       # 네이버 쇼핑 API 검색 모듈
│   │   ├── budget.js        # 예산 계산 로직
│   │   ├── scheduler.js     # 자동 마감/알림 스케줄러
│   │   └── slack.js         # 슬랙 메시지 전송
│   ├── db/
│   │   ├── database.js      # SQLite 연결 및 초기화
│   │   ├── migrations.js    # 테이블 생성 스크립트
│   │   └── snack.db         # SQLite 데이터 파일
│   └── utils/
│       └── holidays.js      # 한국 공휴일 계산
├── CLAUDE.md
├── package.json
└── README.md
```

---

## 3. 데이터베이스 스키마

### 3.1 ERD

```
Settings 1──── Round 1────* Item
                │                │
                ├────* Participation
                │
Category *─────── Item
                
DefaultItem (독립)
```

### 3.2 테이블 정의

#### settings
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | INTEGER PK | 항상 1 (싱글 로우) |
| total_members | INTEGER NOT NULL | 전체 사원 수 |
| budget_per_member | INTEGER NOT NULL DEFAULT 25000 | 1인당 예산 (원) |
| slack_channel_id | TEXT | 슬랙 채널 ID |
| slack_bot_token | TEXT | 슬랙 봇 토큰 |

#### rounds
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| month | TEXT NOT NULL | "2026-04" 형식 |
| status | TEXT NOT NULL DEFAULT 'open' | 'open' / 'closed' / 'ordered' |
| created_at | TEXT NOT NULL | ISO 8601 |
| deadline | TEXT NOT NULL | 마감 일시 (둘째 영업일 17:00) |
| total_budget | INTEGER NOT NULL | 총 예산 (생성 시 계산) |

#### participations
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| round_id | INTEGER FK → rounds.id | |
| user_name | TEXT NOT NULL | 사용자 이름 |
| status | TEXT NOT NULL DEFAULT 'pending' | 'participate' / 'pass' / 'pending' |
| voted_at | TEXT | 투표 시각 |

#### items
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| round_id | INTEGER FK → rounds.id | |
| name | TEXT NOT NULL | 상품명 |
| price | INTEGER NOT NULL | 가격 (원) |
| image_url | TEXT | 대표 이미지 URL |
| link | TEXT | 쇼핑몰 상품 페이지 URL |
| mall_name | TEXT | 판매처 이름 (쿠팡, G마켓 등) |
| product_id | TEXT | 네이버 쇼핑 상품 ID |
| quantity_info | TEXT | 수량 정보 ("12개입", "3봉지" 등) |
| category_id | INTEGER FK → categories.id | |
| registered_by | TEXT NOT NULL | 등록자 이름 |
| type | TEXT NOT NULL DEFAULT 'confirmed' | 'default' / 'confirmed' / 'extra' |
| order_count | INTEGER NOT NULL DEFAULT 1 | 주문 수량 |
| created_at | TEXT NOT NULL | |
| updated_at | TEXT NOT NULL | |

#### categories
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| name | TEXT NOT NULL UNIQUE | 카테고리명 |
| sort_order | INTEGER NOT NULL DEFAULT 0 | 정렬 순서 |

#### default_items
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| name | TEXT NOT NULL | 상품명 |
| price | INTEGER NOT NULL | 최근 검색 가격 |
| image_url | TEXT | 대표 이미지 URL |
| link | TEXT | 쇼핑몰 상품 페이지 URL |
| mall_name | TEXT | 판매처 이름 |
| quantity_info | TEXT | 수량 정보 |
| category_id | INTEGER FK → categories.id | |
| order_count | INTEGER NOT NULL DEFAULT 1 | 주문 수량 |

### 3.3 초기 데이터

#### 기본 카테고리
```sql
INSERT INTO categories (name, sort_order) VALUES
  ('과자/스낵', 1),
  ('음료', 2),
  ('아이스크림', 3),
  ('즉석식품', 4),
  ('과일/건강', 5),
  ('기타', 99);
```

---

## 4. API 설계

### Base URL: `/api`

### 4.1 라운드 (Rounds)

| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/rounds/current` | 현재 활성 라운드 조회 |
| GET | `/rounds/:id` | 특정 라운드 조회 |
| POST | `/rounds` | 라운드 수동 생성 |
| PATCH | `/rounds/:id/status` | 라운드 상태 변경 (close, order) |

#### GET /rounds/current 응답
```json
{
  "id": 1,
  "month": "2026-04",
  "status": "open",
  "created_at": "2026-04-01T09:00:00+09:00",
  "deadline": "2026-04-02T17:00:00+09:00",
  "total_budget": 250000,
  "budget_summary": {
    "total": 250000,
    "default_items_cost": 80000,
    "distributable": 170000,
    "participants_count": 7,
    "per_person": 24285,
    "used": 150000,
    "remaining": 20000
  },
  "participations": [...],
  "items": [...]
}
```

### 4.2 간식 항목 (Items)

| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/rounds/:roundId/items` | 라운드의 전체 항목 조회 |
| POST | `/rounds/:roundId/items` | 항목 추가 (링크 입력 시 자동 호출) |
| PATCH | `/items/:id` | 항목 수정 (카테고리, 수량 등) |
| DELETE | `/items/:id` | 항목 삭제 |
| PATCH | `/items/:id/promote` | 추가 항목 → 확정 목록 이동 (관리자) |

#### POST /rounds/:roundId/items 요청 (검색 결과에서 등록)
```json
{
  "name": "오리온 초코파이 12개입",
  "price": 4500,
  "image_url": "https://thumbnail...",
  "link": "https://www.coupang.com/vp/products/...",
  "mall_name": "쿠팡",
  "product_id": "12345678",
  "quantity_info": "12개입",
  "category_id": 1,
  "registered_by": "홍길동",
  "order_count": 1
}
```

#### POST /rounds/:roundId/items 요청 (수동 입력)
```json
{
  "name": "오리온 초코파이 12개입",
  "price": 4500,
  "image_url": "https://thumbnail...",
  "category_id": 1,
  "registered_by": "홍길동",
  "order_count": 1
}
```

#### POST /rounds/:roundId/items 응답
```json
{
  "id": 15,
  "name": "오리온 초코파이 12개입",
  "price": 4500,
  "image_url": "https://thumbnail...",
  "link": "https://www.coupang.com/vp/products/...",
  "mall_name": "쿠팡",
  "product_id": "12345678",
  "quantity_info": "12개입",
  "category_id": 1,
  "registered_by": "홍길동",
  "type": "confirmed",
  "order_count": 1
}
```
- `type`은 서버에서 자동 결정: 사용자의 누적 금액이 몫 이내면 `confirmed`, 초과하면 `extra`

### 4.3 참여/불참 (Participations)

| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/rounds/:roundId/participations` | 참여 현황 조회 |
| POST | `/rounds/:roundId/participations` | 참여/불참 등록 |

#### POST 요청
```json
{
  "user_name": "홍길동",
  "status": "participate"
}
```

### 4.4 카테고리 (Categories)

| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/categories` | 전체 카테고리 조회 |
| POST | `/categories` | 카테고리 추가 |
| PATCH | `/categories/:id` | 카테고리 수정 |
| DELETE | `/categories/:id` | 카테고리 삭제 (항목은 "기타"로 이동) |

### 4.5 고정 간식 (Default Items)

| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/defaults` | 고정 간식 목록 조회 |
| POST | `/defaults` | 고정 간식 추가 (쿠팡 링크) |
| DELETE | `/defaults/:id` | 고정 간식 삭제 |

### 4.6 검색 (Search)

| Method | Endpoint | 설명 |
|---|---|---|
| POST | `/scrape` | 키워드 → 네이버 쇼핑 검색 결과 반환 |

#### POST /scrape 요청
```json
{
  "keyword": "초코파이"
}
```

#### POST /scrape 응답 (성공)
```json
{
  "success": true,
  "data": [
    {
      "name": "오리온 초코파이 12개입",
      "price": 4500,
      "image_url": "https://thumbnail...",
      "quantity_info": "12개입",
      "link": "https://www.coupang.com/vp/products/...",
      "mall_name": "쿠팡",
      "product_id": "12345678",
      "category": "식품>과자>파이"
    },
    {
      "name": "오리온 초코파이 24개입",
      "price": 8900,
      "image_url": "https://thumbnail2...",
      "quantity_info": "24개입",
      "link": "https://www.gmarket.co.kr/...",
      "mall_name": "G마켓",
      "product_id": "87654321",
      "category": "식품>과자>파이"
    }
  ]
}
```

#### POST /scrape 응답 (실패)
```json
{
  "success": false,
  "error": "검색 결과가 없습니다. 수동으로 입력해주세요."
}
```

### 4.7 설정 (Settings)

| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/settings` | 현재 설정 조회 |
| PATCH | `/settings` | 설정 변경 (사원 수 등) |

---

## 5. 검색 모듈 (네이버 쇼핑 API)

### 5.1 네이버 쇼핑 API 검색 설계

```javascript
// server/services/scraper.js
require('dotenv').config();
const axios = require('axios');

const NAVER_API_URL = 'https://openapi.naver.com/v1/search/shop.json';

/**
 * 네이버 쇼핑 API로 상품을 검색한다.
 * 
 * @param {string} keyword - 검색 키워드 (예: "초코파이")
 * @returns {Array} [{ name, price, image_url, quantity_info, link, mall_name, product_id, category }]
 * @throws {Error} 검색 실패 시
 */
async function searchProducts(keyword) {
  // 1. 환경변수에서 API 키 로드
  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;
  
  // 2. 네이버 쇼핑 검색 API 호출
  const response = await axios.get(NAVER_API_URL, {
    params: {
      query: keyword,
      display: 20,        // 검색 결과 수 (최대 100)
      sort: 'sim'          // 정렬: 유사도순 (sim, date, asc, dsc)
    },
    headers: {
      'X-Naver-Client-Id': clientId,
      'X-Naver-Client-Secret': clientSecret
    }
  });
  
  // 3. 응답 데이터 정제
  return response.data.items.map(item => ({
    name: stripHtmlTags(item.title),
    price: parseInt(item.lprice),         // 최저가
    image_url: item.image,
    quantity_info: parseQuantity(item.title),
    link: item.link,
    mall_name: item.mallName,
    product_id: item.productId,
    category: `${item.category1}>${item.category2}>${item.category3}`
  }));
}

/**
 * HTML 태그 제거 (네이버 API 응답의 <b> 태그 등)
 */
function stripHtmlTags(str) {
  return str.replace(/<[^>]*>/g, '');
}
```

### 5.2 수량 정보 파싱

상품명에서 정규식으로 수량 정보를 추출:

```javascript
function parseQuantity(productName) {
  const patterns = [
    /(\d+)\s*개입/,         // "12개입"
    /(\d+)\s*봉지/,         // "5봉지"
    /(\d+)\s*박스/,         // "2박스"
    /(\d+)\s*팩/,           // "6팩"
    /(\d+)\s*캔/,           // "24캔"
    /(\d+)\s*입/,           // "30입"
    /(\d+)\s*매/,           // "100매"
    /(\d+)\s*ml/i,          // "500ml"
    /(\d+)\s*[gG]/,         // "200g"
    /(\d+)\s*[lL]/,         // "2L"
  ];
  // 매칭된 모든 수량 정보를 문자열로 반환
  // 예: "오리온 초코파이 12개입 3박스" → "12개입, 3박스"
}
```

### 5.3 API 키 관리

```
# .env 파일 (프로젝트 루트)
NAVER_CLIENT_ID=your_client_id_here
NAVER_CLIENT_SECRET=your_client_secret_here
```

- developers.naver.com에서 애플리케이션 등록 후 발급
- 검색 API 일 호출 한도: 25,000회 (사내 사용으로 충분)
- .env 파일은 .gitignore에 포함하여 버전 관리에서 제외

---

## 6. 예산 계산 로직

### 6.1 핵심 함수

```javascript
// server/services/budget.js

/**
 * 라운드의 예산 현황을 계산한다.
 */
function calculateBudget(round, settings, participations, items) {
  const totalBudget = settings.total_members * settings.budget_per_member;
  
  // 고정 간식 비용
  const defaultItemsCost = items
    .filter(i => i.type === 'default')
    .reduce((sum, i) => sum + (i.price * i.order_count), 0);
  
  // 참여 인원 수
  const participantsCount = participations
    .filter(p => p.status === 'participate')
    .length;
  
  // 배분 가능 예산
  const distributable = totalBudget - defaultItemsCost;
  
  // 1인당 몫
  const perPerson = participantsCount > 0 
    ? Math.floor(distributable / participantsCount) 
    : 0;
  
  // 현재 사용 금액 (confirmed 항목만)
  const used = items
    .filter(i => i.type === 'confirmed')
    .reduce((sum, i) => sum + (i.price * i.order_count), 0);
  
  return {
    total: totalBudget,
    defaultItemsCost,
    distributable,
    participantsCount,
    perPerson,
    used: used + defaultItemsCost,
    remaining: totalBudget - used - defaultItemsCost
  };
}
```

### 6.2 항목 type 자동 결정

```javascript
/**
 * 사용자의 항목 추가 시 type(confirmed/extra)을 결정한다.
 */
function determineItemType(userName, newItemPrice, round) {
  const userItems = round.items.filter(
    i => i.registered_by === userName && i.type === 'confirmed'
  );
  const userTotal = userItems.reduce(
    (sum, i) => sum + (i.price * i.order_count), 0
  );
  
  const budget = calculateBudget(round, ...);
  
  if (userTotal + newItemPrice <= budget.perPerson) {
    return 'confirmed';
  } else {
    return 'extra';
  }
}
```

---

## 7. 스케줄러

### 7.1 Cron 작업 목록

```javascript
// server/services/scheduler.js

// 매일 오전 9시: 첫 영업일인지 확인 → 라운드 생성 + 슬랙 알림
cron.schedule('0 9 * * 1-5', checkAndCreateRound);

// 매일 오후 3시: 둘째 날인지 확인 → 리마인더 발송
cron.schedule('0 15 * * 1-5', checkAndSendReminder);

// 매일 오후 5시: 마감 시간인지 확인 → 자동 마감
cron.schedule('0 17 * * 1-5', checkAndCloseRound);
```

### 7.2 영업일 / 공휴일 판단

```javascript
// server/utils/holidays.js

// 한국 법정 공휴일 (고정)
const FIXED_HOLIDAYS = [
  '01-01', // 신정
  '03-01', // 삼일절
  '05-05', // 어린이날
  '06-06', // 현충일
  '08-15', // 광복절
  '10-03', // 개천절
  '10-09', // 한글날
  '12-25', // 성탄절
];

// 음력 공휴일 (매년 날짜 변동) → 연초에 수동 업데이트 또는 외부 API 사용
// 설날, 추석, 부처님오신날 등

/**
 * 해당 날짜가 영업일인지 판단
 */
function isBusinessDay(date) {
  const dayOfWeek = date.getDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) return false; // 주말
  if (isHoliday(date)) return false; // 공휴일
  return true;
}

/**
 * 해당 월의 첫 번째 영업일 반환
 */
function getFirstBusinessDay(year, month) {
  let date = new Date(year, month - 1, 1);
  while (!isBusinessDay(date)) {
    date.setDate(date.getDate() + 1);
  }
  return date;
}

/**
 * 다음 영업일 반환
 */
function getNextBusinessDay(date) {
  let next = new Date(date);
  next.setDate(next.getDate() + 1);
  while (!isBusinessDay(next)) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}
```

### 7.3 라운드 자동 생성 플로우

```
checkAndCreateRound():
  1. 오늘이 이번 달 첫 영업일인가?
  2. 이번 달 라운드가 이미 있는가?
  3. 조건 충족 시:
     a. 고정 간식 네이버 검색으로 최신 가격 갱신
     b. 라운드 생성 (deadline = 다음 영업일 17:00)
     c. 고정 간식을 items에 type='default'로 복사
     d. 슬랙 라운드 시작 메시지 전송
```

---

## 8. 슬랙 봇 구현

### 8.1 Slack App 설정

```
필요 권한 (OAuth Scopes):
- chat:write          (메시지 전송)
- channels:read       (채널 정보 조회)
- users:read          (미투표자 멘션용)

Interactivity:
- Request URL: https://{서버}/slack/events
- Block Kit 버튼 클릭 처리
```

### 8.2 메시지 Block Kit 구조

#### 라운드 시작 메시지
```javascript
{
  blocks: [
    {
      type: "header",
      text: { type: "plain_text", text: "🍪 4월 간식 주문이 시작되었습니다!" }
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `📅 마감: 4월 2일 (수) 오후 5시\n💰 이번 달 예산: ${totalBudget.toLocaleString()}원`
      }
    },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          text: { type: "plain_text", text: "🙋 직접 고를래요" },
          action_id: "vote_participate",
          style: "primary"
        },
        {
          type: "button",
          text: { type: "plain_text", text: "😌 주는 대로 먹을래요" },
          action_id: "vote_pass"
        },
        {
          type: "button",
          text: { type: "plain_text", text: "👉 간식 고르러 가기" },
          url: SITE_URL,
          action_id: "open_site"
        }
      ]
    }
  ]
}
```

### 8.3 투표 버튼 핸들러

```javascript
app.action('vote_participate', async ({ body, ack, respond }) => {
  await ack();
  const userName = body.user.real_name || body.user.name;
  // DB에 participation 저장: status = 'participate'
  await respond(`✅ ${userName}님, 직접 고르기로 등록되었습니다!`);
});

app.action('vote_pass', async ({ body, ack, respond }) => {
  await ack();
  const userName = body.user.real_name || body.user.name;
  // DB에 participation 저장: status = 'pass'
  await respond(`😌 ${userName}님, 패스 처리되었습니다.`);
});
```

---

## 9. 프론트엔드 설계

### 9.1 라우팅

```
/                   → EntryPage (이름 선택/입력)
/order              → MainPage (간식 주문 메인)
/settings           → SettingsPage (설정)
/admin/order        → OrderPage (주문 관리, 마감 후)
```

### 9.2 컴포넌트 트리

```
App
├── EntryPage
│   ├── UserNameList        (기존 사용자 목록 버튼)
│   └── UserNameInput       (직접 입력 필드)
│
├── MainPage
│   ├── Header
│   ├── BudgetBar           (예산 요약 바, 라운드 없으면 자동 생성, 이번 달 라운드 상태 무관 조회)
│   ├── SearchInput         (키워드 검색 입력 + 검색 버튼)
│   ├── SearchResults       (검색 결과 드롭다운 패널)
│   │   └── SearchResultCard (검색 결과 카드: 이미지, 이름, 가격, 쇼핑몰, 담기 버튼)
│   ├── CategorySection     (카테고리별 그룹)
│   │   └── ItemCard        (간식 카드: 이미지, 이름, 가격, 등록자)
│   │       ├── EditButton  (내 항목만 표시)
│   │       └── DeleteButton(내 항목만 표시)
│   └── ExtraSection        (추가 항목 영역)
│       └── ItemCard
│
├── SettingsPage
│   ├── MemberCountInput    (사원 수 설정)
│   ├── DefaultItemList     (고정 간식 관리)
│   │   └── DefaultItemRow  (개별 고정 간식)
│   └── CategoryManager     (카테고리 관리)
│       └── CategoryRow     (개별 카테고리)
│
└── OrderPage
    ├── Header              (예산 요약)
    ├── ConfirmedList       (확정 항목 목록)
    │   └── OrderItemRow
    ├── ExtraList           (추가 항목 목록)
    │   └── OrderItemRow    ([주문에 추가] 버튼 포함, 관리자만)
    └── OrderActions        ([주문 완료 처리] 버튼, 관리자만)
```

### 9.3 상태 관리 (Context)

```javascript
// UserContext: 현재 사용자 정보
{
  userName: "홍길동",
  isAdmin: false
}

// RoundContext: 현재 라운드 정보
{
  round: { id, month, status, deadline, ... },
  budgetSummary: { total, perPerson, used, remaining, ... },
  items: [...],
  participations: [...]
}
```

### 9.4 자동 저장 구현

```javascript
// hooks/useAutoSave.js

/**
 * 검색 및 등록 플로우:
 * 1. 사용자가 키워드 입력 후 "검색" 클릭
 * 2. POST /api/scrape { keyword } → 검색 결과 배열 반환
 * 3. 검색 결과를 드롭다운 패널에 표시
 * 4. 사용자가 원하는 상품의 "담기" 클릭
 * 5. POST /api/rounds/:id/items → 즉시 등록
 * 6. 검색 실패 또는 결과 없음 → 수동 입력 폼 표시
 * 7. 화면에 즉시 반영 (Optimistic UI)
 */

/**
 * 카테고리/수량 변경 시 자동 저장:
 * 1. 변경 감지 (onChange)
 * 2. 300ms 디바운스
 * 3. PATCH /api/items/:id
 * 4. 화면에 즉시 반영
 */
```

### 9.5 실시간 데이터 동기화

다른 사용자의 변경사항을 반영하기 위한 전략:

```
방식: 폴링 (Polling)
- 30초 간격으로 GET /api/rounds/current 호출
- 응답 데이터로 화면 갱신
- 소규모(10명) + 월 1회 사용이므로 폴링이면 충분
```

---

## 10. 보안 및 접근 제어

### 10.1 사용자 식별

```
- 로그인 없음
- localStorage에 userName 저장
- API 요청 시 헤더로 전달: X-User-Name: 홍길동
- 관리자 판별: userName === '관리자'
```

### 10.2 권한 체크 (서버)

```javascript
// 미들웨어
function requireAdmin(req, res, next) {
  if (req.headers['x-user-name'] !== '관리자') {
    return res.status(403).json({ error: '관리자만 접근 가능합니다.' });
  }
  next();
}

// 적용 대상:
// - PATCH /items/:id/promote (추가 → 확정 이동)
// - PATCH /rounds/:id/status (주문 완료 처리)
```

### 10.3 항목 소유권 체크

```javascript
// 수정/삭제 시 본인 항목인지 확인
function requireOwner(req, res, next) {
  const item = db.getItem(req.params.id);
  if (item.registered_by !== req.headers['x-user-name']) {
    return res.status(403).json({ error: '본인의 항목만 수정/삭제할 수 있습니다.' });
  }
  next();
}
```

---

## 11. 배포

### 11.1 Docker (권장)

```dockerfile
FROM node:18-slim

WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .

# React 빌드
RUN npm run build

EXPOSE 3000
CMD ["node", "server/index.js"]
```

> .env 파일(NAVER_CLIENT_ID, NAVER_CLIENT_SECRET)을 컨테이너에 전달해야 합니다.
> `docker run --env-file .env ...` 또는 Docker Compose의 `env_file` 사용.

### 11.2 직접 실행

```bash
# 의존성 설치
npm install

# .env 파일 생성 (네이버 API 키 설정)
cp .env.example .env
# NAVER_CLIENT_ID, NAVER_CLIENT_SECRET 값 입력

# React 빌드
npm run build

# 서버 실행
node server/index.js
```

### 11.3 Express에서 React SPA 서빙

```javascript
// server/index.js
const express = require('express');
const path = require('path');

const app = express();

// API 라우트
app.use('/api', apiRouter);

// 슬랙 이벤트
app.use('/slack', slackRouter);

// React 빌드 파일 서빙
app.use(express.static(path.join(__dirname, '../build')));

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../build', 'index.html'));
});

app.listen(3000);
```

---

## 12. 에러 처리

### 12.1 검색 에러

| 상황 | 처리 |
|---|---|
| 검색 키워드 비어있음 | 즉시 에러 반환: "검색어를 입력해주세요" |
| 네이버 API 키 미설정 | 에러 반환: "네이버 API 키가 설정되지 않았습니다" + 수동 입력 폼 표시 |
| 네이버 API 호출 실패 (타임아웃/서버 에러) | 에러 반환 + 수동 입력 폼 표시 |
| 검색 결과 없음 | 안내 메시지: "검색 결과가 없습니다" + 수동 입력 폼 표시 |
| API 호출 한도 초과 (429) | 에러 반환: "검색 요청 한도를 초과했습니다" + 수동 입력 폼 표시 |

### 12.2 라운드 상태 에러

| 상황 | 처리 |
|---|---|
| 마감된 라운드에 항목 추가 시도 | 403: "주문이 마감되었습니다" |
| 이미 존재하는 월에 라운드 생성 | 409: "이번 달 라운드가 이미 존재합니다" |

---

## 13. 성능 고려사항

| 항목 | 전략 |
|---|---|
| 네이버 API 응답 속도 | 네이버 API 자체가 빠름 (평균 200ms 이내), 별도 최적화 불필요 |
| 검색 요청 제한 | 클라이언트에서 디바운스(300ms) 적용, 불필요한 API 호출 방지 |
| DB 쿼리 | SQLite 인덱스: items(round_id), items(registered_by) |
| 프론트 번들 크기 | CRA 기본 코드 스플리팅 활용 |
| 이미지 로딩 | 네이버/쇼핑몰 CDN 이미지 직접 참조 (lazy loading) |
