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

type InventoryLog = {
  id: string
  productId: string
  productName: string
  sku: string
  type: 'in' | 'out'
  quantity: number
  stockBefore: number
  stockAfter: number
  note: string
  createdAt: string
}

type ProductForm = {
  name: string
  sku: string
  category: string
  stockQuantity: number
  minimumStock: number
}

type MovementForm = {
  productId: string
  type: 'in' | 'out'
  quantity: number
  note: string
}

type Page =
  | 'dashboard'
  | 'products'
  | 'movement'
  | 'orders'
  | 'categories'
  | 'partners'
  | 'reports'
  | 'settings'

type ProductMode = 'details' | 'create' | 'edit'

const labels = {
  dashboard: 'ダッシュボード',
  products: '商品一覧',
  movement: '入出庫登録',
  orders: '発注管理',
  categories: 'カテゴリ',
  partners: '取引先',
  reports: 'レポート',
  settings: '設定',
}

const navItems: Array<{ id: Page; icon: string }> = [
  { id: 'dashboard', icon: 'D' },
  { id: 'products', icon: 'P' },
  { id: 'movement', icon: 'IO' },
  { id: 'orders', icon: '+' },
  { id: 'categories', icon: 'C' },
  { id: 'partners', icon: 'B' },
  { id: 'reports', icon: 'R' },
  { id: 'settings', icon: 'S' },
]

const categories = ['周辺機器', 'ケーブル類', '消耗品', 'PC・本体', 'その他']

const partners = [
  { name: 'サンプル商事株式会社', type: '仕入先', leadTime: '3日' },
  { name: 'オフィス用品パートナーズ', type: '仕入先', leadTime: '5日' },
  { name: '社内ITチーム', type: '依頼元', leadTime: '当日' },
]

const initialProductForm: ProductForm = {
  name: '',
  sku: '',
  category: '',
  stockQuantity: 0,
  minimumStock: 0,
}

const initialMovementForm: MovementForm = {
  productId: '',
  type: 'in',
  quantity: 1,
  note: '',
}

