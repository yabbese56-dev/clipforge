'use client'
import { useState, useRef, useCallback } from 'react'
import ExportPanel from '../components/ExportPanel'
import styles from './page.module.css'

const SOUNDS = [
  { id: 'vine_boom',   name: 'Vine boom',      emoji: '💥', dur: '0.8s' },
  { id: 'bruh',        name: 'Bruh',            emoji: '😂', dur: '1.2s' },
  { id: 'air_horn',    name: 'Air horn',        emoji: '📯', dur: '0.5s' },
  { id: 'sad_violin',  name: 'Sad violin',      emoji: '🎻', dur: '2.1s' },
  { id: 'crickets',    name: 'Crickets',        emoji: '🦗', dur: '3.0s' },
  { id: 'glass_break', name: 'Glass breaking',  emoji: '💎', dur: '1.0s' },
  { id: 'victory',     name: 'Victory fanfare', emoji: '🎺', dur: '2.4s' },
  { id: 'wow',         name: 'WOW',             emoji: '🤯', dur: '0.7s' },
]

const OVERLAYS = [
  { id: 'shock',    emoji: '😱' },
  { id: 'skull',    emoji: '💀' },
  { id: 'fire',     emoji: '🔥' },
  { id: 'sparkle',  emoji: '✨' },
  { id: 'warning',  emoji: '⚠️' },
  { id: 'lightning',emoji: '⚡' },
  { id: 'laugh',    emoji: '😂' },
  { id: 'none',     emoji: '✕' },
]

const THUMB_GRADIENTS = [
  'linear-gradient(135deg,#1a1a2e,#16213e)',
  'linear-gradient(135deg,#1a0a2e,#2a1040)',
  'linear-gradient(135deg,#0a1a0a,#102010)',
  'linear-gradient(135deg,#1a1000,#2a1a00)',
  'linear-gradient(135deg,#1a0a0a,#2a1010)',
  'linear-gradient(135deg,#0a1010,#101a1a)',
  'linear-gradient(135deg,#10100a,#1a1a10)',
  'linear-gradient(135deg,#0a0a1a,#10102a)',
]

function formatSize(bytes) {
  if (bytes > 1e9) return (bytes / 1e9).toFixed(1) + ' GB'
  if (bytes > 1e6) return (bytes / 1e6).toFixed(0) + ' MB'
  return (bytes / 1e3).toFixed(0) + ' KB'
}

function generateCaption(type) {
  return { hype: 'BROOO WHAT WAS THAT 💀', rage: 'HE ACTUALLY QUIT 😭', funny: 'I CANT STOP LAUGHING 🤣', skill: 'NO WAY HE JUST DID THAT 🎯' }[type] || 'CLIP OF THE YEAR 🔥'
}

// ─── Nav ──────────────────────────────────────────────────────────────────────
function Nav({ step, onSettings }) {
  const steps = ['Import', 'Analyze', 'Results', 'Edit']
  return (
    <nav className={styles.nav}>
      <div className={styles.logo}>Clip<span>Forge</span></div>
      <div className={styles.navSteps}>
        {steps.map((label, i) => (
          <div key={i} className={[styles.navStep, step === i + 1 ? styles.active : '', step > i + 1 ? styles.done : ''].join(' ')}>
            <span className={styles.stepNum}>0{i + 1}</span>
            <span className={styles.stepLabel}>{label}</span>
          </div>
        ))}
      </div>
      <button className={styles.settingsBtn} onClick={onSettings} title="Settings">⚙</button>
    </nav>
  )
}

// ─── Import screen ────────────────────────────────────────────────────────────
function ImportScreen({ onFile }) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef()

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }, [onFile])

  return (
    <div className={styles.importLayout}>
      <div className={styles.importHero}>
        <h1>Drop the VOD.<br /><em>Get the clips.</em></h1>
        <p>AI finds your best moments, adds the sauce, and hands you a ready-to-post clip. No editor needed.</p>
      </div>

      <div
        className={[styles.dropZone, dragging ? styles.dragOver : ''].join(' ')}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <div className={styles.dropIcon}>
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="10" fill="rgba(200,241,53,0.1)" />
            <path d="M20 26V14M14 20l6-6 6 6" stroke="#c8f135" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="12" y="28" width="16" height="2.5" rx="1.25" fill="#c8f135" opacity="0.4" />
          </svg>
        </div>
        <h3>Drop a video file here</h3>
        <p>MP4, MOV, MKV, WebM supported</p>
        <button className="btn btn-ghost" onClick={e => { e.stopPropagation(); inputRef.current?.click() }}>Browse files</button>
        <input ref={inputRef} type="file" accept="video/*" style={{ display: 'none' }} onChange={e => e.target.files[0] && onFile(e.target.files[0])} />
      </div>

      <div className={styles.pills}>
        {['MP4', 'MOV', 'MKV', 'WebM', 'AVI'].map(f => <span key={f} className={styles.pill}>{f}</span>)}
      </div>
    </div>
  )
}

