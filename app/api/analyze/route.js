import { NextResponse } from 'next/server'
import OpenAI from 'openai'

// Hype keywords for scoring
const HYPE_KEYWORDS = [
  "let's go", "lets go", "yooo", "yo", "bro", "oh my god", "omg",
  "insane", "crazy", "no way", "clutch", "cracked", "pog",
  "are you kidding", "what are you doing", "impossible",
  "wow", "holy", "unbelievable", "actually", "literally",
]
const RAGE_KEYWORDS = ['rage', 'quit', 'stupid', 'rigged', 'broken', 'trash', 'garbage', 'terrible']
const FUNNY_KEYWORDS = ['funny', 'lol', 'haha', 'laugh', 'hilarious']
const SKILL_KEYWORDS = ['sick', 'clip', 'highlight', 'play', 'outplay', 'prediction', 'called it']

function scoreSegment(segment) {
  const text = segment.text.toLowerCase()
  let score = 0
  for (const kw of HYPE_KEYWORDS) { if (text.includes(kw)) score += 15 }
  const wordCount = text.split(' ').length
  const duration = Math.max(segment.end - segment.start, 0.1)
  score += Math.min(20, (wordCount / duration) * 3)
  score += Math.min(15, (segment.text.match(/[!?]+/g) || []).length * 5)

  let type = 'hype'
  if (RAGE_KEYWORDS.some(k => text.includes(k))) type = 'rage'
  else if (FUNNY_KEYWORDS.some(k => text.includes(k))) type = 'funny'
  else if (SKILL_KEYWORDS.some(k => text.includes(k))) type = 'skill'

  return { ...segment, score, type }
}

function selectTopMoments(scored, count = 8, minGap = 30) {
  const sorted = [...scored].sort((a, b) => b.score - a.score)
  const selected = []
  for (const seg of sorted) {
    if (selected.length >= count) break
    const tooClose = selected.some(s => Math.abs(s.start - seg.start) < minGap)
    if (!tooClose) selected.push(seg)
  }
  return selected.sort((a, b) => a.start - b.start)
}

function formatDuration(s) {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  return h > 0
    ? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
    : `${m}:${String(sec).padStart(2,'0')}`
}

function suggestSound(type, score) {
  return { hype: score > 50 ? 'Vine boom' : 'Air horn', rage: 'Sad violin', funny: 'Crickets', skill: 'Air horn' }[type] || 'Vine boom'
}
function suggestOverlay(type) {
  return { hype: 'Shock face', rage: 'Warning sign', funny: null, skill: 'Sparkle' }[type] || null
}
function clipEmoji(type) {
  return { hype: '😱', rage: '💀', funny: '🤣', skill: '🎯' }[type] || '🔥'
}
function generateTitle(moment) {
  const titles = {
    hype:  ['Insane moment — chat explodes', 'Unbelievable reaction', 'Hype spike detected'],
    rage:  ['Rage incoming', 'Streamer tilts hard', 'Classic rage clip'],
    funny: ['Hilarious moment', 'Chat loses it', 'Comedy gold'],
    skill: ['Insane play lands', 'Clutch moment', 'Called the shot'],
  }
  const opts = titles[moment.type] || titles.hype
  return opts[Math.floor(Math.random() * opts.length)]
}

// Mock transcript for when no API key is provided
function generateMockTranscript(duration) {
  const templates = [
    { text: "Let's go! Oh my god that was insane! No way!", type: 'hype' },
    { text: "What?! Are you kidding me right now? I can't believe this!", type: 'hype' },
    { text: "That's actually broken. This game is so stupid. I quit.", type: 'rage' },
    { text: "Haha wait what? I didn't even see that coming, that's hilarious.", type: 'funny' },
    { text: "Bro I called it! I literally said that was going to happen! Clutch!", type: 'skill' },
    { text: "Yoooo! Let's go! That's actually insane, how did I do that?!", type: 'hype' },
    { text: "No no no no — oh wow. Okay. That was terrible.", type: 'rage' },
    { text: "Watch this. See? Called it. Outplayed.", type: 'skill' },
  ]
  const count = Math.min(12, Math.floor(duration / 300))
  const step = duration / (count + 1)
  return Array.from({ length: count }, (_, i) => {
    const t = templates[i % templates.length]
    const start = step * (i + 1)
    return { start, end: start + 5, text: t.text }
  })
}

export async function POST(request) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')
    const apiKey = formData.get('apiKey') || ''
    const duration = parseFloat(formData.get('duration') || '3600')

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    let segments = []

    if (apiKey && apiKey.startsWith('sk-')) {
      // Real Whisper transcription
      const openai = new OpenAI({ apiKey })
      const fileBuffer = Buffer.from(await file.arrayBuffer())
      const audioFile = new File([fileBuffer], file.name, { type: file.type })

      const transcription = await openai.audio.transcriptions.create({
        file: audioFile,
        model: 'whisper-1',
        response_format: 'verbose_json',
        timestamp_granularities: ['segment'],
      })
      segments = transcription.segments || []
    } else {
      // Mock transcript — no API key
      segments = generateMockTranscript(duration)
    }

    // Score and rank
    const scored = segments.map(scoreSegment)
    const topMoments = selectTopMoments(scored, 8, 30)

    const clips = topMoments.map((moment, i) => {
      const clipStart = Math.max(0, moment.start - 2)
      const clipEnd = moment.end + 3
      const clipDuration = clipEnd - clipStart
      const hypeScore = Math.min(99, Math.round(50 + moment.score))
      return {
        id: `clip_${i + 1}`,
        rank: i + 1,
        title: generateTitle(moment),
        type: moment.type,
        emoji: clipEmoji(moment.type),
        suggestedSound: suggestSound(moment.type, hypeScore),
        suggestedOverlay: suggestOverlay(moment.type),
        hypeScore,
        timestamp: clipStart,
        timestampFmt: formatDuration(clipStart),
        duration: clipDuration,
        durationFmt: formatDuration(clipDuration),
        transcript: moment.text?.trim() || '',
      }
    })

    return NextResponse.json({ clips, usedWhisper: !!(apiKey && apiKey.startsWith('sk-')) })
  } catch (err) {
    console.error('Analyze error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
