# API React Query 훅

API 연동 훅은 `src/hooks/` 바로 아래에 `useAuth.js`, `useMissions.js`처럼 기능별 파일로 관리한다.

- HTTP 요청은 `src/api/`의 함수를 호출한다. 훅에서 Axios를 직접 호출하지 않는다.
- 조회는 `useQuery`, 변경은 `useMutation`을 사용한다.
- Query Key는 기능과 조회 조건을 포함하고, 같은 기능의 파일에서 함께 관리한다.
- 조회 함수에 전달되는 `signal`을 API 함수로 전달한다.
- 변경 성공 시 관련 Query Key를 무효화한다.
- 화면은 훅의 `data`, `isPending`, `error` 등을 사용해 표시 상태를 처리한다.

`useAuthApi.js`에는 인증 API를 호출하는 조회·변경 훅을 제공한다.
로그인·로그아웃 시 인증 스토어와 캐시를 갱신하고, 다른 계정의 서버 데이터 캐시를 제거한다.
앱 시작 시 계정 조회는 `src/layout/AuthSessionGate.jsx`에서 호출한다.
