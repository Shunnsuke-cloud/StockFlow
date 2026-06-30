import { useEffect, useState } from 'react'
import './index.css'

export default function App() {
  const [message, setMessage] = useState('APIに接続中...')

  useEffect(() => {
    fetch('/api/health')
      .then((response) => response.json())
      .then((data: { message: string }) => {
        setMessage(data.message)
      })
      .catch(() => {
        setMessage('APIに接続できませんでした')
      })
  }, [])

  return (
    <main className="app">
      <section className="card">
        <p className="eyebrow">INVENTORY MANAGEMENT SYSTEM</p>
        <h1>StockFlow</h1>
        <p className="description">
          小規模店舗向けの在庫・発注管理システム
        </p>

        <div className="status">
          <span>API STATUS</span>
          <strong>{message}</strong>
        </div>
      </section>
    </main>
  )
}