import React from 'react';

interface SectionProps {
  title: string;
  meta: string;
  metaActive?: boolean;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export const AccordionSection: React.FC<SectionProps> = ({
  title,
  meta,
  metaActive,
  open,
  onToggle,
  children,
}) => (
  <div className="panel-section">
    <button type="button" className="section-header" onClick={onToggle} aria-expanded={open}>
      <span className="section-title">{title}</span>
      <span className={`section-meta ${metaActive ? 'is-on' : ''}`}>
        <span>{meta}</span>
        <span>{open ? '−' : '+'}</span>
      </span>
    </button>
    {open && <div className="section-body">{children}</div>}
  </div>
);

interface ToggleRowProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

export const ToggleRow: React.FC<ToggleRowProps> = ({ label, hint, checked, onChange }) => (
  <button
    type="button"
    className={`toggle-row ${checked ? 'is-active' : ''}`}
    onClick={() => onChange(!checked)}
    aria-pressed={checked}
  >
    <div className="toggle-row-left">
      <span className="toggle-box">{checked ? '■' : ''}</span>
      <div>
        <div className="toggle-label">{label}</div>
        {hint && <div className="toggle-hint">{hint}</div>}
      </div>
    </div>
    <span className="toggle-state">{checked ? 'ON' : 'OFF'}</span>
  </button>
);

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  decimals?: number;
  onChange: (val: number) => void;
}

export const SliderControl: React.FC<SliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  decimals = 0,
  onChange,
}) => {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min || 1)) * 100));
  return (
    <div className="slider-row">
      <div className="slider-head">
        <span className="slider-label">{label}</span>
        <div className="slider-num-wrap">
          <input
            type="number"
            className="slider-num"
            value={Number(value.toFixed(decimals))}
            min={min}
            max={max}
            step={step}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (!Number.isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
            }}
          />
          {unit && <span className="slider-unit">{unit}</span>}
        </div>
      </div>
      <input
        type="range"
        className="studio-range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--range-progress': `${pct}%` } as React.CSSProperties}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
};

interface SelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
}

export const SelectControl: React.FC<SelectProps> = ({ label, value, options, onChange }) => (
  <div className="field-group">
    <span className="field-label">{label}</span>
    <select className="studio-select" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);