// ─── Analyze screen ───────────────────────────────────────────────────────────
function AnalyzeScreen({ file, progress, currentStep, steps, error }) {
  const STEP_IDS = ['transcribe', 'hype', 'cut', 'sounds', 'captions']
  const STEP_INFO = {
    transcribe: { icon: '🎙️', label: 'Transcribing audio',      sub: 'Whisper AI — speech to text' },
    hype:       { icon: '📈', label: 'Detecting hype moments',  sub: 'Scoring keywords + energy' },
    cut:        { icon: '✂️', label: 'Selecting clip windows',  sub: 'Ranking top moments' },
    sounds:     { icon: '🎵', label: 'Suggesting meme sounds',  sub: 'AI matching sounds to moments' },
    captions:   { icon: '💬', label: 'Generating captions',     sub: 'Auto-styled subtitles' },
  }

  return (
    <div className={styles.analyzeLayout}>
      {error && <div className={styles.errorBanner}>{error}</div>}
      <div className={styles.fileCard}>
        <div className={styles.fileIcon}>🎬</div>
        <div>
          <div className={styles.fileName}>{file?.name}</div>
          <div className={styles.fileMeta}>{formatSize(file?.size || 0)}</div>
        </div>
      </div>
      <div className={styles.progressSection}>
        <div className={styles.progressOuter}><div className={styles.progressInner} style={{ width: progress + '%' }} /></div>
        <div className={styles.progressLabel}>{progress < 100 ? 'Analyzing...' : 'Done!'}</div>
      </div>
      <div className={styles.stepsList}>
        {STEP_IDS.map(id => {
          const info = STEP_INFO[id]
          const state = steps[id] || 'idle'
          return (
            <div key={id} className={[styles.procStep, state === 'running' ? styles.running : '', state === 'done' ? styles.done : ''].join(' ')}>
              <div className={styles.procIcon}>{info.icon}</div>
              <div className={styles.procBody}>
                <div className={styles.procLabel}>{info.label}</div>
                <div className={styles.procSub}>{info.sub}</div>
              </div>
              <div className={styles.procStatus}>
                {state === 'running' && <span className="spinner" />}
                {state === 'done' && 'done ✓'}
                {state === 'idle' && 'waiting'}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Results screen ───────────────────────────────────────────────────────────
function ResultsScreen({ clips, onSelect, onNewVod }) {
  function getTypeTag(type) {
    return { hype: '🔥 hype', rage: '😤 rage', funny: '😂 funny', skill: '🎯 skill' }[type] || ''
  }
  function tagClass(type) {
    return { hype: styles.tagHype, rage: styles.tagRage, funny: styles.tagFunny, skill: styles.tagHype }[type] || ''
  }

  return (
    <div className={styles.resultsScreen}>
      <div className={styles.resultsHeader}>
        <div>
          <h2>{clips.length} clips found</h2>
          <p className={styles.resultsSub}>Ranked by viral potential · AI suggestions applied · Click to edit</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onNewVod}>← New VOD</button>
      </div>
      <div className={styles.clipsGrid}>
        {clips.map((clip, i) => (
          <div key={clip.id} className={styles.clipCard} onClick={() => onSelect(clip)}>
            <div className={styles.clipThumb} style={{ background: THUMB_GRADIENTS[i % THUMB_GRADIENTS.length] }}>
              <span>{clip.emoji}</span>
              <div className={styles.clipRank}>#{clip.rank}</div>
              <div className={styles.clipDur}>{clip.durationFmt}</div>
              <div className={styles.clipHype}>⚡{clip.hypeScore}</div>
            </div>
            <div className={styles.clipBody}>
              <div className={styles.clipTitle}>{clip.title}</div>
              <div className={styles.clipTs}>@ {clip.timestampFmt}</div>
              {clip.transcript && <div className={styles.clipTranscript}>"{clip.transcript.slice(0, 60)}{clip.transcript.length > 60 ? '...' : ''}"</div>}
              <div className={styles.clipTags}>
                <span className={[styles.clipTag, tagClass(clip.type)].join(' ')}>{getTypeTag(clip.type)}</span>
                {clip.suggestedSound && <span className={[styles.clipTag, styles.tagSound].join(' ')}>🎵 {clip.suggestedSound}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Editor screen ────────────────────────────────────────────────────────────
function EditorScreen({ clip, sourceFile, onBack }) {
  const [selectedSound, setSelectedSound] = useState(SOUNDS.find(s => s.name === clip.suggestedSound) || SOUNDS[0])
  const [selectedOverlay, setSelectedOverlay] = useState(OVERLAYS.find(o => clip.suggestedOverlay?.toLowerCase().includes(o.id)) || OVERLAYS[0])
  const [caption, setCaption] = useState(generateCaption(clip.type))

  return (
    <div className={styles.editorScreen}>
      <div className={styles.editorTopbar}>
        <button className="btn btn-ghost btn-sm" onClick={onBack}>← Results</button>
        <div className={styles.editorTitle}>Clip #{clip.rank} — {clip.title}</div>
        <div className={styles.editorDur}>{clip.durationFmt}</div>
        <div style={{ flex: 1 }} />
        <div style={{fontSize:12, color:'var(--muted)', fontFamily:'DM Mono, monospace'}}>Use Export panel →</div>
      </div>

      <div className={styles.editorLayout}>
        <div className={styles.editorMain}>
          {/* Phone preview */}
          <div className={styles.previewWrap}>
            <div className={styles.previewPhone}>
              <div className={styles.previewInner}>
                <div className={styles.previewEmoji}>{clip.emoji}</div>
                <div className={styles.previewHint}>Clip preview</div>
              </div>
              <div className={styles.overlayBadge}>{selectedOverlay.emoji} {clip.suggestedOverlay || 'none'}</div>
              <div className={styles.previewCaption}>{caption}</div>
            </div>
          </div>

          {/* Timeline */}
          <div className={styles.timelinePanel}>
            <div className={styles.timelineHeader}>Timeline</div>
            {[
              { label: 'VIDEO',   fill: styles.trackVideo,   text: 'clip.mp4', style: { width: '100%' } },
              { label: 'SOUND',   fill: styles.trackSound,   text: selectedSound.name, style: { width: '45%', marginLeft: '8%' } },
              { label: 'OVERLAY', fill: styles.trackOverlay, text: selectedOverlay.id, style: { width: '30%', marginLeft: '58%' } },
              { label: 'CAPTION', fill: styles.trackCaption, text: 'Auto caption', style: { width: '100%' } },
            ].map(t => (
              <div key={t.label} className={styles.trackRow}>
                <div className={styles.trackLabel}>{t.label}</div>
                <div className={styles.trackBar}><div className={[styles.trackFill, t.fill].join(' ')} style={t.style}>{t.text}</div></div>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className={styles.editorSidebar}>
          <div className={styles.sidebarPanel}>
            <div className={styles.panelTitle}>AI suggestion</div>
            <div className={styles.aiSuggestion}>
              "{selectedSound.name}" matches this {clip.type} moment.
              {clip.transcript && ` Transcript: "${clip.transcript.slice(0, 60)}"`}
            </div>
          </div>

          <div className={styles.sidebarPanel}>
            <div className={styles.panelTitle}>Meme sounds</div>
            <div className={styles.soundsList}>
              {SOUNDS.map(sound => (
                <div key={sound.id} className={[styles.soundItem, selectedSound.id === sound.id ? styles.soundActive : ''].join(' ')} onClick={() => setSelectedSound(sound)}>
                  <div className={styles.soundDot}>{sound.emoji}</div>
                  <div>
                    <div className={styles.soundName}>{sound.name}{clip.suggestedSound === sound.name && <span className={styles.aiPick}>AI</span>}</div>
                    <div className={styles.soundDur}>{sound.dur}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.sidebarPanel}>
            <div className={styles.panelTitle}>Overlays</div>
            <div className={styles.overlaysGrid}>
              {OVERLAYS.map(o => (
                <div key={o.id} className={[styles.overlayItem, selectedOverlay.id === o.id ? styles.overlayActive : ''].join(' ')} onClick={() => setSelectedOverlay(o)} title={o.id}>{o.emoji}</div>
              ))}
            </div>
          </div>

          <div className={styles.sidebarPanel}>
            <div className={styles.panelTitle}>Caption</div>
            <textarea className={styles.captionInput} rows={2} value={caption} onChange={e => setCaption(e.target.value)} />
          </div>

          <div className={styles.sidebarPanel}>
            <ExportPanel clip={clip} sourceFile={sourceFile} caption={caption} />
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Settings modal ───────────────────────────────────────────────────────────
function SettingsModal({ onClose }) {
  const [apiKey, setApiKey] = useState(() => typeof window !== 'undefined' ? localStorage.getItem('cf_api_key') || '' : '')
  const [showKey, setShowKey] = useState(false)
  const [saved, setSaved] = useState(false)

  function save() {
    localStorage.setItem('cf_api_key', apiKey)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>Settings</h3>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.settingsSection}>
          <div className={styles.settingsSectionTitle}>OpenAI API Key (Whisper)</div>
          <p className={styles.settingsDesc}>Used for real speech transcription. Without a key, ClipForge uses keyword scoring — still works great.</p>
          <div className={styles.apiKeyRow}>
            <input
              type={showKey ? 'text' : 'password'}
              className={styles.apiKeyInput}
              placeholder="sk-..."
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              autoComplete="off"
            />
            <button className="btn btn-ghost btn-sm" onClick={() => setShowKey(v => !v)}>{showKey ? 'Hide' : 'Show'}</button>
          </div>
          <p className={styles.settingsHint}>Get yours at platform.openai.com/api-keys — ~$0.006/min of audio. Your key is stored only in your browser.</p>
        </div>

        <div className={styles.settingsActions}>
          <button className="btn btn-primary" onClick={save}>Save settings</button>
          {saved && <span className={styles.settingsSaved}>✓ Saved</span>}
        </div>
      </div>
    </div>
  )
}

// ─── Main app ─────────────────────────────────────────────────────────────────
export default function Home() {
  const [screen, setScreen] = useState('import')  // import | analyze | results | editor
  const [file, setFile] = useState(null)
  const [progress, setProgress] = useState(0)
  const [steps, setSteps] = useState({})
  const [clips, setClips] = useState([])
  const [selectedClip, setSelectedClip] = useState(null)
  const [error, setError] = useState('')
  const [showSettings, setShowSettings] = useState(false)

  const STEP_SEQUENCE = ['transcribe', 'hype', 'cut', 'sounds', 'captions']
  const STEP_PROGRESS = { transcribe: 20, hype: 42, cut: 65, sounds: 82, captions: 95 }

  async function handleFile(f) {
    setFile(f)
    setError('')
    setSteps({})
    setProgress(0)
    setScreen('analyze')

    // Simulate step progression while API call runs
    let stepIdx = 0
    const stepTimer = setInterval(() => {
      if (stepIdx >= STEP_SEQUENCE.length) { clearInterval(stepTimer); return }
      const id = STEP_SEQUENCE[stepIdx]
      setSteps(prev => {
        const next = { ...prev }
        if (stepIdx > 0) next[STEP_SEQUENCE[stepIdx - 1]] = 'done'
        next[id] = 'running'
        return next
      })
      setProgress(STEP_PROGRESS[id] || 50)
      stepIdx++
    }, 1800)

    try {
      const apiKey = typeof window !== 'undefined' ? localStorage.getItem('cf_api_key') || '' : ''
      const form = new FormData()
      form.append('file', f)
      form.append('apiKey', apiKey)
      form.append('duration', '7200')

      const res = await fetch('/api/analyze', { method: 'POST', body: form })
      const data = await res.json()
      clearInterval(stepTimer)

      if (!res.ok || data.error) throw new Error(data.error || 'Analysis failed')

      setSteps({ transcribe: 'done', hype: 'done', cut: 'done', sounds: 'done', captions: 'done' })
      setProgress(100)
      await new Promise(r => setTimeout(r, 500))
      setClips(data.clips)
      setScreen('results')
    } catch (err) {
      clearInterval(stepTimer)
      setError(err.message || 'Something went wrong. Try again.')
      setSteps(prev => {
        const next = { ...prev }
        Object.keys(next).forEach(k => { if (next[k] === 'running') next[k] = 'idle' })
        return next
      })
    }
  }

  function handleSelectClip(clip) {
    setSelectedClip(clip)
    setScreen('editor')
  }

  const stepNum = { import: 1, analyze: 2, results: 3, editor: 4 }[screen] || 1

  return (
    <>
      <Nav step={stepNum} onSettings={() => setShowSettings(true)} />
      <main className={styles.main}>
        {screen === 'import'  && <ImportScreen onFile={handleFile} />}
        {screen === 'analyze' && <AnalyzeScreen file={file} progress={progress} steps={steps} error={error} />}
        {screen === 'results' && <ResultsScreen clips={clips} onSelect={handleSelectClip} onNewVod={() => setScreen('import')} />}
        {screen === 'editor'  && selectedClip && <EditorScreen clip={selectedClip} sourceFile={file} onBack={() => setScreen('results')} />}
      </main>
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </>
  )
}
