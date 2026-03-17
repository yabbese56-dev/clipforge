'use client'
import { useState, useRef, useCallback } from 'react'

/**
 * useClipCutter
 * 
 * Loads FFmpeg.wasm in the browser and cuts a clip from a video file.
 * Zero server cost — the user's own browser does the work.
 * 
 * Usage:
 *   const { cutClip, progress, status, error } = useClipCutter()
 *   const url = await cutClip(file, startSec, durationSec)
 *   // url is a blob URL — pass to <a download> or <video src>
 */
export function useClipCutter() {
  const [progress, setProgress] = useState(0)   // 0–100
  const [status, setStatus] = useState('idle')   // idle | loading | cutting | done | error
  const [error, setError] = useState('')
  const ffmpegRef = useRef(null)
  const loadedRef = useRef(false)

  const loadFFmpeg = useCallback(async () => {
    if (loadedRef.current) return ffmpegRef.current

    setStatus('loading')

    // Dynamically import FFmpeg.wasm (large — ~30MB, loaded once and cached)
    const { FFmpeg } = await import('@ffmpeg/ffmpeg')
    const { fetchFile, toBlobURL } = await import('@ffmpeg/util')

    const ffmpeg = new FFmpeg()

    ffmpeg.on('progress', ({ progress: p }) => {
      setProgress(Math.round(p * 100))
    })

    ffmpeg.on('log', ({ message }) => {
      // Uncomment for debugging:
      // console.log('[FFmpeg]', message)
    })

    // Load FFmpeg core from CDN
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd'
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    })

    ffmpegRef.current = { ffmpeg, fetchFile }
    loadedRef.current = true
    return ffmpegRef.current
  }, [])

  const cutClip = useCallback(async (file, startSec, durationSec) => {
    setError('')
    setProgress(0)

    try {
      const { ffmpeg, fetchFile } = await loadFFmpeg()
      setStatus('cutting')
      setProgress(0)

      const inputName = 'input' + getExt(file.name)
      const outputName = 'clip_out.mp4'

      // Write input file to FFmpeg's virtual filesystem
      await ffmpeg.writeFile(inputName, await fetchFile(file))

      // Cut the clip
      // -ss before -i = fast seek (keyframe accurate)
      // -t duration
      // -c copy = no re-encode (instant) when possible
      // -avoid_negative_ts make_zero = fix timestamp issues
      await ffmpeg.exec([
        '-ss', String(startSec),
        '-i', inputName,
        '-t', String(durationSec),
        '-c', 'copy',
        '-avoid_negative_ts', 'make_zero',
        '-movflags', '+faststart',
        '-y',
        outputName,
      ])

      // Read output and create a download URL
      const data = await ffmpeg.readFile(outputName)
      const blob = new Blob([data.buffer], { type: 'video/mp4' })
      const url = URL.createObjectURL(blob)

      // Clean up virtual filesystem
      await ffmpeg.deleteFile(inputName)
      await ffmpeg.deleteFile(outputName)

      setStatus('done')
      setProgress(100)
      return url

    } catch (err) {
      console.error('FFmpeg error:', err)
      const msg = err.message || 'Clip cutting failed'
      setError(msg)
      setStatus('error')
      return null
    }
  }, [loadFFmpeg])

  function getExt(filename) {
    const parts = filename.split('.')
    return parts.length > 1 ? '.' + parts.pop() : '.mp4'
  }

  return { cutClip, progress, status, error, isLoading: status === 'loading', isCutting: status === 'cutting' }
}
