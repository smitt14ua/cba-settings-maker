import { useState } from 'preact/hooks'

type Status = 'idle' | 'loading' | 'success' | 'error'

export function App() {
  const [content, setContent] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const handlePack = async () => {
    setStatus('loading')
    setErrorMsg('')

    try {
      const res = await fetch('/api/cba-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: content,
      })

      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `Server error: ${res.status}`)
      }

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'cba_settings_userconfig.pbo'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setStatus('success')
      setTimeout(() => setStatus('idle'), 4000)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unknown error')
      setStatus('error')
    }
  }

  const isLoading = status === 'loading'
  const isEmpty = !content.trim()

  return (
    <div class="page">
      <header class="header">
        <div class="header-inner">
          <span class="header-logo">📦</span>
          <span class="header-title">CBA Settings Maker</span>
        </div>
      </header>

      <main class="main">
        <div class="card">
          <div class="card-header">
            <h1 class="card-title">Pack CBA Settings</h1>
            <p class="card-description">
              Paste your <code>cba_settings.sqf</code> content below, then click{' '}
              <strong>Pack</strong> to generate a{' '}
              <code>cba_settings_userconfig.pbo</code> file ready for distribution.
            </p>
          </div>

          <div class="field">
            <label class="field-label" for="settings-input">
              cba_settings.sqf content
            </label>
            <textarea
              id="settings-input"
              class="textarea"
              placeholder={`// Paste your CBA settings here\nforce force ace_medical_enabled = true;\n...`}
              value={content}
              onInput={(e) => setContent((e.target as HTMLTextAreaElement).value)}
              spellcheck={false}
              autocomplete="off"
            />
            <div class="field-hint">
              {content.trim()
                ? `${content.split('\n').length} lines · ${new Blob([content]).size} bytes`
                : 'No content yet'}
            </div>
          </div>

          <div class="actions">
            <button
              class={`btn btn-primary${isLoading ? ' btn-loading' : ''}`}
              onClick={handlePack}
              disabled={isLoading || isEmpty}
            >
              {isLoading ? (
                <>
                  <span class="spinner" />
                  Packing…
                </>
              ) : (
                <>
                  <svg class="btn-icon" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M8 2a.75.75 0 0 1 .75.75v5.59l1.72-1.72a.749.749 0 1 1 1.06 1.06l-3 3a.749.749 0 0 1-1.06 0l-3-3a.749.749 0 1 1 1.06-1.06l1.72 1.72V2.75A.75.75 0 0 1 8 2ZM2.75 14a.75.75 0 0 1 0-1.5h10.5a.75.75 0 0 1 0 1.5H2.75Z" />
                  </svg>
                  Pack
                </>
              )}
            </button>

            {status === 'success' && (
              <span class="status status-success">
                <svg viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 16A8 8 0 1 1 8 0a8 8 0 0 1 0 16Zm3.78-9.72a.751.751 0 0 0-.018-1.042.751.751 0 0 0-1.042-.018L6.75 9.19 5.28 7.72a.751.751 0 0 0-1.042.018.751.751 0 0 0-.018 1.042l2 2a.75.75 0 0 0 1.06 0Z" />
                </svg>
                Download started!
              </span>
            )}
          </div>

          {status === 'error' && (
            <div class="error-box">
              <strong>Build failed</strong>
              <pre class="error-detail">{errorMsg}</pre>
            </div>
          )}
        </div>
      </main>

      <footer class="footer">
        <span>Powered by HEMTT &amp; Hono</span>
      </footer>
    </div>
  )
}
