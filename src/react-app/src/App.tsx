import { useEffect, useState } from 'react'
import './index.css'

type Product = {
  id: number
  name: string
  sku: string
  stockQuantity: number
  minimumStock: number
  category: string
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('/api/products')

        if (!response.ok) {
          throw new Error('商品データを取得できませんでした')
        }

        const data: Product[] = await response.json()
        setProducts(data)
      } catch {
        setError('商品データを取得できませんでした')
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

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

          <button type="button" className="primary-button">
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
                              isLowStock ? 'status-badge danger' : 'status-badge ok'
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