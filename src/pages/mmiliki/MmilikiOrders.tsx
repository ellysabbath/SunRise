
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ElementType } from 'react'
import {
  ShoppingBag,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  X,
  Package,
  CreditCard,
  AlertTriangle,
  Loader2,
  Check,
  Ban,
  RefreshCw,
  Pencil,
  Trash2,
  Plus,
  Save,
  Minus,
  User,
  CalendarDays,
  Receipt,
  ShieldAlert,
} from 'lucide-react'

import {
  ordersApi,
  type Order,
  type OrderStatus,
  type PaymentStatus,
} from '../../services/orders'

import { formatTsh, formatDate } from '../../lib/format'
import { SkeletonLine } from '../../components/Skeleton'

// ==================================================================
// TYPES
// ==================================================================

type EditableItem = {
  product_id: string
  product_name: string
  quantity: string
  unit_price: string
  unit_cost: string
}

type UpdatePayload = {
  items: {
    product_id: string
    quantity: number
    unit_price: number
    unit_cost: number
  }[]
  discount: number
}

type ToastData = {
  msg: string
  ok: boolean
}

type StatusMeta = {
  label: string
  tone: string
  bg: string
  Icon: ElementType
}

type ConfirmAction =
  | { type: 'delete'; order: Order }
  | { type: 'reject'; orderId: string; paymentId: string }

// ==================================================================
// STATUS META
// ==================================================================

const HALI_META: Record<OrderStatus, StatusMeta> = {
  inasubiri_malipo: {
    label: 'Inasubiri Malipo',
    tone: 'text-amber-700',
    bg: 'bg-amber-50',
    Icon: Clock,
  },
  imekamilika: {
    label: 'Imekamilika',
    tone: 'text-emerald-700',
    bg: 'bg-emerald-50',
    Icon: CheckCircle2,
  },
  imekataliwa: {
    label: 'Imekataliwa',
    tone: 'text-red-700',
    bg: 'bg-red-50',
    Icon: XCircle,
  },
}

const MALIPO_HALI_META: Record<
  PaymentStatus,
  {
    label: string
    tone: string
    bg: string
    border: string
    Icon: ElementType
  }
> = {
  inasubiri: {
    label: 'Inasubiri Uthibitisho',
    tone: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    Icon: Clock,
  },
  imethibitishwa: {
    label: 'Imethibitishwa',
    tone: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    Icon: CheckCircle2,
  },
  imekataliwa: {
    label: 'Imekataliwa',
    tone: 'text-red-700',
    bg: 'bg-red-50',
    border: 'border-red-200',
    Icon: XCircle,
  },
}

const METHOD_LABEL: Record<string, string> = {
  mpesa: 'M-Pesa',
  tigopesa: 'Tigo Pesa',
  airtel: 'Airtel Money',
  halopesa: 'Halo Pesa',
  cash: 'Cash',
  bank: 'Benki',
}

// ==================================================================
// HELPERS
// ==================================================================

const numberValue = (value: string | number | null | undefined) => {
  const result = Number(value ?? 0)
  return Number.isFinite(result) ? result : 0
}

const getPaidAmount = (order: Order) =>
  order.payments
    .filter((payment) => payment.status === 'imethibitishwa')
    .reduce((sum, payment) => sum + numberValue(payment.amount), 0)

const hasConfirmedPayments = (order: Order) =>
  order.payments.some(
    (payment) => payment.status === 'imethibitishwa'
  )

const getErrorMessage = (err: any, fallback: string) => {
  const data = err?.response?.data

  if (typeof data?.detail === 'string') return data.detail
  if (typeof data?.error === 'string') return data.error

  if (typeof data === 'object' && data !== null) {
    const firstValue = Object.values(data)[0]

    if (Array.isArray(firstValue) && firstValue.length > 0) {
      return String(firstValue[0])
    }

    if (typeof firstValue === 'string') {
      return firstValue
    }
  }

  return fallback
}

// ==================================================================
// MAIN PAGE
// ==================================================================

