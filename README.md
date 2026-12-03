# ETA
## Essential Timetable for Airforce

공군 병사를 위한 개인용 휴가·외박·일정 관리 웹앱.

> 개인적인 일정 관리와 휴가 기록을 위한 플래너이며, 군 행정 시스템이나 공식 휴가 관리 시스템을 대체하지 않는다.

## 주요 기능

* 전역일 및 D-Day
* 정기휴가 관리
* 포상휴가 개별 관리
* 성과제외박 주기 관리
* 기타 휴가 관리
* 월간 캘린더
* 일반 일정 관리
* 일정 제안 / 거절 / 확정 / 완료
* 휴가와 캘린더 일정 연결
* 휴가 사용량 자동 계산
* 설정값 직접 수정
* JSON 데이터 백업 / 복원
* 모바일 우선 UI

---

## 기본 휴가 설정

앱 최초 설정에는 다음 값을 기본값으로 사용한다.

| 항목         |   기본값 | 수정 가능 |
| ---------- | ----: | ----- |
| 정기휴가       |   28일 | O     |
| 포상휴가 관리 한도 |   18일 | O     |
| 성과제외박 주기   |    6주 | O     |
| 성과제외박      | 2박 3일 | O     |

**중요:** 위 값들은 앱의 초기 기본값일 뿐이다. 사용자가 실제 본인에게 적용되는 값에 맞게 변경할 수 있어야 한다.

---

# 기술 스택

* Next.js
* React
* TypeScript
* Tailwind CSS
* shadcn/ui
* date-fns
* Lucide React
* Supabase Auth
* Supabase PostgreSQL + Row Level Security
* GitHub
* Vercel

---

# 인증 및 저장 방식

```text
Browser ── Auth session ── Supabase Auth
   └────── User data ───── Supabase PostgreSQL + RLS
```

이메일과 비밀번호로 로그인한 뒤 Supabase에 사용자별 데이터를 저장한다. 테이블은 RLS로 보호하며 브라우저에는 publishable key만 사용한다. 이전 브라우저 데이터는 로그인 후 선택해 계정으로 가져올 수 있다. 이메일 확인을 끄면 SMTP 없이 가입할 수 있지만 이메일 소유 여부는 확인되지 않으며, 현재 비밀번호 재설정은 제공하지 않는다.

설정 화면에서 데이터 백업을 JSON으로 내보내고 복원할 수 있다.

```text
Export JSON
    ↓
airplanner-backup-YYYY-MM-DD.json
```

## 로컬 개발 환경

저장소 루트의 무시 대상 파일 `.env.local`에 `SUPABASE_URL` 및 `PUBLISHABLE_KEY`를 설정한다. Dashboard URL은 API URL이 아니다. Next.js 설정에서 이 값은 브라우저 번들에 포함되므로 `PUBLISHABLE_KEY`에는 공개용 publishable key만 넣는다. `.env.local`과 `service_role` key는 커밋하지 않는다.

```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
PUBLISHABLE_KEY=sb_publishable_...
```

`supabase/migrations/`의 SQL을 Supabase 프로젝트에 적용한 뒤 실행한다.

```bash
npm install
npm run dev
```

