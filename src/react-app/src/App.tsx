import { FormEvent, useEffect, useState } from 'react'
import './index.css'

type Product = {
  id: string
  name: string
  sku: string
  stockQuantity: number
  minimumStock: number
  category: string
}

const initialForm = {
  name: '',
  sku: '',
  category: '',
  stockQuantity: 0,
  minimumStock: 0,
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const fetchProducts = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/products')

      if (!response.ok) {
        throw new Error()
      }

      const data: Product[] = await response.json()
      setProducts(data)
    } catch {
      setError('商品データを取得できませんでした')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setSaving(true)

    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      })

      const data = await response.json()

      if (!response.ok) {
        setFormError(data.message ?? '商品を登録できませんでした')
        return
      }

      setProducts((currentProducts) => [...currentProducts, data])
      setForm(initialForm)
      setShowForm(false)
    } catch {
      setFormError('通信に失敗しました。もう一度試してください。')
    } finally {
      setSaving(false)
    }
  }

  const lowStockCount = products.filter(
    (product) => product.stockQuantity <= product.minimumStock,
  ).length

  return (
    <main className="app">
      <section className="dashboard">
        <div className="page-header">
          <div>
            <p className="eyebrow">INVENTORY MANAGEMENT SYSTEM</p>
            <h1>StockFlow</h1>
            <p className="description">在庫状況を確認・管理できます。</p>
          </div>

          <button
            type="button"
            className="primary-button"
            onClick={() => {
              setShowForm(true)
              setFormError('')
            }}
          >
            ＋ 商品を追加
          </button>
        </div>

        <div className="summary-grid">
          <article className="summary-card">
            <span>登録商品数</span>
            <strong>{products.length}</strong>
          </article>

          <article className="summary-card warning-card">
            <span>在庫不足</span>
            <strong>{lowStockCount}</strong>
          </article>
        </div>

        {showForm && (
          <section className="form-section">
            <div className="section-header">
              <div>
                <h2>商品を追加</h2>
                <p>登録する商品情報を入力してください。</p>
              </div>

              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowForm(false)}
              >
                閉じる
              </button>
            </div>

            <form className="product-form" onSubmit={handleSubmit}>
              <label>
                商品名
                <input
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  required
                />
              </label>

              <label>
                商品番号
                <input
                  value={form.sku}
                  onChange={(event) =>
                    setForm({ ...form, sku: event.target.value })
                  }
                  required
                />
              </label>

              <label>
                カテゴリ
                <input
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                  required
                />
              </label>

              <label>
                初期在庫数
                <input
                  type="number"
                  min="0"
                  value={form.stockQuantity}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      stockQuantity: Number(event.target.value),
                    })
                  }
                  required
                />
              </label>

              <label>
                在庫不足の基準
                <input
                  type="number"
                  min="0"
                  value={form.minimumStock}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      minimumStock: Number(event.target.value),
                    })
                  }
                  required
                />
              </label>

              {formError && <p className="error-message">{formError}</p>}

              <button
                type="submit"
                className="primary-button form-submit-button"
                disabled={saving}
              >
                {saving ? '登録中...' : '商品を登録'}
              </button>
            </form>
          </section>
        )}

        <section className="product-section">
          <div className="section-header">
            <div>
              <h2>商品一覧</h2>
              <p>現在登録されている商品の在庫状況です。</p>
            </div>
          </div>

          {loading && <p className="message">商品を読み込み中です...</p>}
          {error && <p className="error-message">{error}</p>}

          {!loading && !error && (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>商品名</th>
                    <th>商品番号</th>
                    <th>カテゴリ</th>
                    <th>在庫数</th>
                    <th>状態</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => {
                    const isLowStock =
                      product.stockQuantity <= product.minimumStock

                    return (
                      <tr key={product.id}>
                        <td className="product-name">{product.name}</td>
                        <td>{product.sku}</td>
                        <td>{product.category}</td>
                        <td>
                          {product.stockQuantity}
                          <span className="unit"> 個</span>
                        </td>
                        <td>
                          <span
                            className={
                              isLowStock
                                ? 'status-badge danger'
                                : 'status-badge ok'
                            }
                          >
                            {isLowStock ? '在庫不足' : '在庫あり'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </main>
  )
}