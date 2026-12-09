import { useEffect, useState } from 'react';

export default function EditableCell({
  value,
  onCommit,
  label,
  type = 'text',
  min,
  max,
  allowAbsent = false,
  className = '',
  placeholder = '',
}) {
  const [draft, setDraft] = useState(value ?? '');
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setDraft(value ?? '');
  }, [value]);

  function commit() {
    setInvalid(false);
    if (type === 'date') {
      onCommit(draft || '');
      return;
    }
    if (type === 'number' || max !== undefined) {
      const text = String(draft).trim();
      if (!text) {
        onCommit(null);
        return;
      }
      if (allowAbsent && text.toUpperCase() === 'AB') {
        onCommit('AB');
        setDraft('AB');
        return;
      }
      const number = Number(text);
      if (!Number.isFinite(number) || (min !== undefined && number < min) || (max !== undefined && number > max)) {
        setInvalid(true);
        return;
      }
      onCommit(number);
      setDraft(number);
      return;
    }
    onCommit(String(draft));
  }

  function onKeyDown(event) {
    if (event.key === 'Enter') {
      commit();
      event.currentTarget.blur();
    }
    if (event.key === 'Escape') {
      setDraft(value ?? '');
      setInvalid(false);
      event.currentTarget.blur();
    }
  }

  return (
    <input
      aria-label={label}
      aria-invalid={invalid}
      className={`cell-input ${max !== undefined ? 'score-input' : ''} ${invalid ? 'cell-invalid' : ''} ${className}`.trim()}
      type={type === 'date' ? 'date' : type === 'number' && !allowAbsent ? 'number' : 'text'}
      inputMode={type === 'number' || max !== undefined ? 'decimal' : undefined}
      min={type === 'number' ? min : undefined}
      max={type === 'number' ? max : undefined}
      step={type === 'number' ? 'any' : undefined}
      value={draft}
      placeholder={placeholder}
      onChange={(event) => {
        setDraft(event.target.value);
        setInvalid(false);
      }}
      onBlur={commit}
      onKeyDown={onKeyDown}
      title={invalid ? `મર્યાદા ${min ?? 0} થી ${max} સુધી` : undefined}
    />
  );
}
