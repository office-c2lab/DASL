import { useState } from 'react';

// HEX values are read from the theme so this page always reflects the actual UI palette.
const brandColors = [
  { token: 'primary', name: 'Primary Blue', usage: '로고, 주요 버튼, 활성 메뉴', lightText: true },
  { token: 'deep-blue', name: 'Deep Blue', usage: '버튼 Hover, 강조', lightText: true },
  { token: 'light-blue', name: 'Light Blue', usage: '그래프, 보조 요소' },
  { token: 'navy', name: 'Dark Navy', usage: '브랜드 배경, 다크 테마', lightText: true },
  { token: 'soft-blue', name: 'Soft Blue', usage: '선택 영역, 활성 메뉴 배경' },
];

const uiColors = [
  { token: 'background', name: '전체 배경' },
  { token: 'surface', name: '카드 및 콘텐츠 배경' },
  { token: 'text', name: '기본 텍스트' },
  { token: 'muted', name: '보조 텍스트' },
  { token: 'disabled', name: '비활성 텍스트' },
  { token: 'border', name: '테두리 및 구분선' },
];

function getHex(token) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(`--color-${token}`)
    .trim()
    .toUpperCase();
}

function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="8" y="3" width="13" height="13" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M16 16v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3h2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export default function ColorPage() {
  const [message, setMessage] = useState('');

  async function copyColor(color) {
    const hex = getHex(color.token);
    try {
      await navigator.clipboard.writeText(hex);
      setMessage(`${color.name} ${hex} 복사 완료`);
    } catch {
      setMessage(`복사할 수 없습니다. 색상 코드를 직접 선택해 주세요: ${hex}`);
    }
  }

  return (
    <div className="space-y-12">
      <div>
        <p className="mb-3 text-sm font-semibold tracking-widest text-primary">DASL DESIGN GUIDE</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">컬러 & 브랜드 가이드</h1>
        <p className="mt-4 text-muted">DASL의 공식 컬러, 로고와 심볼을 한곳에서 확인하세요.</p>
        <p role="status" aria-live="polite" className="mt-3 min-h-6 text-sm text-deep-blue">
          {message || '색상 카드나 복사 버튼을 누르면 HEX 코드를 복사할 수 있어요.'}
        </p>
      </div>

      <section aria-labelledby="brand-title">
        <h2 id="brand-title" className="mb-5 text-xl font-bold">
          01. 브랜드 컬러
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {brandColors.map(color => (
            <button
              key={color.token}
              type="button"
              onClick={() => copyColor(color)}
              aria-label={`${color.name} HEX 코드 복사`}
              style={{ backgroundColor: `var(--color-${color.token})` }}
              className={`flex min-h-44 cursor-pointer flex-col justify-between rounded-2xl border border-border p-6 text-left ${color.lightText ? 'text-surface' : 'text-text'}`}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-lg font-bold">{color.name}</span>
                <CopyIcon />
              </div>
              <div>
                <p className="font-mono text-sm">{getHex(color.token)}</p>
                <p className="mt-2 text-sm">{color.usage}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="logo-title">
        <h2 id="logo-title" className="mb-5 text-xl font-bold">
          03. 로고 & 심볼
        </h2>
        <div className="grid gap-6 sm:grid-cols-2">
          {[
            {
              name: 'DASL 로고',
              file: '/logo.png',
              usage: '헤더와 브랜드를 소개하는 영역에 사용합니다.',
              imageClass: 'w-full max-w-sm',
            },
            {
              name: 'DASL 심볼',
              file: '/simbol.png',
              usage: '파비콘과 작은 브랜드 표시 영역에 사용합니다.',
              imageClass: 'h-36 w-36',
            },
          ].map(asset => (
            <figure
              key={asset.file}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="flex h-56 items-center justify-center border-b border-border p-8">
                <img
                  src={asset.file}
                  alt={asset.name}
                  loading="lazy"
                  className={`object-contain ${asset.imageClass}`}
                />
              </div>
              <figcaption className="space-y-3 p-6">
                <h3 className="text-lg font-bold">{asset.name}</h3>
                <p className="text-sm text-muted">{asset.usage}</p>
                <div className="flex items-center justify-between gap-4 text-sm">
                  <code className="text-muted">{asset.file}</code>
                  <a href={asset.file} download className="font-semibold">
                    PNG 다운로드 ↓
                  </a>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">
          원본의 비율과 색상을 유지하고, 여백을 확보해 사용합니다.
        </p>
      </section>

      <section aria-labelledby="ui-title">
        <h2 id="ui-title" className="mb-5 text-xl font-bold">
          02. 기본 UI 컬러
        </h2>
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {uiColors.map(color => (
            <div key={color.token} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
              <span
                aria-hidden="true"
                className="h-10 w-10 shrink-0 rounded-xl border border-border"
                style={{ backgroundColor: `var(--color-${color.token})` }}
              />
              <span className="flex-1 font-medium">{color.name}</span>
              <code className="text-sm text-muted">{getHex(color.token)}</code>
              <button
                type="button"
                onClick={() => copyColor(color)}
                aria-label={`${color.name} HEX 코드 복사`}
                className="cursor-pointer rounded-lg p-3 text-muted hover:bg-soft-blue hover:text-primary"
              >
                <CopyIcon />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
