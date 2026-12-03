# ETA

**Essential Timetable for Airforce**는 복무 중 휴가와 개인 일정을 관리하는 모바일 우선 웹앱이에요.



## 주요 기능

- 전역일과 D-Day 확인
- 정기휴가·포상휴가·기타 휴가와 성과제외박 관리
- 캘린더 및 일정 등록·상태 관리
- 휴가와 일정 연결 및 사용량 계산
- JSON 데이터 백업과 복원
- 이메일·비밀번호 로그인과 사용자별 서버 저장

## 기술 구성

- Next.js, React, TypeScript, Tailwind CSS
- Supabase Auth 및 PostgreSQL
- 사용자 데이터 접근은 Row Level Security(RLS)로 분리
- Vercel 배포

## 현재 상태

로그인 후 데이터를 저장하고 다시 접속해도 유지되는 기본 흐름을 확인했어요. 비밀번호 재설정은 아직 지원하지 않으며, 계정 간 데이터 격리와 백업·복원은 별도 검증이 필요해요.

## 로컬 실행

먼저 `.env.local`에 Supabase `SUPABASE_URL`과 공개용 `PUBLISHABLE_KEY`를 설정하고, Supabase 프로젝트에 migration을 적용해 주세요.

```bash
npm install
npm run dev
```

`service_role` 키나 비밀 값은 브라우저에 노출하거나 Git에 올리지 마세요.

## 문서

- [상세 개발 명세, AI 코딩 지침 및 서버 구축·배포 절차](./document.md)
