import { LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '../../../../api/getApiErrorMessage';
import { secondaryButtonClass } from '../../../../components/buttons/buttonStyles';

export default function StudentMissionQueryState({
  query,
  back = false,
  loadingMessage = '실습 정보를 불러오고 있습니다.',
}) {
  return (
    <div role="status" className="space-y-4 p-8 text-center text-sm text-muted">
      {query.isPending ? (
        <>
          <LoaderCircle
            size={24}
            aria-hidden="true"
            className="mx-auto animate-spin text-primary"
          />
          <p>{loadingMessage}</p>
        </>
      ) : (
        <>
          <p>{getApiErrorMessage(query.error, '실습 정보를 불러오지 못했습니다.')}</p>
          <button
            type="button"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
            className={secondaryButtonClass}
          >
            다시 시도
          </button>
        </>
      )}
      {back && (
        <Link to="/student/missions" className={secondaryButtonClass}>
          실습 미션 목록
        </Link>
      )}
    </div>
  );
}
