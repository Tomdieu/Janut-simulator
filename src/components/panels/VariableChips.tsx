import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Scene } from '../../types/flow';
import { isValidVariableName } from '../../engine/expression';

export interface AvailableVariableInfo {
  name: string;
  source: 'scene' | 'input' | 'loop' | 'assigned';
  type?: 'number' | 'string' | 'boolean' | 'object';
}

export function collectAvailableVariables(scene: Scene): AvailableVariableInfo[] {
  const map = new Map<string, AvailableVariableInfo>();

  (scene.variables || []).forEach((v) => {
    const name = (v.name || '').trim();
    if (name && isValidVariableName(name) && !map.has(name)) {
      map.set(name, { name, source: 'scene', type: v.type });
    }
  });

  scene.nodes.forEach((n) => {
    if (n.type === 'input_output' && Array.isArray(n.declaredVariables)) {
      n.declaredVariables.forEach((v) => {
        const name = (v.name || '').trim();
        if (name && isValidVariableName(name) && !map.has(name)) {
          map.set(name, { name, source: 'input', type: v.type });
        }
      });
    }
    if (n.type === 'loop') {
      const lv = (n.loopVariable || '').trim();
      if (lv && isValidVariableName(lv) && !map.has(lv)) {
        map.set(lv, { name: lv, source: 'loop', type: 'number' });
      }
    }
    if (n.type === 'http_request') {
      const rv = ((n as any).request?.responseVariable || 'response').trim();
      if (rv && isValidVariableName(rv) && !map.has(rv)) {
        map.set(rv, { name: rv, source: 'assigned', type: 'object' });
      }
    }
    (n.assignments || []).forEach((a) => {
      const raw = (a.target || '').trim();
      if (!raw) return;
      const isVar = raw.startsWith('vars.') || !raw.replace(/^state\./, '').includes('.');
      if (!isVar) return;
      const name = raw.startsWith('vars.') ? raw.slice(5).trim() : raw;
      if (name && isValidVariableName(name) && !map.has(name)) {
        map.set(name, { name, source: 'assigned' });
      }
    });
  });

  return Array.from(map.values());
}

interface VariableChipsProps {
  variables: AvailableVariableInfo[];
  label?: string;
}

export const VariableChips: React.FC<VariableChipsProps> = ({
  variables,
  label = 'Available variables',
}) => {
  const [copied, setCopied] = useState<string | null>(null);

  if (variables.length === 0) return null;

  const handleCopy = (name: string) => {
    void navigator.clipboard?.writeText(name).catch(() => {});
    setCopied(name);
    setTimeout(() => setCopied((prev) => (prev === name ? null : prev)), 1200);
  };

  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-medium text-muted">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {variables.map((v) => (
          <button
            key={v.name}
            type="button"
            onClick={() => handleCopy(v.name)}
            title={`Click to copy "${v.name}" (${v.source}${v.type ? ` · ${v.type}` : ''})`}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-line bg-subtle hover:border-line-strong hover:bg-inset text-[11px] font-mono text-ink transition-colors"
          >
            <span>{v.name}</span>
            {copied === v.name && <Check className="w-2.5 h-2.5 text-ok" />}
          </button>
        ))}
      </div>
    </div>
  );
};
