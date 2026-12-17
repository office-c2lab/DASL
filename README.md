# DASL

## API 연동

Axios와 TanStack React Query를 사용한다. 공통 설정과 인증 API 요청 함수·훅을 구성했다.
인증은 HttpOnly 쿠키를 사용하며, 역할별 로그인 화면을 공통 인증 API에 연결했다.
교수자 데이터셋 관리 화면도 목록·등록·상세·수정·삭제·활성 상태 전환 API에 연결했다.
교수자 미션 관리와 미션 등록 중 데이터셋 추가 창도 서버 API에 연결했다.

### 환경변수

개발과 운영 모두 프로젝트 루트의 `.env` 하나에 백엔드 주소를 설정한다.

```dotenv
VITE_API_BASE_URL=http://34.64.242.178:8000
```

주소에는 `/docs`나 개별 API 경로를 포함하지 않는다.
`npm run dev`에서는 브라우저가 로컬 `/api/*`로 요청하고 Vite가 설정된 백엔드 주소로 전달한다.
로컬 개발에서는 `VITE_API_BASE_URL`에 포트까지 포함한 전체 URL을 설정한다.
백엔드는 개발 서버의 실제 Origin(예: `http://localhost:5173`)을 허용해야 한다.
환경변수를 변경한 후 개발 서버를 재시작한다.
`.env`는 공개 백엔드 주소만 담아 Git에 포함하며 개발 서버와 운영 빌드에서 함께 읽는다.
배포 환경의 `VITE_API_BASE_URL`로 주소를 덮어쓸 수 있다.
이 변수는 빌드할 때 JavaScript에 포함되므로 변경 후에는 다시 빌드해서 `dist/`를 배포해야 한다.
프론트와 API가 같은 주소에서 서비스되면 `VITE_API_BASE_URL=/`로 설정할 수 있다.
이 경우 서버에서 `/auth/*` 등의 API 경로를 백엔드로 연결해야 한다.
백엔드의 인증 요청 출처 검사에도 브라우저가 접속하는 프론트 Origin을 등록해야 한다.
`VITE_` 변수는 브라우저에 공개되므로 비밀번호나 토큰을 넣지 않는다.

### 폴더 구조

```text
src/
  api/
    axiosInstance.js  # 공통 Axios 인스턴스
    authApi.js        # 인증 API 요청 함수
    authSession.js    # 401 처리 및 동시 갱신 요청 공유
    datasetApi.js     # 교수자 데이터셋 API 요청 함수
    missionApi.js     # 교수자 미션 API 요청 함수
    README.md         # 기능별 API 파일 작성 기준
  hooks/
    useAuthApi.js     # 인증 React Query 훅
    useDatasets.js    # 데이터셋 조회·변경 및 캐시 갱신
    useMissions.js    # 미션 조회·변경 및 활성 데이터셋 조회
    README.md         # 기능별 React Query 훅 작성 기준
  lib/
    queryClient.js    # 공통 QueryClient
  main.jsx           # QueryClientProvider 적용
```

요청 함수는 `src/api/`에, React Query 훅은 `src/hooks/`에 기능별 파일로 분리한다.
페이지는 훅을 호출하고, 훅은 API 함수를 호출한다.

Axios는 환경변수 기반 주소, 30초 타임아웃, JSON 응답 수신 헤더를 공통으로 설정한다.
응답과 오류는 Axios 형식을 유지하며, 데이터 반환과 오류 표시는 기능별로 처리한다.
파일 업로드를 지원하도록 공통 `Content-Type`은 고정하지 않는다.
`withCredentials: true`로 HttpOnly `access_token`, `refresh_token` 쿠키를 전송한다.
HTTP IP로 운영할 경우 백엔드의 두 인증 쿠키를 `Secure=False`로 설정해야 한다.
동일한 IP의 포트만 다른 구성은 `SameSite=Strict`를 유지할 수 있다.
포트가 다르면 CORS에서 정확한 프론트 Origin과 credentials 허용도 필요하다.
현재 백엔드는 HTTP 요청에서 `Secure` 없이 두 인증 쿠키를 발급한다.

### 인증 흐름

- 세 로그인 페이지가 같은 `/auth/login`을 호출한다. 요청에는 역할을 보내지 않는다.
- 응답 역할이 페이지와 다르면 서버 로그아웃 처리한다. 로그인 실패는 상세 사유 없이 동일한 토스트로 안내한다.
- 로그인 성공 후 `/auth/me`로 쿠키 인증까지 확인한 뒤 화면을 이동한다.
- 앱 시작 시 `/auth/me`로 로그인 상태를 복원한다. 저장소의 이전 목업 로그인 값은 신뢰하지 않는다.
- 보호 API의 401은 `/auth/refresh` 후 한 번 재요청한다. 동시 401은 하나의 갱신 요청을 공유한다.
- 갱신 인증 실패 시 세션과 서버 데이터 캐시를 비우고 로그인 화면으로 전환한다.
- `/auth/logout` 성공 시 세션과 캐시를 비운다. 네트워크 오류 시에는 실패를 안내한다.
- 토큰은 JS 저장소에 보관하지 않는다. 학번·아이디 표시에 필요한 로그인 ID만 탭 저장소에 보관한다.

`/auth/me`는 이름·역할만 제공하므로 서버 사용자 ID는 아직 사용할 수 없다.
이름·비밀번호 변경 API도 없어 기존 목업 계정을 수정하는 대신 미지원 안내를 표시한다.

검증: `npm run test:auth`, `npm run build`.

### 교수자 데이터셋

`/professor/missions/datasets`에서 `/professor/datasets` API를 사용한다.
등록·수정은 원본 파일과 기본 정보를 `multipart/form-data`로 전송한다.
현재 수정 API는 파일을 필수로 받으므로 수정 시 파일 재선택이 필요하다.
상세 응답은 이름·출처·설명·파일명·파일 크기를 제공한다.
미리보기·다운로드·사용 미션 조회 API가 없어 상세 화면은 제공되는 기본 정보만 표시한다.
변경 성공 시 React Query 캐시를 갱신하며 삭제 항목은 목록 캐시에서도 즉시 제거한다.

### 교수자 미션

미션 목록·등록·상세·수정·삭제·공개 상태 전환은 `/professor/missions` API를 사용한다.
기존 공개·비공개는 서버의 `is_active`에 대응한다.
미션명·실습 배경·목표·데이터셋 선택을 `name`, `description`, `goals`, `dataset_ids`로 전송한다.
선택 목록은 `/professor/missions/datasets`의 활성 데이터셋을 사용한다.
수정 화면에서는 기존에 연결된 비활성 데이터셋도 표시하며 최종 변경 가능 여부는 서버가 판단한다.
미션 안의 데이터셋 등록 창은 등록 후 활성화하고 선택 목록에 반영한다.
등록 후 활성화만 실패하면 등록된 항목을 유지하고 오류를 안내한다.
실습 현황 조회 API는 제공되지 않아 해당 탭에 준비 중 안내를 표시한다.

QueryClient의 `staleTime`은 1분이며 창 포커스 시 자동 재조회와 실패 시 자동 재시도는 끈다.
개별 훅에서 필요한 옵션을 재정의할 수 있다.

## Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
