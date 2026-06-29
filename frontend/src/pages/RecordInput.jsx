import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'

const PRESET_SUBJECTS = ['数学', '英語', '国語', '理科', '社会', '情報', 'その他']

function Toggle({ value, onChange, label }) {
  return (
    <div className="toggle-row" onClick={() => onChange(!value)}>
      <div className={`toggle-switch ${value ? 'on' : ''}`}>
        <div className="toggle-knob" />
      </div>
      <span className="text-sm">{label}</span>
    </div>
  )
}

export default function RecordInput() {
  const today = new Date().toISOString().slice(0, 10)
  const [subjects, setSubjects] = useState({})
  const [newSubject, setNewSubject] = useState('')
  const [newMinutes, setNewMinutes] = useState('')
  const [comment, setComment] = useState('')
  const [shareToParent, setShareToParent] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [cardLoading, setCardLoading] = useState(false)
  const [savedId, setSavedId] = useState(null)
  const nav = useNavigate()

  useEffect(() => {
    api.get('/records/my').then(res => {
      const existing = res.data.find(r => r.date === today)
      if (existing) {
        setSubjects(JSON.parse(existing.subjects_json || '{}'))
        setComment(existing.comment || '')
        setShareToParent(existing.share_to_parent)
        setSavedId(existing.id)
      }
    })
  }, [today])

  const totalMinutes = Object.values(subjects).reduce((a, b) => a + b, 0)

  function addSubject() {
    const name = newSubject.trim()
    const mins = parseInt(newMinutes)
    if (!name || !mins || mins <= 0) return
    setSubjects(prev => ({ ...prev, [name]: (prev[name] || 0) + mins }))
    setNewSubject('')
    setNewMinutes('')
  }

  function removeSubject(name) {
    setSubjects(prev => {
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  async function handleSave() {
    if (totalMinutes === 0) { setError('科目を1つ以上追加してください'); return }
    setError('')
    setSaving(true)
    try {
      const res = await api.post('/records/', {
        date: today,
        total_minutes: totalMinutes,
        subjects,
        comment,
        share_to_parent: shareToParent,
      })
      setSavedId(res.data.id)
      nav('/child')
    } catch (err) {
      setError(err.response?.data?.detail || '保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  async function downloadCard(style) {
    if (!savedId) { setError('先に保存してください'); return }
    setCardLoading(true)
    try {
      const res = await api.get(`/records/${savedId}/card?style=${style}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `studycard_${today}.png`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('カードの生成に失敗しました')
    } finally {
      setCardLoading(false)
    }
  }

  return (
    <div className="page">
      <div className="nav">
        <button className="btn-sm btn-secondary" onClick={() => nav('/child')}>← 戻る</button>
        <span style={{ fontWeight: 700 }}>{today} の記録</span>
        <span />
      </div>

      {/* 科目入力 */}
      <div className="card">
        <h2>科目と時間</h2>

        {/* プリセット */}
        <div className="tag-row mb12">
          {PRESET_SUBJECTS.map(s => (
            <button
              key={s}
              type="button"
              className={`tag ${subjects[s] ? 'active' : ''}`}
              onClick={() => setNewSubject(s)}
            >
              {s} {subjects[s] ? `${subjects[s]}分` : ''}
            </button>
          ))}
        </div>

        {/* 追加フォーム */}
        <div className="flex gap8 items-center">
          <input
            type="text"
            placeholder="科目名"
            value={newSubject}
            onChange={e => setNewSubject(e.target.value)}
            style={{ marginBottom: 0 }}
          />
          <input
            type="number"
            placeholder="分"
            value={newMinutes}
            onChange={e => setNewMinutes(e.target.value)}
            style={{ width: 80, marginBottom: 0, flexShrink: 0 }}
            min={1}
          />
          <button className="btn-sm btn-primary" onClick={addSubject} style={{ flexShrink: 0 }}>
            追加
          </button>
        </div>

        {/* 追加済み科目 */}
        {Object.keys(subjects).length > 0 && (
          <div className="mt12">
            {Object.entries(subjects).map(([name, mins]) => (
              <div key={name} className="flex justify-between items-center" style={{ padding: '6px 0', borderBottom: '1px solid var(--light)' }}>
                <span>{name}</span>
                <div className="flex gap8 items-center">
                  <span style={{ fontWeight: 700 }}>{Math.floor(mins / 60) > 0 ? `${Math.floor(mins / 60)}h ` : ''}{mins % 60}min</span>
                  <button className="btn-sm btn-secondary" style={{ padding: '2px 8px' }} onClick={() => removeSubject(name)}>✕</button>
                </div>
              </div>
            ))}
            <div className="flex justify-between items-center mt8">
              <span className="text-sm text-gray">合計</span>
              <span style={{ fontWeight: 800, fontSize: 20, color: 'var(--accent)' }}>
                {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}min
              </span>
            </div>
          </div>
        )}
      </div>

      {/* コメント */}
      <div className="card">
        <h2>今日の一言</h2>
        <textarea
          placeholder="今日の感想や気づきを書こう（100文字以内）"
          value={comment}
          onChange={e => setComment(e.target.value.slice(0, 100))}
        />
        <p className="text-sm text-gray text-right">{comment.length}/100</p>
      </div>

      {/* おうちの人に見せる */}
      <div className="card">
        <Toggle
          value={shareToParent}
          onChange={setShareToParent}
          label={shareToParent ? 'おうちの人に見せる' : '今日は自分だけに記録する'}
        />
      </div>

      {error && <p className="error mb12">{error}</p>}

      <button className="btn btn-primary mb12" onClick={handleSave} disabled={saving}>
        {saving ? '保存中...' : '保存する'}
      </button>

      {/* カード生成 */}
      {savedId && (
        <div className="card">
          <h2>投稿カードを作る 🖼️</h2>
          <p className="text-sm text-gray mb12">画像を保存してXやInstagramに投稿できます</p>
          <div className="flex gap8">
            <button
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={() => downloadCard('simple')}
              disabled={cardLoading}
            >
              シンプル版
            </button>
            <button
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={() => downloadCard('detail')}
              disabled={cardLoading}
            >
              詳細版
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
