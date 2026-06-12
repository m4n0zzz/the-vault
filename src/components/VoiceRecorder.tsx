'use client'

import { useState, useRef } from 'react'

interface Props {
  onRecordingComplete: (blob: Blob) => void
}

export function VoiceRecorder({ onRecordingComplete }: Props) {
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [duration, setDuration] = useState(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      chunksRef.current = []
      setDuration(0)

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        const url = URL.createObjectURL(blob)
        setAudioUrl(url)
        onRecordingComplete(blob)
        if (timerRef.current) clearInterval(timerRef.current)
      }

      recorder.start()
      setRecording(true)
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000)
    } catch {
      alert('Microphone access is required to record voice drops.')
    }
  }

  const stopRecording = () => {
    mediaRecorderRef.current?.stop()
    setRecording(false)
  }

  const discard = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    setAudioUrl(null)
    setDuration(0)
  }

  const fmt = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

  return (
    <div className="flex items-center gap-3">
      {!recording && !audioUrl && (
        <button
          onClick={startRecording}
          className="btn-secondary text-sm flex items-center gap-2"
        >
          <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
          Record voice
        </button>
      )}

      {recording && (
        <>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-cream font-body text-sm font-mono">
              {fmt(duration)}
            </span>
          </div>
          <button onClick={stopRecording} className="btn-primary text-sm">
            Stop
          </button>
        </>
      )}

      {audioUrl && (
        <div className="flex items-center gap-3 flex-1">
          <audio controls src={audioUrl} className="h-8 max-w-xs" />
          <button
            onClick={discard}
            className="text-ash hover:text-red-400 text-xs font-body transition-colors"
          >
            Discard
          </button>
        </div>
      )}
    </div>
  )
}
