import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../api/client'

export default function Register() {
  const [form, setForm] = useState({ username: '', password: '', role: 'child' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const nav = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) { setError('パスワードは6文字以上にしてください'); return }
    setLoading(true)
    try {
      const res = await api.post('/auth/register', form)
      localStorage.setItem('token', res.data.access_token)
      localStorage.setItem('role', res.data.role)
      localStorage.setItem('username', form.username)
      nav(res.data.role === 'child' ? '/child' : '/parent')
    } catch (err) {
      setError(err.response?.data?.detail || '登録に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-logo">📚 StudyCard</div>
      <p className="auth-sub">アカウントを作成する</p>
      <form onSubmit={handleSubmit} className="card">
        <div className="field">
          <label className="label">あなたは？</label>
          <div className="flex gap8 mb12">
            {[
              { value: 'child', label: '👦 子ども（中高生）' },
              { value: 'parent', label: '👨‍👩‍👧 おうちの人' },
            ].map(({ value, label }) => (
              <button
                key={value}
                type="button"
                className={`btn btn-sm ${form.role === value ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1 }}
                onClick={() => setForm({ ...form, role: value })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label className="label">ユーザー名（2文字以上）</label>
          <input
            type="text"
            value={form.username}
            onChange={e => setForm({ ...form, username: e.target.value })}
            required
            autoFocus
          />
        </div>
        <div className="field">
          <label className="label">パスワード（6文字以上）</label>
          <input
            type="password"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            required
          />
        </div>
        {error && <p className="error mb8">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? '登録中...' : 'アカウントを作成'}
        </button>
      </form>
      <p className="auth-link">
        すでにアカウントをお持ちの方は <Link to="/login">ログイン</Link>
      </p>
    </div>
  )
}
