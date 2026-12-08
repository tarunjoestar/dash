import React from 'react';
import { COPY } from '../data/i18n';
import { RoutePage, StudioMode } from '../types/studio';

interface TopbarProps {
  mode: StudioMode;
  page: RoutePage;
  sourceKind: 'still' | 'video';
  sourceCredit: string;
  onNavigate: (page: RoutePage, mode?: StudioMode) => void;
  onPickSource: () => void;
  onOpenShare: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  mode,
  page,
  sourceKind,
  sourceCredit,
  onNavigate,
  onPickSource,
  onOpenShare,
}) => {
  return (
    <header className="topbar">
      <div className="brand-block">
        <a
          href={import.meta.env.BASE_URL}
          className="brand-wordmark"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('studio', mode);
          }}
        >
          DASH
        </a>
        <div className="brand-sub">
          <span>{COPY.madeBy}</span>
          <a
            href={`${import.meta.env.BASE_URL}case-study`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('case-study');
            }}
          >
            Tarun ↗
          </a>
        </div>
      </div>

      <div className="topbar-readout">
        <span className="pulse-dot" />
        <span>{sourceKind === 'video' ? 'VIDEO SOURCE' : 'STILL SOURCE'}</span>
        <strong>{sourceCredit}</strong>
      </div>

      <div className="header-actions">
        <div className="mode-switch" role="group" aria-label="Studio Mode">
          <button
            type="button"
            className={page === 'studio' && mode === 'easy' ? 'is-active' : ''}
            onClick={() => onNavigate('studio', 'easy')}
          >
            EASY
          </button>
          <button
            type="button"
            className={page === 'studio' && mode === 'pro' ? 'is-active' : ''}
            onClick={() => onNavigate('studio', 'pro')}
          >
            PRO
          </button>
        </div>

        <a
          href={`${import.meta.env.BASE_URL}manual`}
          className="hdr-btn"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('manual');
          }}
        >
          {COPY.manual}
        </a>

        {page === 'studio' && mode === 'pro' && (
          <>
            <button type="button" className="hdr-btn" onClick={onPickSource}>
              {COPY.addSource}
            </button>
            <button type="button" className="hdr-btn hdr-btn-primary" onClick={onOpenShare}>
              {COPY.saveAndShare}
            </button>
          </>
        )}
      </div>
    </header>
  );
};
