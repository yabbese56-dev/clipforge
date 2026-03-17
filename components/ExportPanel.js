'use client'
import { useState, useEffect, useRef } from 'react'
import { useClipCutter } from '../lib/useClipCutter'
import styles from './ExportPanel.module.css'

const PLATFORMS = [
  { id: 'tiktok',    label: 'TikTok',           icon: '🎵', ext: 'mp4' },
  { id: 'shorts',    label: 'YouTube Shorts',    icon: '▶️', ext: 'mp4' },
  { id: 'reels',     label: 'Instagram Reels',   icon: '📸', ext: 'mp4' },
  { id: 'download',  label: 'Download MP4',      icon: '💾', ext: 'mp4' },
]

/**
 * ExportPanel
 * Props:
 *   clip       — the clip object (has .timestamp, .duration, .title, .rank)
 *   sourceFile — the original File object the user dropped in
 *   caption    — current caption text
 */
export default function ExportPanel({ clip, sourceFile, caption }) {
  const { cutClip, progress, status, error } = useClipCutter()
  const [downloadUrl, setDownloadUrl] = useState(null)
  const [selectedPlatform, setSelectedPlatform] = useState('tiktok')
  const [phase, setPhase] = useState('idle') // idle | cutting | ready | error
  const linkRef = useRef()

  // Clean up blob URL on unmount or new clip
  useEffect(() => {
    return () => { if (downloadUrl) URL.revokeObjectURL(downloadUrl) }
  }, [downloadUrl])

  // Reset when clip changes
  useEffect(() => {
    setDownloadUrl(null)
    setPhase('idle')
  }, [clip?.id])

  async function handleExport() {
    if (!sourceFile) {
      alert('Source video not available. Please re-upload your VOD.')
      return
    }

    setPhase('cutting')
    setDownloadUrl(null)

    const url = await cutClip(sourceFile, clip.timestamp, clip.duration)

    if (url) {
      setDownloadUrl(url)
      setPhase('ready')
      // Auto-trigger download
      triggerDownload(url)
    } else {
      setPhase('error')
    }
  }

  function triggerDownload(url) {
    const filename = `clipforge_${clip.rank}_${clip.type || 'clip'}.mp4`
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  function handleRedownload() {
    if (downloadUrl) triggerDownload(downloadUrl)
  }

  const isBusy = phase === 'cutting'

  return (
    <div className={styles.exportPanel}>
      <div className={styles.panelTitle}>Export to</div>

      <div className={styles.platformList}>
        {PLATFORMS.map(p => (
          <div
            key={p.id}
            className={[styles.platRow, selectedPlatform === p.id ? styles.platSelected : ''].join(' ')}
            onClick={() => !isBusy && setSelectedPlatform(p.id)}
          >
            <span className={styles.platIcon}>{p.icon}</span>
            <span className={styles.platLabel}>{p.label}</span>
            {selectedPlatform === p.id && <span className={styles.platCheck}>✓</span>}
          </div>
        ))}
      </div>

      {/* Progress bar — shown while cutting */}
      {phase === 'cutting' && (
        <div className={styles.progressSection}>
          <div className={styles.progressOuter}>
            <div className={styles.progressInner} style={{ width: (status === 'loading' ? 15 : progress) + '%' }} />
          </div>
          <div className={styles.progressLabel}>
            {status === 'loading' ? 'Loading video engine...' : `Cutting clip... ${progress}%`}
          </div>
        </div>
      )}

      {/* Error */}
      {phase === 'error' && (
        <div className={styles.errorNote}>
          {error || 'Something went wrong. Try again.'}<br />
          <span style={{ fontSize: 11, opacity: 0.7 }}>Make sure your browser is up to date (Chrome/Edge work best).</span>
        </div>
      )}

      {/* Main export button */}
      <button
        className={[styles.exportBtn, phase === 'ready' ? styles.exportBtnDone : ''].join(' ')}
        onClick={phase === 'ready' ? handleRedownload : handleExport}
        disabled={isBusy}
      >
        {isBusy && <span className="spinner" />}
        {phase === 'idle'    && '✂️ Cut & Download Clip'}
        {phase === 'cutting' && 'Cutting...'}
        {phase === 'ready'   && '✓ Download again'}
        {phase === 'error'   && '↺ Try again'}
      </button>

      {phase === 'ready' && (
        <p className={styles.successNote}>
          Clip saved to your Downloads folder.
        </p>
      )}

      <p className={styles.disclaimer}>
        Cutting happens in your browser — your video never leaves your device.
      </p>
    </div>
  )
}
