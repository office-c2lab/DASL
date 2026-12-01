import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';

export default function HomePage() {
  const role = useAuthStore(state => state.role);
  return (
    <div className="flex min-h-96 flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-4xl font-bold text-primary">DASL</h1>
      <p className="text-muted">데이터 보안활용 분석·실습플랫폼</p>
      <Link
        to={`/${role}/login`}
        className="mt-4 rounded-lg bg-primary px-6 py-3 font-semibold text-surface hover:bg-deep-blue hover:text-surface"
      >
        로그인
      </Link>
      <Link to="/color" className="mt-4 inline-flex items-center gap-2 font-semibold">
        컬러 가이드 보기 <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
