import { LoaderCircle } from 'lucide-react';
import { getApiErrorMessage } from '../../../api/getApiErrorMessage';
import { secondaryButtonClass } from '../../../components/buttons/buttonStyles';

export default function MissionQueryState({ query, label = '미션' }) {
  return (
    <div role="status" className="space-y-4 py-12 text-center text-sm text-muted">
      {query.isPending ? (
        <>
          <LoaderCircle
            size={24}
            aria-hidden="true"
            className="mx-auto animate-spin text-primary"
          />
          <p>{label}을 불러오고 있습니다.</p>
        </>
      ) : (
        <>
          <p>{getApiErrorMessage(query.error, `${label}을 불러오지 못했습니다.`)}</p>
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
    </div>
  );
}