export default function MmilikiOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<OrderStatus | 'zote'>('zote')

  const [selected, setSelected] = useState<Order | null>(null)

  const [processing, setProcessing] = useState<string | null>(null)
  const [savingOrder, setSavingOrder] = useState(false)
  const [deletingOrder, setDeletingOrder] = useState(false)

  const [editing, setEditing] = useState(false)
  const [confirmAction, setConfirmAction] =
    useState<ConfirmAction | null>(null)

  const [toast, setToast] = useState<ToastData | null>(null)

  // ----------------------------------------------------------------
  // TOAST
  // ----------------------------------------------------------------

  const showToast = (msg: string, ok: boolean) => {
    setToast({ msg, ok })

    window.setTimeout(() => {
      setToast(null)
    }, 3500)
  }

  // ----------------------------------------------------------------
  // LOAD ORDERS
  // ----------------------------------------------------------------

  const load = async (silent = false) => {
    if (silent) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError('')

    try {
      const data = await ordersApi.list()

      setOrders(data)

      setSelected((current) => {
        if (!current) return null
        return data.find((item) => item.id === current.id) ?? null
      })
    } catch (err: any) {
      setError(
        getErrorMessage(
          err,
          'Imeshindikana kupata orders. Angalia muunganisho.'
        )
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  // ----------------------------------------------------------------
  // INITIAL LOAD + AUTO REFRESH
  // ----------------------------------------------------------------

  useEffect(() => {
    void load()

    const timer = window.setInterval(() => {
      void load(true)
    }, 30000)

    return () => window.clearInterval(timer)

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ----------------------------------------------------------------
  // SEARCH + FILTER
  // ----------------------------------------------------------------

  const filtered = useMemo(() => {
    const query = q.toLowerCase().trim()

    return orders.filter((order) => {
      if (filter !== 'zote' && order.status !== filter) {
        return false
      }

      if (!query) return true

      return (
        order.id.toLowerCase().includes(query) ||
        (order.customer_name || '').toLowerCase().includes(query) ||
        (order.customer || '').toLowerCase().includes(query)
      )
    })
  }, [orders, q, filter])

  // ----------------------------------------------------------------
  // STATISTICS
  // ----------------------------------------------------------------

  const stats = useMemo(() => {
    const zote = orders.length

    const zinazosubiri = orders.filter(
      (order) => order.status === 'inasubiri_malipo'
    ).length

    const zilizokamilika = orders.filter(
      (order) => order.status === 'imekamilika'
    ).length

    const zilizokataliwa = orders.filter(
      (order) => order.status === 'imekataliwa'
    ).length

    const jumlaMapato = orders
      .filter((order) => order.status === 'imekamilika')
      .reduce((sum, order) => sum + numberValue(order.total), 0)

    const jumlaInayosubiri = orders
      .filter((order) => order.status === 'inasubiri_malipo')
      .reduce((sum, order) => sum + numberValue(order.total), 0)

    const malipoYanasubiri = orders.reduce(
      (sum, order) =>
        sum +
        order.payments.filter(
          (payment) => payment.status === 'inasubiri'
        ).length,
      0
    )

    return {
      zote,
      zinazosubiri,
      zilizokamilika,
      zilizokataliwa,
      jumlaMapato,
      jumlaInayosubiri,
      malipoYanasubiri,
    }
  }, [orders])

  // ----------------------------------------------------------------
  // CONFIRM PAYMENT
  // ----------------------------------------------------------------

  const handleThibitisha = async (
    orderId: string,
    paymentId: string
  ) => {
    setProcessing(paymentId)

    try {
      const updatedOrder = await ordersApi.confirmPayment(
        orderId,
        paymentId
      )

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? updatedOrder : order
        )
      )

      setSelected((prev) =>
        prev?.id === orderId ? updatedOrder : prev
      )

      showToast('Malipo yamethibitishwa kikamilifu.', true)
    } catch (err: any) {
      showToast(
        getErrorMessage(err, 'Imeshindikana kuthibitisha malipo.'),
        false
      )
    } finally {
      setProcessing(null)
    }
  }

  // ----------------------------------------------------------------
  // REJECT PAYMENT - OPEN CONFIRMATION MODAL
  // ----------------------------------------------------------------

  const requestRejectPayment = (
    orderId: string,
    paymentId: string
  ) => {
    setConfirmAction({
      type: 'reject',
      orderId,
      paymentId,
    })
  }

  // ----------------------------------------------------------------
  // DELETE ORDER - OPEN CONFIRMATION MODAL
  // ----------------------------------------------------------------

  const requestDeleteOrder = (order: Order) => {
    setConfirmAction({
      type: 'delete',
      order,
    })
  }

  // ----------------------------------------------------------------
  // EXECUTE CONFIRMATION ACTION
  // ----------------------------------------------------------------

  const executeConfirmAction = async () => {
    if (!confirmAction) return

    const action = confirmAction

    if (action.type === 'reject') {
      setProcessing(action.paymentId)

      try {
        await ordersApi.rejectPayment(
          action.orderId,
          action.paymentId
        )

        setConfirmAction(null)
        await load(true)

        showToast('Malipo yamekataliwa.', true)
      } catch (err: any) {
        showToast(
          getErrorMessage(err, 'Imeshindikana kukataa malipo.'),
          false
        )
      } finally {
        setProcessing(null)
      }

      return
    }

    if (action.type === 'delete') {
      setDeletingOrder(true)

      try {
        await ordersApi.delete(action.order.id)

        setOrders((prev) =>
          prev.filter((item) => item.id !== action.order.id)
        )

        setSelected((prev) =>
          prev?.id === action.order.id ? null : prev
        )

        setEditing(false)
        setConfirmAction(null)

        showToast('Order imefutwa kikamilifu.', true)
      } catch (err: any) {
        showToast(
          getErrorMessage(
            err,
            'Imeshindikana kufuta order. Hakikisha backend inaruhusu kufuta order hii.'
          ),
          false
        )
      } finally {
        setDeletingOrder(false)
      }
    }
  }

  // ----------------------------------------------------------------
  // UPDATE ORDER
  // ----------------------------------------------------------------

  const handleUpdateOrder = async (
    orderId: string,
    payload: UpdatePayload
  ) => {
    if (!selected || selected.id !== orderId) return

    if (hasConfirmedPayments(selected)) {
      showToast(
        'Order yenye malipo yaliyothibitishwa haiwezi kuhaririwa.',
        false
      )
      return
    }

    setSavingOrder(true)

    try {
      const updatedOrder = await ordersApi.update(orderId, {
        customer_id: selected.customer,
        store_id: selected.store,
        items: payload.items,
        discount: payload.discount,
      })

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? updatedOrder : order
        )
      )

      setSelected(updatedOrder)
      setEditing(false)

      showToast('Order imehaririwa kikamilifu.', true)
    } catch (err: any) {
      showToast(
        getErrorMessage(err, 'Imeshindikana kuhariri order.'),
        false
      )
    } finally {
      setSavingOrder(false)
    }
  }

  // ----------------------------------------------------------------
  // OPEN ORDER
  // ----------------------------------------------------------------

  const openOrder = (order: Order) => {
    setSelected(order)
    setEditing(false)
  }

  // ==================================================================
  // RENDER
  // ==================================================================

  return (
    <div className="space-y-5">

      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <ShoppingBag size={26} className="text-brand-600" />
            Orders Zote
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Simamia orders, risiti na uthibitishe malipo ya wateja.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={15}
            className={loading || refreshing ? 'animate-spin' : ''}
          />
          Sasisha
        </button>
      </div>

      {/* STATS */}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <StatSkeleton key={index} />
          ))
        ) : (
          <>
            <Stat
              label="Orders Zote"
              value={String(stats.zote)}
              Icon={ShoppingBag}
              tone="text-blue-600"
            />

            <Stat
              label="Zinasubiri"
              value={String(stats.zinazosubiri)}
              Icon={Clock}
              tone="text-amber-600"
              sub={formatTsh(stats.jumlaInayosubiri)}
            />

            <Stat
              label="Zilizokamilika"
              value={String(stats.zilizokamilika)}
              Icon={CheckCircle2}
              tone="text-emerald-600"
              sub={formatTsh(stats.jumlaMapato)}
            />

            <Stat
              label="Malipo Yanasubiri"
              value={String(stats.malipoYanasubiri)}
              Icon={CreditCard}
              tone={
                stats.malipoYanasubiri > 0
                  ? 'text-amber-600'
                  : 'text-slate-500'
              }
            />
          </>
        )}
      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />

          <div className="flex-1">{error}</div>

          <button
            type="button"
            onClick={() => void load()}
            className="text-xs font-semibold underline"
          >
            Jaribu tena
          </button>
        </div>
      )}

      {/* SEARCH AND FILTER */}

      <div className="bg-white rounded-2xl border border-slate-200 p-3 md:p-4 space-y-3">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tafuta kwa order ID au jina la mteja..."
            className="w-full pl-11 pr-4 py-2.5 rounded-lg border border-slate-200 focus:border-brand-500 outline-none text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <Filter size={14} className="text-slate-400" />

          {(
            [
              'zote',
              'inasubiri_malipo',
              'imekamilika',
              'imekataliwa',
            ] as const
          ).map((key) => (
            <button
              type="button"
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                filter === key
                  ? 'bg-brand-600 text-white border-brand-600 font-semibold'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              {key === 'zote' ? 'Zote' : HALI_META[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* LOADING */}

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <OrderSkeleton key={index} />
          ))}
        </div>
      )}

      {/* EMPTY */}

      {!loading && filtered.length === 0 && !error && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <ShoppingBag
            size={40}
            className="mx-auto text-slate-300 mb-3"
          />

          <h3 className="font-semibold text-slate-800">
            {q || filter !== 'zote'
              ? 'Hakuna matokeo'
              : 'Hakuna orders bado'}
          </h3>

          <p className="text-sm text-slate-500 mt-1">
            {q || filter !== 'zote'
              ? 'Badilisha kichujio au utafutaji.'
              : 'Orders zitaonekana hapa mara mteja akianzisha.'}
          </p>
        </div>
      )}

      {/* ORDERS LIST */}

      {!loading && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((order) => {
            const meta = HALI_META[order.status]
            const paid = getPaidAmount(order)
            const balance = numberValue(order.total) - paid

            const pendingPayments = order.payments.filter(
              (payment) => payment.status === 'inasubiri'
            ).length

            return (
              <button
                key={order.id}
                type="button"
                onClick={() => openOrder(order)}
                className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-brand-500 hover:shadow-sm transition"
              >
                <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 grid place-items-center shrink-0 ${meta.tone}`}
                    >
                      <meta.Icon size={19} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </span>

                        <span className={`text-[10px] uppercase font-semibold ${meta.tone}`}>
                          {meta.label}
                        </span>

                        {pendingPayments > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                            <AlertTriangle size={10} />
                            {pendingPayments} yanasubiri
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                        <User size={12} />
                        <span className="truncate">
                          {order.customer_name || 'Mteja'}
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={12} />
                          {formatDate(order.order_date)}
                        </span>

                        <span>•</span>

                        <span className="inline-flex items-center gap-1">
                          <Package size={12} />
                          {order.items.length} bidhaa
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div className="text-base font-bold text-slate-900">
                      {formatTsh(order.total)}
                    </div>

                    {balance > 0 ? (
                      <div className="text-xs text-amber-700 mt-1">
                        Baki: {formatTsh(balance)}
                      </div>
                    ) : (
                      <div className="text-xs text-emerald-700 font-semibold mt-1">
                        Imelipwa Yote
                      </div>
                    )}

                    <div className="text-[10px] text-slate-400 mt-1">
                      Bonyeza kuona maelezo
                    </div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* ORDER DETAIL MODAL */}

      {selected && (
        <OrderDetail
          order={selected}
          editing={editing}
          saving={savingOrder}
          deleting={deletingOrder}
          processing={processing}
          onClose={() => {
            setSelected(null)
            setEditing(false)
          }}
          onEdit={() => setEditing(true)}
          onCancelEdit={() => setEditing(false)}
          onUpdate={handleUpdateOrder}
          onDelete={requestDeleteOrder}
          onThibitisha={handleThibitisha}
          onKataa={requestRejectPayment}
        />
      )}

      {/* CONFIRMATION MODAL */}

      {confirmAction && (
        <ConfirmationModal
          action={confirmAction}
          loading={deletingOrder || processing !== null}
          onCancel={() => {
            if (!deletingOrder && !processing) {
              setConfirmAction(null)
            }
          }}
          onConfirm={() => void executeConfirmAction()}
        />
      )}

      {/* TOAST */}

      {toast && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[80] text-white text-sm px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 max-w-md w-[calc(100%-2rem)] ${
            toast.ok ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          {toast.ok ? (
            <CheckCircle2 size={17} className="shrink-0" />
          ) : (
            <XCircle size={17} className="shrink-0" />
          )}

          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  )
}

// ==================================================================
// STAT CARD
// ==================================================================

function Stat({
  label,
  value,
  sub,
  Icon,
  tone,
}: {
  label: string
  value: string
  sub?: string
  Icon: ElementType
  tone: string
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4">
      <div
        className={`w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 grid place-items-center ${tone}`}
      >
        <Icon size={18} />
      </div>

      <div className="text-xs text-slate-500 mt-3">{label}</div>

      <div className="text-base md:text-lg font-bold text-slate-900 mt-0.5 truncate">
        {value}
      </div>

      {sub && (
        <div className="text-xs text-slate-500 mt-0.5 truncate">
          {sub}
        </div>
      )}
    </div>
  )
}

// ==================================================================
// SKELETONS
// ==================================================================

function StatSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4">
      <div className="w-10 h-10 rounded-lg bg-slate-200 animate-pulse" />
      <SkeletonLine className="h-3 w-20 mt-3" />
      <SkeletonLine className="h-5 w-12 mt-2" />
    </div>
  )
}

function OrderSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4">
      <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-slate-200 animate-pulse shrink-0" />

          <div className="min-w-0 flex-1 space-y-1.5">
            <SkeletonLine className="h-4 w-32" />
            <SkeletonLine className="h-3 w-48" />
            <SkeletonLine className="h-3 w-24" />
          </div>
        </div>

        <div className="sm:text-right space-y-1.5">
          <SkeletonLine className="h-5 w-24 ml-auto" />
          <SkeletonLine className="h-3 w-20 ml-auto" />
        </div>
      </div>
    </div>
  )
}

// ==================================================================
// CONFIRMATION MODAL
// ==================================================================

function ConfirmationModal({
  action,
  loading,
  onCancel,
  onConfirm,
}: {
  action: ConfirmAction
  loading: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const isDelete = action.type === 'delete'

  const order =
    action.type === 'delete' ? action.order : null

  const paid = order ? getPaidAmount(order) : 0

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Funga confirmation modal"
        onClick={onCancel}
        disabled={loading}
        className="absolute inset-0 bg-black/50"
      />

      <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl grid place-items-center ${
                  isDelete
                    ? 'bg-red-50 text-red-600'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {isDelete ? (
                  <Trash2 size={21} />
                ) : (
                  <ShieldAlert size={21} />
                )}
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  {isDelete ? 'Thibitisha Kufuta Order' : 'Thibitisha Kukataa Malipo'}
                </h2>

                <p className="text-xs text-slate-500 mt-0.5">
                  {isDelete
                    ? 'Tafadhali hakikisha kabla ya kuendelea.'
                    : 'Unakaribia kukataa malipo haya.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>

          {isDelete && order ? (
            <div className="mt-5 space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-500">Order ID</span>
                  <span className="font-semibold text-slate-900">
                    #{order.id.slice(0, 8).toUpperCase()}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-500">Mteja</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {order.customer_name || 'Mteja'}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-500">Jumla ya order</span>
                  <span className="font-semibold text-slate-900">
                    {formatTsh(order.total)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-500">Malipo yaliyothibitishwa</span>
                  <span className="font-semibold text-emerald-700">
                    {formatTsh(paid)}
                  </span>
                </div>
              </div>

              {hasConfirmedPayments(order) ? (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />

                  <div>
                    <p className="font-bold mb-1">
                      Tahadhari: Order hii ina malipo yaliyothibitishwa.
                    </p>
                    <p>
                      Unapoifuta, rekodi ya order na taarifa zake za malipo
                      zinaweza kuathirika. Hakikisha umezingatia taratibu
                      za biashara yako kabla ya kuendelea.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />

                  <span>
                    Order hii itafutwa pamoja na taarifa zinazohusiana nayo.
                    Kitendo hiki hakiwezi kurejeshwa.
                  </span>
                </div>
              )}

              <p className="text-xs text-slate-500">
                Je, una uhakika kabisa unataka kuendelea na ufutaji?
              </p>
            </div>
          ) : (
            <div className="mt-5 flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              <AlertTriangle size={17} className="shrink-0 mt-0.5" />

              <span>
                Ukikataa malipo haya, hali yake itabadilika na kuwa
                imekataliwa. Hakikisha umekagua taarifa za malipo kwanza.
              </span>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-2 mt-5">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
            >
              Ghairi
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-white text-sm font-semibold disabled:opacity-50 ${
                isDelete
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : isDelete ? (
                <Trash2 size={16} />
              ) : (
                <Ban size={16} />
              )}

              {loading
                ? 'Inatekeleza...'
                : isDelete
                  ? 'Ndiyo, Futa Order'
                  : 'Ndiyo, Kataa Malipo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ==================================================================
// ORDER DETAIL
// ==================================================================

function OrderDetail({
  order,
  editing,
  saving,
  deleting,
  processing,
  onClose,
  onEdit,
  onCancelEdit,
  onUpdate,
  onDelete,
  onThibitisha,
  onKataa,
}: {
  order: Order
  editing: boolean
  saving: boolean
  deleting: boolean
  processing: string | null
  onClose: () => void
  onEdit: () => void
  onCancelEdit: () => void
  onUpdate: (orderId: string, payload: UpdatePayload) => void
  onDelete: (order: Order) => void
  onThibitisha: (orderId: string, paymentId: string) => void
  onKataa: (orderId: string, paymentId: string) => void
}) {
  const paid = getPaidAmount(order)
  const balance = numberValue(order.total) - paid

  const meta = HALI_META[order.status]
  const protectedOrder = hasConfirmedPayments(order)

  // --------------------------------------------------------------
  // EDIT MODE
  // --------------------------------------------------------------

  if (editing) {
    return (
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        <button
          type="button"
          aria-label="Funga edit modal"
          className="absolute inset-0 bg-black/50"
          onClick={onCancelEdit}
        />

        <div className="relative bg-white w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[94vh] overflow-y-auto">
          <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 py-3 flex justify-between items-center">
            <div>
              <h2 className="font-bold text-slate-900">
                Hariri Order
              </h2>

              <p className="text-xs text-slate-500 mt-0.5">
                Risiti #{order.id.slice(0, 8).toUpperCase()}
              </p>
            </div>

            <button
              type="button"
              onClick={onCancelEdit}
              disabled={saving}
              className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>

          <OrderEditor
            order={order}
            saving={saving}
            onCancel={onCancelEdit}
            onSave={(payload) => onUpdate(order.id, payload)}
          />
        </div>
      </div>
    )
  }

  // --------------------------------------------------------------
  // DETAILS MODE
  // --------------------------------------------------------------

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button
        type="button"
        aria-label="Funga order details"
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      <div className="relative bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[94vh] overflow-y-auto">

        {/* HEADER */}

        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 py-3 flex justify-between items-center">
          <div>
            <div className="font-semibold flex items-center gap-2">
              <Receipt size={16} className="text-brand-600" />
              #{order.id.slice(0, 8).toUpperCase()}
            </div>

            <div className="text-xs text-slate-500 mt-0.5">
              {formatDate(order.order_date)}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 space-y-4">

          {/* STATUS */}

          <div
            className={`flex items-center gap-2 px-3 py-2.5 rounded-lg ${meta.tone} ${meta.bg} border border-slate-200`}
          >
            <meta.Icon size={16} />

            <span className="text-xs font-semibold uppercase">
              {meta.label}
            </span>
          </div>

          {/* CUSTOMER */}

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-xs text-slate-500 mb-1 flex items-center gap-1">
              <User size={12} />
              Mteja
            </div>

            <div className="font-medium text-slate-800">
              {order.customer_name || '—'}
            </div>
          </div>

          {/* ITEMS */}

          <div>
            <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
              <Package size={15} className="text-brand-600" />
              Bidhaa ({order.items.length})
            </h3>

            {order.items.length === 0 ? (
              <div className="text-sm text-slate-500 p-3 bg-slate-50 rounded-lg">
                Hakuna bidhaa kwenye order hii.
              </div>
            ) : (
              <div className="space-y-1.5">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 text-sm"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-slate-800 truncate">
                        {item.product_name || item.product}
                      </div>

                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.quantity} × {formatTsh(item.unit_price)}
                      </div>
                    </div>

                    <div className="font-semibold whitespace-nowrap text-slate-900">
                      {formatTsh(item.subtotal)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PAYMENTS */}

          <div>
            <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
              <CreditCard size={15} className="text-brand-600" />
              Malipo ({order.payments.length})
            </h3>

            {order.payments.length === 0 ? (
              <div className="text-sm text-slate-500 p-3 rounded-lg bg-slate-50 text-center">
                Hakuna malipo bado.
              </div>
            ) : (
              <div className="space-y-2">
                {order.payments.map((payment) => {
                  const paymentMeta = MALIPO_HALI_META[payment.status]
                  const isProcessing = processing === payment.id

                  return (
                    <div
                      key={payment.id}
                      className={`flex flex-wrap sm:flex-nowrap items-center gap-2 p-3 rounded-lg border ${paymentMeta.bg} ${paymentMeta.border}`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg grid place-items-center shrink-0 bg-white ${paymentMeta.tone}`}
                      >
                        <paymentMeta.Icon size={17} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="font-medium uppercase text-xs">
                          {METHOD_LABEL[payment.method] || payment.method}
                        </div>

                        {payment.phone && (
                          <div className="text-xs text-slate-600 mt-0.5">
                            {payment.phone}
                          </div>
                        )}

                        <div className="text-xs text-slate-600 font-mono truncate mt-0.5">
                          {payment.reference || '—'}
                        </div>

                        <div className={`text-[10px] uppercase font-semibold mt-1 ${paymentMeta.tone}`}>
                          {paymentMeta.label}
                        </div>
                      </div>

                      <div className="font-semibold text-sm whitespace-nowrap">
                        {formatTsh(payment.amount)}
                      </div>

                      {payment.status === 'inasubiri' && (
                        <div className="flex sm:flex-col gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onThibitisha(order.id, payment.id)}
                            disabled={isProcessing}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-emerald-600 text-white text-[10px] font-semibold hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <Check size={11} />
                            )}
                            Thibitisha
                          </button>

                          <button
                            type="button"
                            onClick={() => onKataa(order.id, payment.id)}
                            disabled={isProcessing}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-red-100 text-red-700 text-[10px] font-semibold hover:bg-red-200 disabled:opacity-50"
                          >
                            <Ban size={11} />
                            Kataa
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* TOTALS */}

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-semibold">
                {formatTsh(order.subtotal)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-600">Discount</span>
              <span className="font-semibold text-red-600">
                -{formatTsh(order.discount)}
              </span>
            </div>

            <div className="flex justify-between border-t border-slate-200 pt-2">
              <span className="font-semibold">Jumla</span>
              <span className="font-bold text-base">
                {formatTsh(order.total)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-600">Iliyolipwa</span>
              <span className="font-semibold text-emerald-700">
                {formatTsh(paid)}
              </span>
            </div>

            <div className="flex justify-between border-t border-slate-200 pt-2">
              <span className="font-semibold">Baki</span>
              <span
                className={`font-bold ${
                  balance > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {formatTsh(Math.max(0, balance))}
              </span>
            </div>
          </div>

          {/* EDIT / DELETE */}

          <div className="border-t border-slate-200 pt-4 space-y-3">
            {protectedOrder && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />

                <span>
                  Order hii ina malipo yaliyothibitishwa. Uhariri umezuiwa
                  ili kulinda historia ya malipo. Hata hivyo, unaweza
                  kuendelea na ufutaji baada ya kuthibitisha onyo.
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={onEdit}
                disabled={protectedOrder || deleting}
                className="flex-1 inline-flex justify-center items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Pencil size={15} />
                Hariri Order
              </button>

              <button
                type="button"
                onClick={() => onDelete(order)}
                disabled={deleting}
                className="flex-1 inline-flex justify-center items-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {deleting ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Trash2 size={15} />
                )}

                {deleting ? 'Inafuta...' : 'Futa Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ==================================================================
// ORDER EDITOR
// ==================================================================

function OrderEditor({
  order,
  saving,
  onCancel,
  onSave,
}: {
  order: Order
  saving: boolean
  onCancel: () => void
  onSave: (payload: UpdatePayload) => void
}) {
  const [items, setItems] = useState<EditableItem[]>(() =>
    order.items.map((item) => ({
      product_id: item.product,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      unit_cost: item.unit_cost,
    }))
  )

  const [discount, setDiscount] = useState(order.discount || '0')
  const [validationError, setValidationError] = useState('')

  // CALCULATE TOTALS

  const subtotal = items.reduce((sum, item) => {
    return (
      sum +
      numberValue(item.quantity) * numberValue(item.unit_price)
    )
  }, 0)

  const discountAmount = numberValue(discount)
  const total = subtotal - discountAmount

  // UPDATE ITEM

  const updateItem = (
    index: number,
    field: keyof EditableItem,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    )
  }

  // REMOVE ITEM

  const removeItem = (index: number) => {
    setItems((prev) =>
      prev.filter((_, itemIndex) => itemIndex !== index)
    )
  }

  // ADD ITEM

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        product_id: '',
        product_name: '',
        quantity: '1',
        unit_price: '0',
        unit_cost: '0',
      },
    ])
  }

  // SUBMIT

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidationError('')

    if (items.length === 0) {
      setValidationError('Order lazima iwe na angalau bidhaa moja.')
      return
    }

    const invalidItem = items.some((item) => {
      return (
        !item.product_id.trim() ||
        !Number.isFinite(Number(item.quantity)) ||
        Number(item.quantity) <= 0 ||
        !Number.isFinite(Number(item.unit_price)) ||
        Number(item.unit_price) < 0 ||
        !Number.isFinite(Number(item.unit_cost)) ||
        Number(item.unit_cost) < 0
      )
    })

    if (invalidItem) {
      setValidationError(
        'Hakikisha Product UUID, quantity, selling price na cost price ni sahihi.'
      )
      return
    }

    if (
      !Number.isFinite(discountAmount) ||
      discountAmount < 0 ||
      discountAmount > subtotal
    ) {
      setValidationError(
        'Discount haiwezi kuwa chini ya sifuri au kuzidi subtotal.'
      )
      return
    }

    const productIds = items.map((item) => item.product_id.trim())

    if (new Set(productIds).size !== productIds.length) {
      setValidationError(
        'Bidhaa moja imeongezwa zaidi ya mara moja. Rekebisha quantity yake badala ya kurudia bidhaa.'
      )
      return
    }

    onSave({
      items: items.map((item) => ({
        product_id: item.product_id.trim(),
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        unit_cost: Number(item.unit_cost),
      })),
      discount: discountAmount,
    })
  }

  return (
    <form onSubmit={submit} className="p-4 space-y-4">
      <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-xs">
        Hariri bidhaa zilizopo, badilisha quantity na bei, au ongeza
        bidhaa mpya kwa kutumia Product UUID.
      </div>

      {/* ITEMS */}

      <div className="space-y-3">
        {items.map((item, index) => (
          <div
            key={`${item.product_id}-${index}`}
            className="border border-slate-200 rounded-xl p-3 space-y-3"
          >
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-500">
                BIDHAA {index + 1}
              </span>

              <button
                type="button"
                onClick={() => removeItem(index)}
                disabled={saving}
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
              >
                <Minus size={13} />
                Ondoa
              </button>
            </div>

            {/* PRODUCT UUID */}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Product UUID
              </label>

              <input
                value={item.product_id}
                onChange={(event) =>
                  updateItem(index, 'product_id', event.target.value)
                }
                placeholder="Ingiza Product UUID"
                disabled={saving}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-brand-500 disabled:bg-slate-100"
                required
              />

              {item.product_name && (
                <p className="text-xs text-slate-500 mt-1">
                  Bidhaa: {item.product_name}
                </p>
              )}
            </div>

            {/* QUANTITY + PRICES */}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Quantity
                </label>

                <input
                  type="number"
                  min="0.001"
                  step="any"
                  value={item.quantity}
                  onChange={(event) =>
                    updateItem(index, 'quantity', event.target.value)
                  }
                  disabled={saving}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-brand-500 disabled:bg-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Bei ya kuuza
                </label>

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={item.unit_price}
                  onChange={(event) =>
                    updateItem(index, 'unit_price', event.target.value)
                  }
                  disabled={saving}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-brand-500 disabled:bg-slate-100"
                  required
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Cost price
                </label>

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={item.unit_cost}
                  onChange={(event) =>
                    updateItem(index, 'unit_cost', event.target.value)
                  }
                  disabled={saving}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-brand-500 disabled:bg-slate-100"
                  required
                />
              </div>
            </div>

            {/* ITEM TOTAL */}

            <div className="text-right text-xs font-semibold text-slate-600">
              Jumla ya bidhaa:{' '}
              {formatTsh(
                numberValue(item.quantity) * numberValue(item.unit_price)
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ADD ITEM */}

      <button
        type="button"
        onClick={addItem}
        disabled={saving}
        className="w-full inline-flex justify-center items-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-brand-400 text-brand-700 text-sm font-semibold hover:bg-brand-50 disabled:opacity-50"
      >
        <Plus size={16} />
        Ongeza Bidhaa
      </button>

      {/* DISCOUNT */}

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1">
          Discount (TSh)
        </label>

        <input
          type="number"
          min="0"
          step="any"
          value={discount}
          onChange={(event) => setDiscount(event.target.value)}
          disabled={saving}
          className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-brand-500 disabled:bg-slate-100"
        />
      </div>

      {/* TOTALS */}

      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-600">Subtotal</span>
          <span className="font-semibold">{formatTsh(subtotal)}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-slate-600">Discount</span>
          <span className="font-semibold text-red-600">
            -{formatTsh(discountAmount)}
          </span>
        </div>

        <div className="flex justify-between border-t border-slate-200 pt-2">
          <span className="font-bold">Total mpya</span>
          <span className="font-bold text-lg text-brand-700">
            {formatTsh(Math.max(0, total))}
          </span>
        </div>
      </div>

      {/* VALIDATION */}

      {validationError && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          <AlertTriangle size={15} className="shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {/* ACTIONS */}

      <div className="flex flex-col sm:flex-row gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
        >
          Ghairi
        </button>

        <button
          type="submit"
          disabled={saving || items.length === 0}
          className="flex-1 inline-flex justify-center items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}

          {saving ? 'Inahifadhi...' : 'Hifadhi Mabadiliko'}
        </button>
      </div>
    </form>
  )
}
