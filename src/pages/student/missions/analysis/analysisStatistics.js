import { isMissingValue } from '../preprocessing/missionPreprocessing.js';
import { parseProfilingNumber } from '../../../../services/profiling/profilingTypes.js';
import { SUPPRESSED_ANALYSIS_CELL } from './analysisPrivacy.js';
const numeric = type => ['integer', 'real'].includes(type);

export const analysisAggregateOptions = [
  { value: 'sum', label: '합계 (SUM)' },
  { value: 'count', label: '개수 (COUNT)' },
  { value: 'countDistinct', label: '고유값 개수 (COUNT DISTINCT)' },
  { value: 'avg', label: '평균 (AVG)' },
  { value: 'min', label: '최솟값 (MIN)' },
  { value: 'max', label: '최댓값 (MAX)' },
];
export function getAnalysisBasicStatistics(result) {
  return result.columns.map((column, index) => {
    const values = result.rows.map(row => row[index]);
    const present = values.filter(
      value => !isMissingValue(value) && value !== SUPPRESSED_ANALYSIS_CELL
    );
    const numbers = present.map(parseProfilingNumber);
    const isNumeric =
      numbers.length > 0 &&
      !numbers.includes(null) &&
      (result.columnTypes
        ? numeric(result.columnTypes[column])
        : present.every(value => typeof value === 'number'));
    return {
      column,
      count: present.length,
      missing: values.filter(isMissingValue).length,
      suppressed: values.filter(value => value === SUPPRESSED_ANALYSIS_CELL).length,
      min: isNumeric ? numbers.reduce((min, value) => Math.min(min, value), Infinity) : null,
      max: isNumeric ? numbers.reduce((max, value) => Math.max(max, value), -Infinity) : null,
      mean: isNumeric ? numbers.reduce((sum, value) => sum + value / numbers.length, 0) : null,
    };
  });
}
