import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'

export default function Pairing() {
  const [status, setStatus] = useState(null)
  const [inviteCode, setInviteCode] = useState(null)
  const [expiresAt, setExpiresAt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const nav = useNavigate()

  const loadStatus = useCallback(async () => {
    try {
      const res = await api.get('/pairings/status')
      setStatus(res.data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStatus()
    const timer = setInterval(loadStatus, 5000)
    return () => clearInterval(timer)
  }, [loadStatus])

  async function generateInvite() {
    setActionLoading(true)
    setError('')
    try {
      const res = await api.post('/pairings/invite')
      setInviteCode(res.data.invite_code)
      setExpiresAt(new Date(res.data.expires_at))
      await loadStatus()
    } catch (err) {
      setError(err.response?.data?.detail || 'コードの発行に失敗しました')
    } finally {
      setActionLoading(false)
    }
  }

  async function approve() {
    setActionLoading(true)
    setError('')
    try {
      await api.post('/pairings/approve')
      await loadStatus()
    } catch (err) {
      setError(err.response?.data?.detail || '承認に失敗しました')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) return <div className="page"><p className="text-gray">読み込み中...</p></div>

  return (
    <div className="page">
      <div className="nav">
        <button className="btn-sm btn-secondary" onClick={() => nav('/child')}>← 戻る</button>
        <span style={{ fontWeight: 700 }}>おうちの人との連携</span>
        <span />
      </div>

      {status?.status === 'active' && (
        <div className="card text-center">
          <p style={{ fontSize: 40 }}>🎉</p>
          <h2 className="mt8">{status.parent_username}さんとつながっています</h2>
          <p className="text-sm text-gray mt8">
            記録を投稿するとおうちの人に届きます。
          </p>
        </div>
      )}

      {status?.status === 'waiting_approval' && (
        <div className="card">
          <h2>つながり申請が届いています</h2>
          <p className="mb16">
            <strong>{status.parent_username}</strong>さんが
            あなたとつながりたいと言っています。
          </p>
          <p className="text-sm text-gray mb16">
            承認すると、おうちの人があなたの勉強記録を見てスタンプを送ることができます。
          </p>
          {error && <p className="error mb8">{error}</p>}
          <button className="btn btn-primary" onClick={approve} disabled={actionLoading}>
            {actionLoading ? '処理中...' : '承認する ✓'}
          </button>
        </div>
      )}

      {(status?.status === 'none' || status?.status === 'pending') && (
        <div className="card">
          <h2>おうちの人を招待する</h2>
          <p className="text-sm text-gray mb16">
            下のボタンで招待コードを発行して、おうちの人に送ってください。
            おうちの人がコードを入力してくれたら、あなたに通知が届きます。
          </p>

          {inviteCode ? (
            <div>
              <p className="text-sm text-gray text-center mb8">このコードをおうちの人に送ってね</p>
              <div className="code-box">{inviteCode}</div>
              <p className="text-sm text-gray text-center">
                有効期限: {expiresAt?.toLocaleString('ja-JP')}
              </p>
              <button className="btn btn-secondary mt12" onClick={generateInvite} disabled={actionLoading}>
                新しいコードを発行する
              </button>
            </div>
          ) : (
            <div>
              {error && <p className="error mb8">{error}</p>}
              <button className="btn btn-primary" onClick={generateInvite} disabled={actionLoading}>
                {actionLoading ? '発行中...' : '招待コードを発行する'}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="card">
        <h3>連携のしくみ</h3>
        <ol style={{ paddingLeft: 18, fontSize: 14, color: 'var(--gray)', lineHeight: 2 }}>
          <li>あなたが招待コードを発行する</li>
          <li>おうちの人にコードを送る（LINEなど）</li>
          <li>おうちの人がコードを入力してアカウントを作る</li>
          <li>あなたが承認する → 連携完了</li>
        </ol>
        <p className="text-sm text-gray mt8">
          ※ あなたの記録はおうちの人に「読まれる」だけです。
          編集や削除はできません。
        </p>
      </div>
    </div>
  )
}
