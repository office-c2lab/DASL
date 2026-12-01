import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, House } from 'lucide-react';
import notFoundImage from '../../assets/images/404.png';

export default function NotFoundPage() {
  const navigate = useNavigate();

  function goBack() {
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate('/', { replace: true });
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface px-6 py-10 text-center">
      <div className="flex w-full max-w-3xl flex-col items-center">
        <div
          className="relative aspect-12/7 w-full max-w-[480px] overflow-hidden"
          aria-hidden="true"
        >
          <img
            src={notFoundImage}
            alt=""
            width={1672}
            height={941}
            className="absolute top-[54%] left-1/2 w-[200%] max-w-none -translate-x-1/2 -translate-y-1/2"
          />
        </div>
        <h1 className="mt-8 font-bold tracking-tight text-text">
          <span className="block text-6xl leading-none sm:text-7xl">404</span>
          <span className="mt-3 block text-lg leading-snug break-keep sm:text-2xl">
            페이지를 찾을 수 없습니다
          </span>
        </h1>
        <p className="mt-5 text-sm leading-relaxed break-keep text-muted">
          요청하신 페이지가 존재하지 않거나, 주소가 변경되었을 수 있어요.
        </p>
        <div className="mt-9 flex w-full max-w-md flex-col justify-center gap-4 sm:flex-row">
          <Link
            to="/"
            className="inline-flex min-h-14 flex-1 items-center justify-center gap-3 rounded-xl bg-primary px-6 py-3 text-base font-semibold text-surface transition-colors hover:bg-deep-blue hover:text-surface"
          >
            <House size={22} aria-hidden="true" />
            홈으로 가기
          </Link>
          <button
            type="button"
            onClick={goBack}
            className="inline-flex min-h-14 flex-1 cursor-pointer items-center justify-center gap-3 rounded-xl border border-border bg-surface px-6 py-3 text-base font-semibold text-text transition-colors hover:bg-soft-blue"
          >
            <ArrowLeft size={22} aria-hidden="true" />
            이전 페이지
          </button>
        </div>
      </div>
    </main>
  );
}
