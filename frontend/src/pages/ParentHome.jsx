import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'

const STAMPS = [
  { type: 'good', emoji: '👍', label: 'よくできた' },
  { type: 'nice', emoji: '✨', label: 'すごい' },
  { type: 'love', emoji: '❤️', label: '大好き' },
  { type: 'wow', emoji: '😲', label: 'びっくり' },
  { type: 'cheer', emoji: '📣', label: '応援してるよ' },
]

function StampPanel({ recordId, existing, onSent }) {
  const [selected, setSelected] = useState(existing?.stamp_type || '')
  const [message, setMessage] = useState(existing?.message || '')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(!!existing)

  async function send() {
    if (!selected) return
    setSending(true)
    try {
      await api.post(`/reactions/${recordId}`, { stamp_type: selected, message })
      setSent(true)
      onSent()
    } finally {
      setSending(false)
    }
  }

  if (sent && !sending) {
    return (
      <div className="mt8">
        <span style={{ fontSize: 24 }}>{STAMPS.find(s => s.type === selected)?.emoji}</span>
        {message && <span className="text-sm text-gray" style={{ marginLeft: 8 }}>{message}</span>}
        <button
          className="btn-sm btn-secondary"
          style={{ marginLeft: 12, fontSize: 12, padding: '3px 8px' }}
          onClick={() => setSent(false)}
        >
          変更
        </button>
      </div>
    )
  }

  return (
    <div className="mt8">
      <div className="stamp-grid">
        {STAMPS.map(s => (
          <button
            key={s.type}
            className={`stamp-btn ${selected === s.type ? 'sel' : ''}`}
            onClick={() => setSelected(s.type)}
            title={s.label}
          >
            {s.emoji}
          </button>
        ))}
      </div>
      <input
        type="text"
        placeholder="一言添える（20文字まで・任意）"
        value={message}
        onChange={e => setMessage(e.target.value.slice(0, 20))}
        style={{ marginBottom: 8 }}
      />
      <button
        className="btn btn-primary"
        onClick={send}
        disabled={!selected || sending}
      >
        {sending ? '送信中...' : 'スタンプを送る 💌'}
      </button>
    </div>
  )
}

export default function ParentHome() {
  const [pairing, setPairing] = useState(null)
  const [records, setRecords] = useState([])
  const [code, setCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState('')
  const [openId, setOpenId] = useState(null)
  const [loading, setLoading] = useState(true)
  const nav = useNavigate()
  const username = localStorage.getItem('username') || 'あなた'

  async function load() {
    try {
      const pairRes = await api.get('/pairings/status')
      setPairing(pairRes.data)
      if (pairRes.data.status === 'active' && pairRes.data.child_id) {
        const recRes = await api.get(`/records/child/${pairRes.data.child_id}`)
        setRecords(recRes.data)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function joinWithCode() {
    setJoinError('')
    setJoining(true)
    try {
      await api.post(`/pairings/join/${code.trim()}`)
      await load()
    } catch (err) {
      setJoinError(err.response?.data?.detail || 'コードが正しくありません')
    } finally {
      setJoining(false)
    }
  }

  function logout() {
    localStorage.clear()
    nav('/login')
  }

  function formatTime(minutes) {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    return h > 0 ? `${h}h ${m}min` : `${m}min`
  }

  if (loading) return <div className="page"><p className="text-gray">読み込み中...</p></div>

  return (
    <div className="page">
      <div className="nav">
        <span className="nav-title">📚 StudyCard</span>
        <div className="flex gap8 items-center">
          <span className="nav-user">{username}</span>
          <button className="btn-sm btn-secondary" onClick={logout}>ログアウト</button>
        </div>
      </div>

      {/* 未ペアリング */}
      {(!pairing || pairing.status === 'none') && (
        <div className="card">
          <h2>招待コードを入力する</h2>
          <p className="text-sm text-gray mb12">
            お子さんのアプリで発行した6文字のコードを入力してください。
          </p>
          <input
            type="text"
            placeholder="例: A1B2C3"
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            style={{ letterSpacing: 4, fontSize: 20, textAlign: 'center' }}
          />
          {joinError && <p className="error mb8">{joinError}</p>}
          <button className="btn btn-primary" onClick={joinWithCode} disabled={joining || code.length < 6}>
            {joining ? '確認中...' : 'つながる'}
          </button>
        </div>
      )}

      {/* 承認待ち */}
      {pairing?.status === 'waiting_approval' && (
        <div className="card text-center">
          <p style={{ fontSize: 36 }}>⏳</p>
          <h2 className="mt8">{pairing.child_username}さんの承認を待っています</h2>
          <p className="text-sm text-gray mt8">
            お子さんのアプリで承認されると、記録が見られるようになります。
          </p>
          <button className="btn btn-secondary mt16" onClick={load}>更新する</button>
        </div>
      )}

      {/* ペアリング済み */}
      {pairing?.status === 'active' && (
        <>
          <div className="banner banner-success">
            {pairing.child_username}さんの記録が届いています ⭐
          </div>

          {records.length === 0 ? (
            <div className="card text-center">
              <p className="text-gray">まだ記録がありません</p>
            </div>
          ) : (
            records.map(rec => (
              <div key={rec.id} className="card">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray">{rec.date}</span>
                  <span style={{ fontWeight: 800, fontSize: 20, color: 'var(--accent)' }}>
                    {formatTime(rec.total_minutes)}
                  </span>
                </div>

                {/* 科目内訳 */}
                {rec.subjects_json && rec.subjects_json !== '{}' && (
                  <div className="mt8">
                    {Object.entries(JSON.parse(rec.subjects_json)).map(([name, mins]) => (
                      <span key={name} className="tag active" style={{ marginRight: 4, marginBottom: 4, fontSize: 12 }}>
                        {name} {formatTime(mins)}
                      </span>
                    ))}
                  </div>
                )}

                {rec.comment && (
                  <p className="text-sm text-gray mt8">"{rec.comment}"</p>
                )}

                {/* スタンプ送信エリア */}
                <div
                  style={{ borderTop: '1px solid var(--light)', marginTop: 12, paddingTop: 12, cursor: 'pointer' }}
                  onClick={() => setOpenId(openId === rec.id ? null : rec.id)}
                >
                  {rec.reactions?.length > 0 ? (
                    <span style={{ fontSize: 22 }}>
                      {rec.reactions.map(r => STAMPS.find(s => s.type === r.stamp_type)?.emoji).join(' ')}
                      <span className="text-sm text-gray" style={{ marginLeft: 8 }}>
                        {rec.reactions[0]?.message}
                      </span>
                    </span>
                  ) : (
                    <span className="text-sm text-accent">＋ スタンプを送る</span>
                  )}
                </div>

                {openId === rec.id && (
                  <StampPanel
                    recordId={rec.id}
                    existing={rec.reactions?.[0]}
                    onSent={() => { load(); setOpenId(null) }}
                  />
                )}
              </div>
            ))
          )}
        </>
      )}
    </div>
  )
}