const formatDateTime = (value?: string) => {
  if (!value) {
    return '-'
  }

  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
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
  const [page, setPage] = useState<Page>('dashboard')
  const [products, setProducts] = useState<Product[]>([])
  const [logs, setLogs] = useState<InventoryLog[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [productMode, setProductMode] = useState<ProductMode>('details')
  const [productForm, setProductForm] = useState<ProductForm>(initialProductForm)
  const [movementForm, setMovementForm] =
    useState<MovementForm>(initialMovementForm)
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

  const lowStockProducts = products.filter(
    (product) => product.stockQuantity <= product.minimumStock,
  )

  const totalStock = products.reduce(
    (sum, product) => sum + product.stockQuantity,
    0,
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

  const categoryStats = categories.map((category) => {
    const categoryProducts = products.filter(
      (product) => product.category === category,
    )
    return {
      category,
      count: categoryProducts.length,
      stock: categoryProducts.reduce(
        (sum, product) => sum + product.stockQuantity,
        0,
      ),
      lowStock: categoryProducts.filter(
        (product) => product.stockQuantity <= product.minimumStock,
      ).length,
    }
  })

  const suggestedOrders = lowStockProducts.map((product) => ({
    product,
    quantity: Math.max(product.minimumStock * 2 - product.stockQuantity, 1),
    supplier:
      product.category === 'ケーブル類'
        ? 'オフィス用品パートナーズ'
        : 'サンプル商事株式会社',
  }))

  const fetchProducts = async () => {
    const response = await fetch('/api/products')
    if (!response.ok) {
      throw new Error('商品データを取得できませんでした。')
    }
    return (await response.json()) as Product[]
  }

  const fetchLogs = async () => {
    const response = await fetch('/api/inventory-logs')
    if (!response.ok) {
      throw new Error('入出庫履歴を取得できませんでした。')
    }
    return (await response.json()) as InventoryLog[]
  }

  const refreshData = async () => {
    try {
      setLoading(true)
      setError('')
      const [nextProducts, nextLogs] = await Promise.all([
        fetchProducts(),
        fetchLogs(),
      ])
      setProducts(nextProducts)
      setLogs(nextLogs)
      setSelectedId((currentId) => currentId || nextProducts[0]?.id || '')
      setMovementForm((currentForm) => ({
        ...currentForm,
        productId: currentForm.productId || nextProducts[0]?.id || '',
      }))
    } catch (refreshError) {
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : 'データを取得できませんでした。',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshData()
  }, [])

  const selectPage = (nextPage: Page) => {
    setPage(nextPage)
    setFormError('')
    if (nextPage === 'products') {
      setProductMode('details')
    }
  }

  const openCreateForm = () => {
    setPage('products')
    setProductForm(initialProductForm)
    setFormError('')
    setProductMode('create')
  }

  const openEditForm = (product: Product) => {
    setPage('products')
    setProductForm(toForm(product))
    setFormError('')
    setSelectedId(product.id)
    setProductMode('edit')
  }

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setSaving(true)

    const isEditing = productMode === 'edit' && selectedProduct
    const url = isEditing
      ? `/api/products/${selectedProduct.id}`
      : '/api/products'

    try {
      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productForm),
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
      setProductMode('details')
      setProductForm(initialProductForm)
    } catch {
      setFormError('通信に失敗しました。もう一度お試しください。')
    } finally {
      setSaving(false)
    }
  }

  const deleteProduct = async (product: Product) => {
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
      setSelectedId((currentId) =>
        currentId === product.id
          ? products.find((item) => item.id !== product.id)?.id ?? ''
          : currentId,
      )
      setProductMode('details')
    } catch {
      setError('商品を削除できませんでした。')
    }
  }

  const saveMovement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setSaving(true)

    try {
      const response = await fetch('/api/inventory-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movementForm),
      })
      const data = await response.json()

      if (!response.ok) {
        setFormError(data.message ?? '入出庫を登録できませんでした。')
        return
      }

      setLogs((currentLogs) => [data.log, ...currentLogs].filter(Boolean))
      setProducts((currentProducts) =>
        currentProducts.map((product) =>
          product.id === data.product.id ? data.product : product,
        ),
      )
      setSelectedId(data.product.id)
      setMovementForm({
        productId: data.product.id,
        type: 'in',
        quantity: 1,
        note: '',
      })
    } catch {
      setFormError('通信に失敗しました。もう一度お試しください。')
    } finally {
      setSaving(false)
    }
  }

  const renderSummary = () => (
    <section className="summary-grid" aria-label="在庫サマリー">
      <article className="summary-card">
        <span>登録商品数</span>
        <strong>{products.length}</strong>
        <small>件</small>
      </article>
      <article className="summary-card danger">
        <span>在庫不足</span>
        <strong>{lowStockProducts.length}</strong>
        <small>件</small>
      </article>
      <article className="summary-card accent">
        <span>総在庫数</span>
        <strong>{totalStock}</strong>
        <small>個</small>
      </article>
    </section>
  )

  const renderProductForm = () => (
    <form className="product-form" onSubmit={saveProduct}>
      <label>
        商品名
        <input
          value={productForm.name}
          onChange={(event) =>
            setProductForm({ ...productForm, name: event.target.value })
          }
          required
        />
      </label>
      <label>
        SKU
        <input
          value={productForm.sku}
          onChange={(event) =>
            setProductForm({ ...productForm, sku: event.target.value })
          }
          required
        />
      </label>
      <label>
        カテゴリ
        <select
          value={productForm.category}
          onChange={(event) =>
            setProductForm({ ...productForm, category: event.target.value })
          }
          required
        >
          <option value="">カテゴリを選択</option>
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
          value={productForm.stockQuantity}
          onChange={(event) =>
            setProductForm({
              ...productForm,
              stockQuantity: Number(event.target.value),
            })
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
          value={productForm.minimumStock}
          onChange={(event) =>
            setProductForm({
              ...productForm,
              minimumStock: Number(event.target.value),
            })
          }
          required
        />
      </label>
      {formError && <p className="error-message">{formError}</p>}
      <div className="form-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => setProductMode('details')}
        >
          キャンセル
        </button>
        <button type="submit" className="primary-button" disabled={saving}>
          {saving ? '保存中...' : '保存'}
        </button>
      </div>
    </form>
  )

  const renderLogTable = (rows = logs.slice(0, 8)) => (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>日時</th>
            <th>商品</th>
            <th>種別</th>
            <th>数量</th>
            <th>在庫</th>
            <th>メモ</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((log) => (
            <tr key={log.id}>
              <td>{formatDateTime(log.createdAt)}</td>
              <td className="product-name">{log.productName}</td>
              <td>
                <span
                  className={
                    log.type === 'in'
                      ? 'status-badge ok'
                      : 'status-badge danger'
                  }
                >
                  {log.type === 'in' ? '入庫' : '出庫'}
                </span>
              </td>
              <td>{log.quantity}</td>
              <td>
                {log.stockBefore} → {log.stockAfter}
              </td>
              <td>{log.note || '-'}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6}>入出庫履歴はまだありません。</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )

  const renderDashboard = () => (
    <>
      {renderSummary()}
      <section className="dashboard-grid">
        <article className="list-panel">
          <div className="panel-header">
            <div>
              <h2>最近のアクティビティ</h2>
              <p>直近の入出庫履歴です。</p>
            </div>
          </div>
          {renderLogTable(logs.slice(0, 5))}
        </article>
        <article className="list-panel">
          <div className="panel-header">
            <div>
              <h2>在庫不足ランキング</h2>
              <p>優先して確認したい商品です。</p>
            </div>
          </div>
          <div className="stack-list">
            {lowStockProducts.slice(0, 6).map((product) => (
              <button
                key={product.id}
                type="button"
                className="metric-row"
                onClick={() => {
                  setSelectedId(product.id)
                  selectPage('products')
                }}
              >
                <span>{product.name}</span>
                <strong>
                  {product.stockQuantity}/{product.minimumStock}
                </strong>
              </button>
            ))}
            {lowStockProducts.length === 0 && (
              <p className="message">すべての商品が在庫不足基準を上回っています。</p>
            )}
          </div>
        </article>
      </section>
    </>
  )

  const renderProducts = () => (
    <>
      {renderSummary()}
      <section className="content-grid">
        <article className="list-panel">
          <div className="panel-header">
            <div>
              <h2>商品一覧</h2>
              <p>{filteredProducts.length}件を表示中です。</p>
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
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>商品</th>
                  <th>SKU</th>
                  <th>カテゴリ</th>
                  <th>在庫</th>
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
                      className={selectedId === product.id ? 'selected-row' : ''}
                    >
                      <td>
                        <button
                          type="button"
                          className="link-button product-name"
                          onClick={() => {
                            setSelectedId(product.id)
                            setProductMode('details')
                          }}
                        >
                          {product.name}
                        </button>
                      </td>
                      <td>{product.sku}</td>
                      <td>{product.category}</td>
                      <td>{product.stockQuantity}</td>
                      <td>
                        <span
                          className={
                            isLowStock ? 'status-badge danger' : 'status-badge ok'
                          }
                        >
                          {isLowStock ? '不足' : '在庫あり'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="secondary-button compact"
                          onClick={() => openEditForm(product)}
                        >
                          編集
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </article>
        <aside className="detail-panel">
          {productMode === 'create' && (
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
          {productMode === 'edit' && selectedProduct && (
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
          {productMode === 'details' && selectedProduct && (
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
                  <dd>{selectedProduct.stockQuantity}</dd>
                </div>
                <div>
                  <dt>在庫不足基準</dt>
                  <dd>{selectedProduct.minimumStock}</dd>
                </div>
                <div>
                  <dt>登録日時</dt>
                  <dd>{formatDateTime(selectedProduct.createdAt)}</dd>
                </div>
                <div>
                  <dt>更新日時</dt>
                  <dd>{formatDateTime(selectedProduct.updatedAt)}</dd>
                </div>
              </dl>
              <button
                type="button"
                className="danger-button"
                onClick={() => deleteProduct(selectedProduct)}
              >
                削除
              </button>
            </>
          )}
          {productMode === 'details' && !selectedProduct && (
            <p className="message">商品を選択してください。</p>
          )}
        </aside>
      </section>
    </>
  )

  const renderMovement = () => (
    <section className="content-grid wide-right">
      <article className="list-panel">
        <div className="panel-header">
          <div>
            <h2>入出庫履歴</h2>
            <p>登録された入庫・出庫の履歴です。</p>
          </div>
        </div>
        {renderLogTable(logs)}
      </article>
      <aside className="detail-panel">
        <div className="panel-header">
          <div>
            <h2>入出庫登録</h2>
            <p>在庫数を更新し、履歴を保存します。</p>
          </div>
        </div>
        <form className="product-form" onSubmit={saveMovement}>
          <label>
            商品
            <select
              value={movementForm.productId}
              onChange={(event) =>
                setMovementForm({
                  ...movementForm,
                  productId: event.target.value,
                })
              }
              required
            >
              <option value="">商品を選択</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku})
                </option>
              ))}
            </select>
          </label>
          <label>
            種別
            <select
              value={movementForm.type}
              onChange={(event) =>
                setMovementForm({
                  ...movementForm,
                  type: event.target.value as 'in' | 'out',
                })
              }
            >
              <option value="in">入庫</option>
              <option value="out">出庫</option>
            </select>
          </label>
          <label>
            数量
            <input
              type="number"
              min="1"
              step="1"
              value={movementForm.quantity}
              onChange={(event) =>
                setMovementForm({
                  ...movementForm,
                  quantity: Number(event.target.value),
                })
              }
              required
            />
          </label>
          <label>
            メモ
            <textarea
              value={movementForm.note}
              onChange={(event) =>
                setMovementForm({ ...movementForm, note: event.target.value })
              }
              rows={4}
            />
          </label>
          {formError && <p className="error-message">{formError}</p>}
          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? '登録中...' : '登録'}
          </button>
        </form>
      </aside>
    </section>
  )

  const renderOrders = () => (
    <article className="list-panel">
      <div className="panel-header">
        <div>
          <h2>発注候補</h2>
          <p>在庫不足の商品から自動で候補を表示しています。</p>
        </div>
      </div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>商品</th>
              <th>仕入先</th>
              <th>現在庫</th>
              <th>基準</th>
              <th>推奨発注数</th>
              <th>状態</th>
            </tr>
          </thead>
          <tbody>
            {suggestedOrders.map((order) => (
              <tr key={order.product.id}>
                <td className="product-name">{order.product.name}</td>
                <td>{order.supplier}</td>
                <td>{order.product.stockQuantity}</td>
                <td>{order.product.minimumStock}</td>
                <td>{order.quantity}</td>
                <td>
                  <span className="status-badge danger">下書き</span>
                </td>
              </tr>
            ))}
            {suggestedOrders.length === 0 && (
              <tr>
                <td colSpan={6}>発注候補はありません。</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </article>
  )

  const renderCategories = () => (
    <section className="card-grid">
      {categoryStats.map((stat) => (
        <article key={stat.category} className="list-panel mini-panel">
          <h2>{stat.category}</h2>
          <dl className="detail-list">
            <div>
              <dt>商品数</dt>
              <dd>{stat.count}</dd>
            </div>
            <div>
              <dt>総在庫数</dt>
              <dd>{stat.stock}</dd>
            </div>
            <div>
              <dt>在庫不足</dt>
              <dd>{stat.lowStock}</dd>
            </div>
          </dl>
        </article>
      ))}
    </section>
  )

  const renderPartners = () => (
    <article className="list-panel">
      <div className="panel-header">
        <div>
          <h2>取引先</h2>
          <p>仕入先や社内依頼元の管理画面です。</p>
        </div>
      </div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>名称</th>
              <th>種別</th>
              <th>リードタイム</th>
              <th>関連カテゴリ</th>
            </tr>
          </thead>
          <tbody>
            {partners.map((partner, index) => (
              <tr key={partner.name}>
                <td className="product-name">{partner.name}</td>
                <td>{partner.type}</td>
                <td>{partner.leadTime}</td>
                <td>{categories[index % categories.length]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  )

  const renderReports = () => {
    const inbound = logs
      .filter((log) => log.type === 'in')
      .reduce((sum, log) => sum + log.quantity, 0)
    const outbound = logs
      .filter((log) => log.type === 'out')
      .reduce((sum, log) => sum + log.quantity, 0)

    return (
      <>
        <section className="summary-grid">
          <article className="summary-card">
            <span>入庫数</span>
            <strong>{inbound}</strong>
            <small>個</small>
          </article>
          <article className="summary-card danger">
            <span>出庫数</span>
            <strong>{outbound}</strong>
            <small>個</small>
          </article>
          <article className="summary-card accent">
            <span>入出庫件数</span>
            <strong>{logs.length}</strong>
            <small>件</small>
          </article>
        </section>
        <article className="list-panel">
          <div className="panel-header">
            <div>
              <h2>カテゴリ別レポート</h2>
              <p>カテゴリごとの在庫バランスです。</p>
            </div>
          </div>
          <div className="report-bars">
            {categoryStats.map((stat) => (
              <div key={stat.category} className="report-bar">
                <span>{stat.category}</span>
                <div>
                  <i style={{ width: `${Math.min(stat.stock * 8, 100)}%` }} />
                </div>
                <strong>{stat.stock}</strong>
              </div>
            ))}
          </div>
        </article>
      </>
    )
  }

  const renderSettings = () => (
    <section className="card-grid">
      <article className="list-panel mini-panel">
        <h2>公開設定</h2>
        <dl className="detail-list">
          <div>
            <dt>実行環境</dt>
            <dd>Cloudflare Workers</dd>
          </div>
          <div>
            <dt>データベース</dt>
            <dd>D1</dd>
          </div>
          <div>
            <dt>Worker</dt>
            <dd>stockflow</dd>
          </div>
        </dl>
      </article>
      <article className="list-panel mini-panel">
        <h2>運用メモ</h2>
        <p className="message">
          テーブル構造を変更した場合は、デプロイ前にリモートD1へマイグレーションを反映してください。商品データと入出庫履歴はD1に保存されます。
        </p>
      </article>
    </section>
  )

  const renderPage = () => {
    if (loading) {
      return <p className="message">StockFlowのデータを読み込んでいます...</p>
    }

    if (error) {
      return <p className="error-message">{error}</p>
    }

    switch (page) {
      case 'dashboard':
        return renderDashboard()
      case 'products':
        return renderProducts()
      case 'movement':
        return renderMovement()
      case 'orders':
        return renderOrders()
      case 'categories':
        return renderCategories()
      case 'partners':
        return renderPartners()
      case 'reports':
        return renderReports()
      case 'settings':
        return renderSettings()
      default:
        return null
    }
  }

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
              key={item.id}
              className={page === item.id ? 'nav-item active' : 'nav-item'}
              type="button"
              onClick={() => selectPage(item.id)}
            >
              <span aria-hidden="true">{item.icon}</span>
              {labels[item.id]}
            </button>
          ))}
        </nav>
      </aside>
      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">在庫・発注管理システム</p>
            <h1>{labels[page]}</h1>
          </div>
          <div className="topbar-actions">
            <button type="button" className="secondary-button" onClick={refreshData}>
              更新
            </button>
            <button type="button" className="primary-button" onClick={openCreateForm}>
              + 商品追加
            </button>
          </div>
        </header>
        {renderPage()}
      </section>
    </main>
  )
}
