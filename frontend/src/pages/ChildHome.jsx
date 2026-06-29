import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../api/client'

const STAMPS = { good: '👍', nice: '✨', love: '❤️', wow: '😲', cheer: '📣' }

function Heatmap({ records }) {
  const today = new Date()
  const cells = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(today)
    d.setDate(today.getDate() - (27 - i))
    const dateStr = d.toISOString().slice(0, 10)
    const rec = records.find(r => r.date === dateStr)
    const hasStamp = rec?.reactions?.length > 0
    let level = 0
    if (rec) {
      if (rec.total_minutes < 30) level = 1
      else if (rec.total_minutes < 90) level = 2
      else level = 3
    }
    return { dateStr, level, hasStamp }
  })

  return (
    <div>
      <div className="flex justify-between mb8">
        {['日', '月', '火', '水', '木', '金', '土'].map(d => (
          <span key={d} style={{ fontSize: 11, color: 'var(--gray)', flex: 1, textAlign: 'center' }}>{d}</span>
        ))}
      </div>
      <div className="heatmap">
        {cells.map(({ dateStr, level, hasStamp }) => (
          <div
            key={dateStr}
            className={`hm-cell lv${level} ${hasStamp ? 'starred' : ''}`}
            title={dateStr}
          />
        ))}
      </div>
      <p className="text-sm text-gray mt8">⭐ = おうちの人からスタンプが届いた日</p>
    </div>
  )
}

export default function ChildHome() {
  const [records, setRecords] = useState([])
  const [pairing, setPairing] = useState(null)
  const [loading, setLoading] = useState(true)
  const nav = useNavigate()
  const username = localStorage.getItem('username') || 'あなた'
  const today = new Date().toISOString().slice(0, 10)
  const todayRecord = records.find(r => r.date === today)

  useEffect(() => {
    async function load() {
      try {
        const [recRes, pairRes] = await Promise.all([
          api.get('/records/my'),
          api.get('/pairings/status'),
        ])
        setRecords(recRes.data)
        setPairing(pairRes.data)
        if (recRes.data[0]) {
          localStorage.setItem('username', recRes.data[0].child_id?.toString() || username)
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  function logout() {
    localStorage.clear()
    nav('/login')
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

      {/* ペアリング状態バナー */}
      {pairing?.status === 'none' && (
        <div className="banner banner-info">
          おうちの人とまだつながっていません。
          <Link to="/child/pairing" style={{ marginLeft: 8, fontWeight: 700, color: 'var(--accent)' }}>招待する →</Link>
        </div>
      )}
      {pairing?.status === 'waiting_approval' && (
        <div className="banner banner-warn">
          {pairing.parent_username}さんからつながり申請が届いています。
          <Link to="/child/pairing" style={{ marginLeft: 8, fontWeight: 700 }}>確認する →</Link>
        </div>
      )}
      {pairing?.status === 'active' && (
        <div className="banner banner-success">
          {pairing.parent_username}さんとつながっています ⭐
        </div>
      )}

      {/* 今日の記録 */}
      <div className="card">
        <h2>今日の記録</h2>
        {todayRecord ? (
          <div>
            <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent)' }}>
              {Math.floor(todayRecord.total_minutes / 60)}h {todayRecord.total_minutes % 60}min
            </p>
            {todayRecord.comment && (
              <p className="text-sm text-gray mt8">"{todayRecord.comment}"</p>
            )}
            {todayRecord.reactions?.length > 0 && (
              <p className="mt8" style={{ fontSize: 22 }}>
                {todayRecord.reactions.map(r => STAMPS[r.stamp_type]).join(' ')}
                {todayRecord.reactions[0]?.message && (
                  <span className="text-sm text-gray" style={{ marginLeft: 8 }}>
                    {todayRecord.reactions[0].message}
                  </span>
                )}
              </p>
            )}
            <button className="btn btn-secondary mt12" onClick={() => nav('/child/record')}>
              記録を編集する
            </button>
          </div>
        ) : (
          <div>
            <p className="text-gray mb12">まだ記録がありません</p>
            <button className="btn btn-primary" onClick={() => nav('/child/record')}>
              今日の勉強を記録する ✏️
            </button>
          </div>
        )}
      </div>

      {/* ヒートマップ */}
      <div className="card">
        <h2>直近4週間</h2>
        <Heatmap records={records} />
        <p className="text-sm text-gray mt12">
          継続日数: <strong>{records.length}日</strong>
        </p>
      </div>

      {/* 過去の記録 */}
      {records.length > 0 && (
        <div className="card">
          <h2>最近の記録</h2>
          {records.slice(0, 5).map(rec => (
            <div key={rec.id} className="record-item">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray">{rec.date}</span>
                <span style={{ fontWeight: 700 }}>
                  {Math.floor(rec.total_minutes / 60)}h {rec.total_minutes % 60}min
                </span>
              </div>
              {rec.comment && <p className="text-sm text-gray mt8">"{rec.comment}"</p>}
              {rec.reactions?.length > 0 && (
                <p style={{ fontSize: 18, marginTop: 4 }}>
                  {rec.reactions.map(r => STAMPS[r.stamp_type]).join(' ')}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <Link to="/child/pairing">
        <button className="btn btn-secondary">おうちの人との設定 👨‍👩‍👧</button>
      </Link>
    </div>
  )
}
