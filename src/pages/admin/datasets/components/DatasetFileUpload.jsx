import { useEffect, useId, useRef, useState } from 'react';
import { FileCheck2, Table2, X } from 'lucide-react';
import { toast } from 'sonner';
import { readDatasetFile } from '../datasetFile';
import { formatFileSize } from '../datasetData';

export default function DatasetFileUpload({
  value,
  onChange,
  onBusyChange,
  disabled = false,
  label = '데이터 파일',
}) {
  const id = useId();
  const inputRef = useRef(null);
  const requestRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);

  useEffect(
    () => () => {
      requestRef.current += 1;
    },
    []
  );

  async function selectFile(file) {
    const request = ++requestRef.current;
    onChange(null);
    if (!file) {
      setReading(false);
      onBusyChange?.(false);
      return;
    }
    setReading(true);
    onBusyChange?.(true);
    try {
      const data = await readDatasetFile(file);
      if (request === requestRef.current) onChange(data);
    } catch (error) {
      if (request === requestRef.current) {
        inputRef.current.value = '';
        toast.error(error.message || '파일을 읽을 수 없습니다.');
      }
    } finally {
      if (request === requestRef.current) {
        setReading(false);
        onBusyChange?.(false);
      }
    }
  }

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}{' '}
        <span className="text-error" aria-hidden="true">
          *
        </span>
      </label>
      <div
        onDragOver={event => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
        }}
        onDrop={event => {
          event.preventDefault();
          setDragging(false);
          if (disabled) return;
          if (event.dataTransfer.files.length !== 1) {
            toast.error('파일은 한 개씩 선택해 주세요.');
            return;
          }
          const file = event.dataTransfer.files[0];
          const transfer = new DataTransfer();
          transfer.items.add(file);
          inputRef.current.files = transfer.files;
          selectFile(file);
        }}
        className={`relative flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${dragging ? 'border-primary bg-soft-blue' : 'border-disabled bg-surface'} ${disabled ? 'opacity-60' : ''}`}
      >
        <input
          ref={inputRef}
          id={id}
          name="file"
          type="file"
          aria-required="true"
          accept=".csv,.xlsx,.xls"
          disabled={disabled}
          onChange={event => selectFile(event.target.files[0])}
          className="sr-only"
        />
        {value ? (
          <FileCheck2 size={26} className="mb-3 text-primary" aria-hidden="true" />
        ) : (
          <Table2 size={26} className="mb-3 text-primary" aria-hidden="true" />
        )}
        <p role="status" className="max-w-full break-all text-sm font-medium text-text">
          {reading
            ? '파일을 검증하고 있습니다.'
            : value
              ? value.fileName
              : '파일을 선택하거나 끌어다 놓으세요.'}
        </p>
        <p className="mt-2 text-xs text-muted">
          {value
            ? `${formatFileSize(value.fileSize)} · ${value.fileFormat} · ${value.rowCount.toLocaleString('ko-KR')}행 · ${value.columnCount}열`
            : 'CSV, XLSX, XLS · 최대 20MB'}
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={disabled || reading}
            onClick={() => inputRef.current.click()}
            className="h-9 cursor-pointer rounded-lg border border-border bg-surface px-3 text-sm text-text hover:bg-background disabled:cursor-not-allowed"
          >
            {value ? '파일 변경' : '파일 선택'}
          </button>
          {value && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                inputRef.current.value = '';
                selectFile(null);
              }}
              aria-label="선택한 파일 제거"
              className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
