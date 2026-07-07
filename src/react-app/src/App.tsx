import { FormEvent, useEffect, useMemo, useState } from 'react'
import './index.css'

type Product = {
  id: string
  name: string
  sku: string
  category: string
  stockQuantity: number
  minimumStock: number
  createdAt: string
  updatedAt: string
}

type ProductForm = {
  name: string
  sku: string
  category: string
  stockQuantity: number
  minimumStock: number
}

type ViewMode = 'details' | 'create' | 'edit'

const initialForm: ProductForm = {
  name: '',
  sku: '',
  category: '',
  stockQuantity: 0,
  minimumStock: 0,
}

const navItems = [
  'ダッシュボード',
  '商品一覧',
  '入出庫登録',
  '発注管理',
  'カテゴリ',
  '取引先',
  'レポート',
  '設定',
]

const categories = ['周辺機器', 'ケーブル類', '消耗品', 'PC・本体', 'その他']

const formatDate = (value?: string) => {
  if (!value) {
    return '-'
  }

  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value))
}

const toForm = (product: Product): ProductForm => ({
  name: product.name,
  sku: product.sku,
  category: product.category,
  stockQuantity: product.stockQuantity,
  minimumStock: product.minimumStock,
})

export default function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('details')
  const [form, setForm] = useState<ProductForm>(initialForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedId) ?? null,
    [products, selectedId],
  )

  const filteredProducts = useMemo(() => {
    const keyword = query.trim().toLowerCase()

    return products.filter((product) => {
      const matchesKeyword =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        product.sku.toLowerCase().includes(keyword) ||
        product.category.toLowerCase().includes(keyword)

      const matchesCategory =
        categoryFilter === 'all' || product.category === categoryFilter

      return matchesKeyword && matchesCategory
    })
  }, [categoryFilter, products, query])

  const lowStockProducts = products.filter(
    (product) => product.stockQuantity <= product.minimumStock,
  )

  const totalStock = products.reduce(
    (sum, product) => sum + product.stockQuantity,
    0,
  )

  const fetchProducts = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/products')

      if (!response.ok) {
        throw new Error('商品データを取得できませんでした。')
      }

      const data: Product[] = await response.json()
      setProducts(data)
      setSelectedId((currentId) => currentId || data[0]?.id || '')
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : '商品データを取得できませんでした。',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const openCreateForm = () => {
    setForm(initialForm)
    setFormError('')
    setViewMode('create')
  }

  const openEditForm = (product: Product) => {
    setForm(toForm(product))
    setFormError('')
    setSelectedId(product.id)
    setViewMode('edit')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setSaving(true)

    const isEditing = viewMode === 'edit' && selectedProduct
    const url = isEditing
      ? `/api/products/${selectedProduct.id}`
      : '/api/products'

    try {
      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      })

      const data = await response.json()

      if (!response.ok) {
        setFormError(data.message ?? '商品を保存できませんでした。')
        return
      }

      setProducts((currentProducts) => {
        if (isEditing) {
          return currentProducts.map((product) =>
            product.id === data.id ? data : product,
          )
        }

        return [data, ...currentProducts]
      })

      setSelectedId(data.id)
      setViewMode('details')
      setForm(initialForm)
    } catch {
      setFormError('通信に失敗しました。もう一度お試しください。')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (product: Product) => {
    const confirmed = window.confirm(`${product.name} を削除しますか？`)

    if (!confirmed) {
      return
    }

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error()
      }

      setProducts((currentProducts) =>
        currentProducts.filter((item) => item.id !== product.id),
      )
      setSelectedId((currentId) => {
        if (currentId !== product.id) {
          return currentId
        }

        const nextProduct = products.find((item) => item.id !== product.id)
        return nextProduct?.id ?? ''
      })
      setViewMode('details')
    } catch {
      setError('商品を削除できませんでした。')
    }
  }

  const renderProductForm = () => (
    <form className="product-form" onSubmit={handleSubmit}>
      <label>
        商品名
        <input
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          required
        />
      </label>

      <label>
        SKU
        <input
          value={form.sku}
          onChange={(event) => setForm({ ...form, sku: event.target.value })}
          required
        />
      </label>

      <label>
        カテゴリ
        <select
          value={form.category}
          onChange={(event) =>
            setForm({ ...form, category: event.target.value })
          }
          required
        >
          <option value="">選択してください</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>

      <label>
        現在庫数
        <input
          type="number"
          min="0"
          step="1"
          value={form.stockQuantity}
          onChange={(event) =>
            setForm({ ...form, stockQuantity: Number(event.target.value) })
          }
          required
        />
      </label>

      <label>
        在庫不足基準
        <input
          type="number"
          min="0"
          step="1"
          value={form.minimumStock}
          onChange={(event) =>
            setForm({ ...form, minimumStock: Number(event.target.value) })
          }
          required
        />
      </label>

      {formError && <p className="error-message">{formError}</p>}

      <div className="form-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => setViewMode('details')}
        >
          キャンセル
        </button>
        <button type="submit" className="primary-button" disabled={saving}>
          {saving ? '保存中...' : '保存'}
        </button>
      </div>
    </form>
  )

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">S</span>
          <strong>StockFlow</strong>
        </div>

        <nav className="nav-list" aria-label="メインメニュー">
          {navItems.map((item) => (
            <button
              key={item}
              className={item === '商品一覧' ? 'nav-item active' : 'nav-item'}
              type="button"
            >
              <span aria-hidden="true">□</span>
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">INVENTORY MANAGEMENT</p>
            <h1>商品一覧</h1>
          </div>
          <button type="button" className="primary-button" onClick={openCreateForm}>
            + 商品を追加
          </button>
        </header>

        <section className="summary-grid" aria-label="在庫サマリー">
          <article className="summary-card">
            <span>登録商品数</span>
            <strong>{products.length}</strong>
            <small>件</small>
          </article>
          <article className="summary-card danger">
            <span>在庫不足件数</span>
            <strong>{lowStockProducts.length}</strong>
            <small>件</small>
          </article>
          <article className="summary-card accent">
            <span>総在庫数</span>
            <strong>{totalStock}</strong>
            <small>個</small>
          </article>
        </section>

        <section className="content-grid">
          <article className="list-panel">
            <div className="panel-header">
              <div>
                <h2>商品一覧</h2>
                <p>{filteredProducts.length}件を表示中</p>
              </div>
              <div className="toolbar">
                <input
                  className="search-input"
                  placeholder="商品名・SKU・カテゴリで検索"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <select
                  className="filter-select"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option value="all">すべて</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loading && <p className="message">商品を読み込んでいます。</p>}
            {error && <p className="error-message">{error}</p>}

            {!loading && !error && (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>商品名</th>
                      <th>SKU</th>
                      <th>カテゴリ</th>
                      <th>在庫数</th>
                      <th>状態</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => {
                      const isLowStock =
                        product.stockQuantity <= product.minimumStock

                      return (
                        <tr
                          key={product.id}
                          className={
                            selectedId === product.id ? 'selected-row' : ''
                          }
                        >
                          <td>
                            <button
                              type="button"
                              className="link-button product-name"
                              onClick={() => {
                                setSelectedId(product.id)
                                setViewMode('details')
                              }}
                            >
                              {product.name}
                            </button>
                          </td>
                          <td>{product.sku}</td>
                          <td>{product.category}</td>
                          <td>{product.stockQuantity} 個</td>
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
                          <td>
                            <button
                              type="button"
                              className="secondary-button compact"
                              onClick={() => openEditForm(product)}
                            >
                              詳細
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </article>

          <aside className="detail-panel">
            {viewMode === 'create' && (
              <>
                <div className="panel-header">
                  <div>
                    <h2>商品登録</h2>
                    <p>新しい商品を追加します。</p>
                  </div>
                </div>
                {renderProductForm()}
              </>
            )}

            {viewMode === 'edit' && selectedProduct && (
              <>
                <div className="panel-header">
                  <div>
                    <h2>商品編集</h2>
                    <p>{selectedProduct.sku}</p>
                  </div>
                </div>
                {renderProductForm()}
              </>
            )}

            {viewMode === 'details' && selectedProduct && (
              <>
                <div className="panel-header">
                  <div>
                    <h2>商品詳細</h2>
                    <p>{selectedProduct.sku}</p>
                  </div>
                  <button
                    type="button"
                    className="secondary-button compact"
                    onClick={() => openEditForm(selectedProduct)}
                  >
                    編集
                  </button>
                </div>

                <div className="detail-hero">
                  <div className="product-avatar">
                    {selectedProduct.name.slice(0, 1)}
                  </div>
                  <div>
                    <strong>{selectedProduct.name}</strong>
                    <span>{selectedProduct.category}</span>
                  </div>
                </div>

                <dl className="detail-list">
                  <div>
                    <dt>現在庫数</dt>
                    <dd>{selectedProduct.stockQuantity} 個</dd>
                  </div>
                  <div>
                    <dt>在庫不足基準</dt>
                    <dd>{selectedProduct.minimumStock} 個</dd>
                  </div>
                  <div>
                    <dt>登録日</dt>
                    <dd>{formatDate(selectedProduct.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>更新日</dt>
                    <dd>{formatDate(selectedProduct.updatedAt)}</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  className="danger-button"
                  onClick={() => handleDelete(selectedProduct)}
                >
                  削除
                </button>
              </>
            )}

            {viewMode === 'details' && !selectedProduct && (
              <p className="message">商品を選択してください。</p>
            )}
          </aside>
        </section>
      </section>
    </main>
  )
}
