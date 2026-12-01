import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">페이지를 찾을 수 없습니다.</h1>
      <Link to="/" className="inline-flex items-center gap-2">
        홈으로 이동 <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
