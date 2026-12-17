# API 요청 함수

공통 HTTP 설정은 `axiosInstance.js`에서 관리한다.
개별 API를 연동할 때는 이 폴더에 `authApi.js`, `missionApi.js`처럼 기능별 파일을 추가한다.

- 모든 요청은 `axiosInstance`를 사용한다. 서버 주소를 개별 파일에 작성하지 않는다.
- 요청 함수는 HTTP 요청과 응답 데이터 반환을 담당한다. React 훅이나 UI 상태를 넣지 않는다.
- React Query에서 조회를 취소할 수 있도록 요청 함수의 `signal`을 Axios에 전달한다.
- JSON과 파일 업로드를 함께 지원하도록 공통 `Content-Type`은 고정하지 않는다.
- 인증은 HttpOnly `access_token`, `refresh_token` 쿠키를 사용한다.
  공통 인스턴스의 `withCredentials: true`로 쿠키를 전송하며 토큰을 JS에서 읽거나 저장하지 않는다.

`authApi.js`에는 로그인, 로그아웃, 내 계정 조회, 토큰 갱신 요청 함수를 제공한다.
로그인 요청에는 역할을 보내지 않고 응답의 `role`을 사용한다.
401 응답은 `authSession.js`에서 토큰 갱신 후 한 번 재요청한다.
로그인 실패와 갱신 요청 자체는 자동 갱신에서 제외한다.
HTTP IP 운영에는 백엔드 인증 쿠키의 `Secure=False` 설정이 필요하다.
프론트와 API의 포트가 다르면 서버 CORS에서 정확한 Origin과 credentials를 허용해야 한다.