프로젝트 생성, 인증 설정, migration 및 Vercel 배포 절차는 [서버 구축 및 배포 프로세스](./document.md#36-서버-구축-및-배포-프로세스)를 참고한다. SMTP 없이 개발하려면 Supabase Email provider에서 이메일 확인을 비활성화한다.

---

# 프로젝트 구조

```text
app/
├── layout.tsx
├── page.tsx
├── calendar/
│   └── page.tsx
├── events/
│   └── page.tsx
├── leave/
│   └── page.tsx
└── settings/
    └── page.tsx

components/
├── calendar/
├── dashboard/
├── events/
├── leave/
└── ui/

lib/
├── calendar.ts
├── date.ts
├── discharge.ts
├── events.ts
├── leave.ts
├── storage.ts
└── validation.ts

data/
└── defaults.ts

types/
└── index.ts
```

---

# 실행

```bash
npm install
npm run dev
```

브라우저:

```text
http://localhost:3000
```

---

# Vercel 배포

GitHub 저장소를 Vercel에서 가져오고 Preview/Production 각각에 Supabase URL과 publishable key를 설정한다. `NEXT_PUBLIC_` 변수는 빌드 시 포함되므로 환경별 변수를 설정한 후 재배포해야 한다. 배포 도메인은 Supabase Auth의 허용 Redirect URL에도 등록한다.

배포 전 인증, 서버 저장, 사용자별 RLS 격리 및 JSON 복원을 테스트한다. 전체 절차는 [서버 구축 및 배포 프로세스](./document.md#36-서버-구축-및-배포-프로세스)를 참고한다.

---

# 개발 원칙

## 1. 모바일 우선

스마트폰에서 가장 편하게 사용할 수 있어야 한다.

## 2. 단순하게

다음 기능은 아직 제공하지 않는다.

* 실시간 동기화
* 채팅
* 결제
* 푸시 알림
* 군 시스템 연동

## 3. 데이터 보호

RLS를 비활성화하지 않고 여러 계정으로 사용자별 데이터 격리를 검증한다. `service_role` key는 브라우저나 `NEXT_PUBLIC_` 변수에 절대 노출하지 않는다. 운영 전에 백업 및 복구 절차를 테스트한다.

## 4. 자동 계산 + 수동 수정

자동 계산을 제공하되 사용자가 실제 상황에 맞게 수정할 수 있어야 한다.

예:

```text
정기휴가 기본값: 28일

사용자가 실제 부여량을 30일로 변경

→ 총 휴가 = 30일
→ 잔여량 = 30 - 사용량
```

## 5. 데이터 일관성

휴가와 연결된 일정을 수정하거나 삭제하면 휴가 사용량도 함께 갱신한다.

## 6. 날짜

날짜만 필요한 데이터는 `YYYY-MM-DD` 문자열을 사용한다.

예:

```text
2026-10-15
```

날짜 계산은 `date-fns`를 사용한다.

---

# 데이터 모델

```ts
interface UserSettings {
  serviceStartDate?: string;
  dischargeDate: string;

  regularLeaveDays: number;
  rewardLeaveLimit: number;

  performanceOvernightCycleWeeks: number;
  performanceOvernightNights: number;
  performanceOvernightDays: number;
  performanceOvernightBaseDate?: string;
}

interface Leave {
  id: string;
  category: "REGULAR" | "OTHER";
  name: string;
  grantedDays: number;
  usedDays: number;
  grantedAt: string;
  memo?: string;
}

interface RewardLeave {
  id: string;
  name: string;
  grantedDays: number;
  usedDays: number;
  grantedAt: string;
  memo?: string;
}

interface PerformanceOvernight {
  id: string;
  availableFrom: string;
  cycleWeeks: number;
  durationNights: number;
  durationDays: number;
  used: boolean;
  eventId?: string;
  memo?: string;
}

interface Event {
  id: string;
  title: string;

  type:
    | "GENERAL"
    | "LEAVE"
    | "OUTING"
    | "OVERNIGHT"
    | "PROPOSAL";

  status:
    | "PROPOSED"
    | "REJECTED"
    | "CONFIRMED"
    | "COMPLETED";

  startDate: string;
  endDate: string;

  leaveId?: string;
  rewardLeaveId?: string;
  overnightId?: string;

  proposer?: string;
  description?: string;

  createdAt: string;
  updatedAt: string;
}

interface AppData {
  settings: UserSettings;
  leaves: Leave[];
  rewardLeaves: RewardLeave[];
  performanceOvernights: PerformanceOvernight[];
  events: Event[];
}
```

---

# 기본값

```ts
const DEFAULT_SETTINGS: UserSettings = {
  serviceStartDate: "",
  dischargeDate: "",

  regularLeaveDays: 28,
  rewardLeaveLimit: 18,

  performanceOvernightCycleWeeks: 6,
  performanceOvernightNights: 2,
  performanceOvernightDays: 3,

  performanceOvernightBaseDate: "",
};
```

---

# D-Day

```text
전역일까지 남은 날
```

예:

```text
D-183
```

전역일:

```text
D-DAY
```

전역일 이후:

```text
D+1
```

---

# 휴가

## 정기휴가

기본:

```text
28일
```

하지만 사용자가 수정할 수 있다.

## 포상휴가

각 포상을 개별적으로 기록한다.

예:

```text
체력검정 포상 2일
특별 포상 3일
대회 포상 2일
```

## 성과제외박

기본:

```text
6주 주기
2박 3일
```

기준일을 이용해 다음 사용 가능일을 계산한다.

## 기타

사용자가 직접 휴가 종류와 일수를 입력한다.

---

# Git Branch 전략

```text
main
```

항상 정상적으로 실행되어야 한다.

기능 개발:

```text
feature/project-setup
feature/data-layer
feature/service-dday
feature/leave-management
feature/performance-overnight
feature/calendar
feature/event-management
feature/backup-restore
feature/polish-and-vercel
```

각 branch에서 작업 완료 후 Pull Request를 생성하고 `main`에 merge한다.

---

# 완료 기준

MVP는 다음이 모두 동작하면 완료다.

* [ ] 전역일 입력
* [ ] D-Day 계산
* [ ] 전역일 수정
* [ ] 정기휴가 관리
* [ ] 포상휴가 관리
* [ ] 성과제외박 계산
* [ ] 모든 기본값 수정 가능
* [ ] 캘린더
* [ ] 일정 CRUD
* [ ] 일정 상태 관리
* [ ] 일정 제안자 관리
* [ ] 휴가와 일정 연결
* [ ] 사용량 자동 계산
* [ ] JSON 백업
* [ ] JSON 복원
* [ ] 모바일 UI
* [ ] Vercel 배포
