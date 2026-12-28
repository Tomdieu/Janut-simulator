import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  HttpAuthMode,
  HttpBodyMode,
  HttpKeyValue,
  HttpMethod,
  HttpRequestConfig,
  HttpRequestNode,
  HttpResponseFormat,
} from '../../types/flow';
import {
  MAX_HTTP_TIMEOUT_MS,
  MIN_HTTP_TIMEOUT_MS,
  redactText,
} from '../../engine/httpRequest';
import { hasHttpCredential, setHttpCredential } from '../../lib/credentials';

/** Just the fields the panel reads from the latest run of this node. */
interface HttpLastExecution {
  issues?: Array<{ message: string }>;
  variables?: Record<string, any>;
}

interface HttpRequestPanelProps {
  node: HttpRequestNode;
  canModify: boolean;
  lastExecution?: HttpLastExecution;
  onChange: (next: HttpRequestConfig) => void;
}

const METHOD_OPTIONS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

const KeyValueRows: React.FC<{
  label: string;
  rows: HttpKeyValue[];
  canModify: boolean;
  keyPlaceholder: string;
  valuePlaceholder: string;
  onChange: (rows: HttpKeyValue[]) => void;
}> = ({ label, rows, canModify, keyPlaceholder, valuePlaceholder, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between">
      <label className="ds-label !mb-0">{label}</label>
      {canModify && (
        <button
          type="button"
          onClick={() => onChange([...rows, { id: `kv-${Date.now()}-${rows.length}`, key: '', value: '' }])}
          className="ds-btn ds-btn-sm"
        >
          <Plus className="w-3 h-3" />
          <span>Add</span>
        </button>
      )}
    </div>
    {rows.length === 0 ? (
      <p className="text-[11px] text-muted leading-snug">None.</p>
    ) : (
      rows.map((row, index) => (
        <div key={row.id || index} className="flex items-center gap-1.5">
          <input
            type="text"
            placeholder={keyPlaceholder}
            value={row.key}
            onChange={(e) => {
              const next = [...rows];
              next[index] = { ...next[index], key: e.target.value };
              onChange(next);
            }}
            disabled={!canModify}
            className="ds-input ds-input-mono w-[38%] h-8 text-[11.5px]"
          />
          <input
            type="text"
            placeholder={valuePlaceholder}
            value={row.value}
            onChange={(e) => {
              const next = [...rows];
              next[index] = { ...next[index], value: e.target.value };
              onChange(next);
            }}
            disabled={!canModify}
            className="ds-input ds-input-mono flex-1 min-w-0 h-8 text-[11.5px]"
          />
          {canModify && (
            <button
              type="button"
              aria-label={`Remove ${label} row`}
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
              className="ds-icon-btn w-7 h-7 shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ))
    )}
  </div>
);

const CredentialField: React.FC<{
  credentialRef: string;
  canModify: boolean;
  onChangeRef: (ref: string) => void;
}> = ({ credentialRef, canModify, onChangeRef }) => {
  const [secret, setSecret] = React.useState('');
  const stored = credentialRef ? hasHttpCredential(credentialRef) : false;

  return (
    <div className="space-y-1.5 rounded-md border border-line bg-subtle/60 p-2.5">
      <label className="ds-label !mb-0">Credential reference</label>
      <input
        type="text"
        placeholder="stripe_key"
        value={credentialRef}
        onChange={(e) => onChangeRef(e.target.value)}
        disabled={!canModify}
        className="ds-input ds-input-mono h-8"
      />
      <label className="ds-label !mb-0">Secret value</label>
      <div className="flex items-center gap-1.5">
        <input
          type="password"
          placeholder={stored ? 'Saved in this browser' : 'Paste secret'}
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          disabled={!canModify || !credentialRef}
          className="ds-input ds-input-mono flex-1 min-w-0 h-8"
          autoComplete="off"
        />
        <button
          type="button"
          disabled={!canModify || !credentialRef || !secret}
          onClick={() => {
            setHttpCredential(credentialRef, secret);
            setSecret('');
          }}
          className="ds-btn ds-btn-sm shrink-0"
        >
          Save
        </button>
      </div>
      <p className="text-[10.5px] text-muted leading-snug">
        The secret stays in this browser tab and is never saved in the scene, a share link or a log.
        {credentialRef && !stored ? ' No secret is stored for this reference yet.' : ''}
      </p>
    </div>
  );
};

export const HttpRequestPanel: React.FC<HttpRequestPanelProps> = ({
  node,
  canModify,
  lastExecution,
  onChange,
}) => {
  const config = node.request;
  const [bodyDraft, setBodyDraft] = React.useState(config.body || '');

  React.useEffect(() => {
    setBodyDraft(config.body || '');
  }, [config.body]);

  const patch = (fields: Partial<HttpRequestConfig>) => onChange({ ...config, ...fields });

  const responseVar = config.responseVariable || 'response';
  const lastResponse = lastExecution?.variables?.[responseVar] as Record<string, any> | undefined;
  const lastBody = lastResponse?.body;
  const lastBodyText =
    typeof lastBody === 'string'
      ? lastBody
      : lastBody !== undefined
      ? JSON.stringify(lastBody, null, 2)
      : '';

  return (
    <div className="space-y-3 pt-4 border-t border-line">
      <div className="ds-eyebrow">HTTP request</div>

      <div className="flex items-center gap-1.5">
        <select
          value={config.method}
          onChange={(e) => patch({ method: e.target.value as HttpMethod })}
          disabled={!canModify}
          className="ds-select w-[92px] shrink-0 h-8 text-[11.5px]"
        >
          {METHOD_OPTIONS.map((method) => (
            <option key={method} value={method}>
              {method}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="https://api.example.com/items/{{itemId}}"
          value={config.url}
          onChange={(e) => patch({ url: e.target.value })}
          disabled={!canModify}
          className="ds-input ds-input-mono flex-1 min-w-0 h-8 text-[11.5px]"
        />
      </div>
      <p className="text-[10.5px] text-muted leading-snug">
        Use <code>{'{{name}}'}</code> in the URL, headers, query and body to insert variables or store fields.
      </p>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="ds-label">Timeout (ms)</label>
          <input
            type="number"
            min={MIN_HTTP_TIMEOUT_MS}
            max={MAX_HTTP_TIMEOUT_MS}
            step={500}
            value={config.timeoutMs}
            onChange={(e) => patch({ timeoutMs: Number(e.target.value) })}
            disabled={!canModify}
            className="ds-input ds-input-mono h-8"
          />
        </div>
        <div>
          <label className="ds-label">Response format</label>
          <select
            value={config.responseFormat}
            onChange={(e) => patch({ responseFormat: e.target.value as HttpResponseFormat })}
            disabled={!canModify}
            className="ds-select h-8 text-[11.5px]"
          >
            <option value="auto">Auto</option>
            <option value="json">JSON</option>
            <option value="text">Text</option>
          </select>
        </div>
      </div>

      <div>
        <label className="ds-label">Response variable</label>
        <input
          type="text"
          placeholder="response"
          value={config.responseVariable}
          onChange={(e) => patch({ responseVariable: e.target.value })}
          disabled={!canModify}
          className="ds-input ds-input-mono h-8"
        />
        <p className="text-[10.5px] text-muted mt-1 leading-snug">
          Later nodes read <code>{`${responseVar}.status`}</code>, <code>{`${responseVar}.ok`}</code> and{' '}
          <code>{`${responseVar}.body`}</code>.
        </p>
      </div>

      <label className="flex items-center gap-2 text-[11.5px] text-ink">
        <input
          type="checkbox"
          checked={Boolean(config.failOnHttpError)}
          onChange={(e) => patch({ failOnHttpError: e.target.checked })}
          disabled={!canModify}
        />
        Fail the step on status 400 and above
      </label>

      <KeyValueRows
        label="Headers"
        rows={config.headers}
        canModify={canModify}
        keyPlaceholder="Content-Type"
        valuePlaceholder="application/json"
        onChange={(rows) => patch({ headers: rows })}
      />

      <KeyValueRows
        label="Query parameters"
        rows={config.queryParams}
        canModify={canModify}
        keyPlaceholder="page"
        valuePlaceholder="1"
        onChange={(rows) => patch({ queryParams: rows })}
      />

      <div className="space-y-1.5">
        <label className="ds-label !mb-0">Body</label>
        <select
          value={config.bodyMode}
          onChange={(e) => patch({ bodyMode: e.target.value as HttpBodyMode })}
          disabled={!canModify}
          className="ds-select h-8 text-[11.5px]"
        >
          <option value="none">No body</option>
          <option value="json">JSON</option>
          <option value="text">Text</option>
          <option value="form">Form (urlencoded)</option>
        </select>
        {config.bodyMode !== 'none' && (
          <textarea
            rows={4}
            value={bodyDraft}
            onChange={(e) => {
              setBodyDraft(e.target.value);
              patch({ body: e.target.value });
            }}
            disabled={!canModify}
            spellCheck={false}
            placeholder='{ "amount": {{orderAmount}} }'
            className="ds-input ds-input-mono w-full text-[11.5px] leading-snug py-1.5"
          />
        )}
      </div>

      <div className="space-y-1.5">
        <label className="ds-label !mb-0">Authentication</label>
        <select
          value={config.auth.mode}
          onChange={(e) =>
            patch({ auth: { ...config.auth, mode: e.target.value as HttpAuthMode } })
          }
          disabled={!canModify}
          className="ds-select h-8 text-[11.5px]"
        >
          <option value="none">None</option>
          <option value="bearer">Bearer token</option>
          <option value="basic">Basic auth</option>
          <option value="api_key">API key header</option>
        </select>

        {config.auth.mode !== 'none' && (
          <>
            {config.auth.mode === 'basic' && (
              <input
                type="text"
                placeholder="user name"
                value={config.auth.username || ''}
                onChange={(e) => patch({ auth: { ...config.auth, username: e.target.value } })}
                disabled={!canModify}
                className="ds-input ds-input-mono h-8"
              />
            )}
            {config.auth.mode === 'api_key' && (
              <input
                type="text"
                placeholder="X-Api-Key"
                value={config.auth.headerName || ''}
                onChange={(e) => patch({ auth: { ...config.auth, headerName: e.target.value } })}
                disabled={!canModify}
                className="ds-input ds-input-mono h-8"
              />
            )}
            <CredentialField
              credentialRef={config.auth.credentialRef || ''}
              canModify={canModify}
              onChangeRef={(ref) =>
                patch({ auth: { ...config.auth, credentialRef: ref.trim() || undefined } })
              }
            />
          </>
        )}
      </div>

      <div className="space-y-1.5 rounded-md border border-line bg-subtle/60 p-2.5">
        <label className="flex items-center gap-2 text-[11.5px] text-ink">
          <input
            type="checkbox"
            checked={Boolean(config.mock.enabled)}
            onChange={(e) => patch({ mock: { ...config.mock, enabled: e.target.checked } })}
            disabled={!canModify}
          />
          Mock mode (sends no request)
        </label>
        {config.mock.enabled && (
          <>
            <input
              type="number"
              value={config.mock.status}
              onChange={(e) => patch({ mock: { ...config.mock, status: Number(e.target.value) } })}
              disabled={!canModify}
              className="ds-input ds-input-mono h-8"
            />
            <textarea
              rows={3}
              value={config.mock.body}
              onChange={(e) => patch({ mock: { ...config.mock, body: e.target.value } })}
              disabled={!canModify}
              spellCheck={false}
              placeholder='{ "ok": true }'
              className="ds-input ds-input-mono w-full text-[11.5px] leading-snug py-1.5"
            />
            <p className="text-[10.5px] text-muted leading-snug">
              Mock mode returns this status and body. Use it for demos and tests.
            </p>
          </>
        )}
      </div>

      <div className="space-y-1">
        <div className="ds-eyebrow">Last run</div>
        {!lastExecution ? (
          <p className="text-[11px] text-muted leading-snug">No run yet for this node.</p>
        ) : (
          <div className="space-y-1 text-[11px] font-mono text-ink/85">
            <div className="flex justify-between gap-2">
              <span className="text-faint">Status</span>
              <span>{lastResponse?.status ?? 'not sent'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-faint">Duration</span>
              <span>{lastResponse?.durationMs ?? '-'} ms</span>
            </div>
            {lastResponse?.mocked && (
              <div className="text-faint">Mock response</div>
            )}
            {lastRecentError(lastExecution) && (
              <div className="text-danger whitespace-pre-wrap">{lastRecentError(lastExecution)}</div>
            )}
            {lastBodyText && (
              <pre className="max-h-32 overflow-auto rounded border border-line bg-panel p-1.5 text-[10.5px] leading-snug whitespace-pre-wrap break-words">
                {redactText(lastBodyText).slice(0, 1200)}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

function lastRecentError(execution: HttpLastExecution): string {
  return (execution.issues || []).map((issue) => issue.message).join('\n');
}
