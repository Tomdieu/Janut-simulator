import React from 'react';

/**
 * Textarea that edits a JSON value. Keeps half-typed text until it parses,
 * so users can type `{"a":` without the field resetting on every key.
 */
export const JsonFieldInput: React.FC<{
  value: unknown;
  disabled?: boolean;
  rows?: number;
  onChange: (value: unknown) => void;
}> = ({ value, disabled, rows = 5, onChange }) => {
  const pretty = (val: unknown) => JSON.stringify(val ?? {}, null, 2);
  const [text, setText] = React.useState(() => pretty(value));
  const [error, setError] = React.useState<string | null>(null);
  const lastSaved = React.useRef(JSON.stringify(value ?? {}));

  React.useEffect(() => {
    const serialized = JSON.stringify(value ?? {});
    if (serialized === lastSaved.current) return;
    lastSaved.current = serialized;
    setText(pretty(value));
    setError(null);
  }, [value]);

  return (
    <div className="space-y-1">
      <textarea
        value={text}
        onChange={(e) => {
          const next = e.target.value;
          setText(next);
          try {
            const parsed = JSON.parse(next);
            lastSaved.current = JSON.stringify(parsed);
            setError(null);
            onChange(parsed);
          } catch {
            setError('Invalid JSON');
          }
        }}
        disabled={disabled}
        spellCheck={false}
        rows={rows}
        placeholder='{ "key": "value" }'
        className="ds-input ds-input-mono w-full text-[11.5px] leading-snug py-1.5"
      />
      {error && <p className="text-[10.5px] text-danger">{error}</p>}
    </div>
  );
};
