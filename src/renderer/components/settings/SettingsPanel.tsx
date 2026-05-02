import { useAppStore } from '@/stores/appStore'

export function SettingsPanel() {
  const { lmUrl, lmConnected, lmModels, setLMUrl, checkLMConnection, theme, setTheme } = useAppStore()

  async function handleSave() {
    await checkLMConnection()
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-zinc-800 px-6 py-4">
        <h2 className="text-lg font-semibold text-zinc-100">Settings</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-xl space-y-8">
          <section>
            <h3 className="mb-4 text-sm font-medium text-zinc-400">LM Studio Connection</h3>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-zinc-500">Server URL</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={lmUrl}
                    onChange={(e) => setLMUrl(e.target.value)}
                    className="flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
                    placeholder="http://localhost:1234"
                  />
                  <button onClick={handleSave} className="rounded-md bg-zinc-800 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-700">
                    Check
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${lmConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className="text-sm text-zinc-400">
                  {lmConnected ? `Connected — ${lmModels.length} model(s) available` : 'Disconnected'}
                </span>
              </div>
              {lmConnected && lmModels.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs text-zinc-500">Available models:</p>
                  {lmModels.map(m => (
                    <div key={m.id} className="rounded bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300">{m.name || m.id}</div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section>
            <h3 className="mb-4 text-sm font-medium text-zinc-400">Appearance</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setTheme('dark')}
                className={`flex-1 rounded-lg border p-3 text-center ${theme === 'dark' ? 'border-zinc-500 bg-zinc-800' : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'}`}
              >
                <div className="mb-1 text-lg">🌙</div>
                <div className="text-xs text-zinc-300">Dark</div>
              </button>
              <button
                onClick={() => setTheme('light')}
                className={`flex-1 rounded-lg border p-3 text-center ${theme === 'light' ? 'border-zinc-500 bg-zinc-100' : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'}`}
              >
                <div className="mb-1 text-lg">☀️</div>
                <div className="text-xs text-zinc-300">Light</div>
              </button>
            </div>
          </section>

          <section>
            <h3 className="mb-4 text-sm font-medium text-zinc-400">Keyboard Shortcuts</h3>
            <div className="space-y-2 text-xs text-zinc-400">
              <div className="flex justify-between rounded bg-zinc-900 px-3 py-1.5"><span>Chat</span><span className="text-zinc-600">⌘⇧1</span></div>
              <div className="flex justify-between rounded bg-zinc-900 px-3 py-1.5"><span>Agents</span><span className="text-zinc-600">⌘⇧2</span></div>
              <div className="flex justify-between rounded bg-zinc-900 px-3 py-1.5"><span>Settings</span><span className="text-zinc-600">⌘⇧3</span></div>
              <div className="flex justify-between rounded bg-zinc-900 px-3 py-1.5"><span>Search files</span><span className="text-zinc-600">⌘F</span></div>
              <div className="flex justify-between rounded bg-zinc-900 px-3 py-1.5"><span>Save file</span><span className="text-zinc-600">⌘S</span></div>
              <div className="flex justify-between rounded bg-zinc-900 px-3 py-1.5"><span>Close tab</span><span className="text-zinc-600">⌘W</span></div>
            </div>
          </section>

          <section>
            <h3 className="mb-4 text-sm font-medium text-zinc-400">Data</h3>
            <p className="text-sm text-zinc-500">All data is stored locally in SQLite.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
