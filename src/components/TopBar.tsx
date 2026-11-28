
import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  memo,
  type ElementType,
} from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Bell,
  Menu,
  Settings,
  User,
  LogOut,
  ChevronDown,
  X,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Package,
  Users,
  FileText,
  Mail,
  MessageSquare,
  Loader2,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

import {
  notificationsApi,
  type NotificationLog,
} from '../services/notifications'

import {
  searchEverything,
  type SearchResult,
  type SearchType,
} from '../services/search'

import { iconForKundi } from '../utils/icons'
import { formatDate } from '../lib/format'

// ================================================================
// TYPES
// ================================================================

type Role = 'mteja' | 'muuzaji' | 'mmiliki'

interface TopBarProps {
  role: Role
  onMenuClick: () => void
}

// ================================================================
// ROLE CONFIGURATION
// ================================================================

const ROLE_LABEL: Record<Role, string> = {
  mteja: 'Mteja',
  muuzaji: 'Muuzaji',
  mmiliki: 'Mmiliki',
}

// ================================================================
// SEARCH CONFIGURATION
// ================================================================

const TYPE_LABEL: Record<SearchType, string> = {
  bidhaa: 'Bidhaa',
  mteja: 'Mteja',
  order: 'Order',
  page: 'Ukurasa',
}

const TYPE_ICON: Record<SearchType, ElementType> = {
  bidhaa: Package,
  mteja: Users,
  order: FileText,
  page: FileText,
}

// ================================================================
// COMPONENT
// ================================================================

function TopBarInner({ role, onMenuClick }: TopBarProps) {
  const navigate = useNavigate()

  const { user, logout } = useAuth()
  const cart = useCart()

  // --------------------------------------------------------------
  // USER INFORMATION
  // --------------------------------------------------------------

  const userId = user?.id
  const storeId = user?.store_id || undefined

  const showCart = role === 'mteja' || role === 'muuzaji'

  // --------------------------------------------------------------
  // SEARCH STATE
  // --------------------------------------------------------------

  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [results, setResults] = useState<SearchResult[]>([])
  const [searchLoading, setSearchLoading] = useState(false)

  // --------------------------------------------------------------
  // NOTIFICATION STATE
  // --------------------------------------------------------------

  const [notifOpen, setNotifOpen] = useState(false)
  const [notifList, setNotifList] = useState<NotificationLog[]>([])
  const [notifLoading, setNotifLoading] = useState(false)
  const [markingAll, setMarkingAll] = useState(false)

  // --------------------------------------------------------------
  // DROPDOWN STATE
  // --------------------------------------------------------------

  const [cartOpen, setCartOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)

  // --------------------------------------------------------------
  // REFS
  // --------------------------------------------------------------

  const searchRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const cartRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  // --------------------------------------------------------------
  // DERIVED VALUES
  // --------------------------------------------------------------

  const initials = useMemo(() => {
    return (user?.full_name || '?')
      .trim()
      .split(/\s+/)
      .map((name) => name[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase()
  }, [user?.full_name])

  const unreadCount = useMemo(() => {
    return notifList.filter((notification) => !notification.read).length
  }, [notifList])

  // --------------------------------------------------------------
  // ROLE-BASED SEARCH SCOPE
  // --------------------------------------------------------------

  const searchScope = useMemo<SearchType[]>(() => {
    if (role === 'mteja') {
      return ['bidhaa', 'order', 'page']
    }

    return ['bidhaa', 'mteja', 'order', 'page']
  }, [role])

  // ==============================================================
  // 1. NOTIFICATIONS
  // ==============================================================

  const loadNotifications = useCallback(async () => {
    if (!userId) {
      setNotifList([])
      return
    }

    setNotifLoading(true)

    try {
      const data = await notificationsApi.logs({
        limit: 20,
        recipient: userId,
        store: storeId,
      })

      setNotifList(data)
    } catch (error) {
      console.error('Failed to load notifications:', error)
      setNotifList([])
    } finally {
      setNotifLoading(false)
    }
  }, [userId, storeId])

  // Load notifications when user changes.
  useEffect(() => {
    if (userId) {
      loadNotifications()
    } else {
      setNotifList([])
    }
  }, [userId, loadNotifications])

  // ==============================================================
  // 2. SEARCH
  // ==============================================================

  useEffect(() => {
    const trimmed = query.trim()

    if (!trimmed) {
      setResults([])
      setSearchLoading(false)
      return
    }

    let cancelled = false

    const timer = window.setTimeout(async () => {
      if (cancelled) return

      setSearchLoading(true)

      try {
        const response = await searchEverything(trimmed, {
          limit: 5,
          store: storeId,
          role,
          scope: searchScope,
        })

        if (!cancelled) {
          setResults(response)
        }
      } catch (error) {
        console.error('Search failed:', error)

        if (!cancelled) {
          setResults([])
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false)
        }
      }
    }, 300)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query, storeId, role, searchScope])

  // ==============================================================
  // 3. CLOSE DROPDOWNS WHEN CLICKING OUTSIDE
  // ==============================================================

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node

      if (
        searchRef.current &&
        !searchRef.current.contains(target)
      ) {
        setSearchOpen(false)
      }

      if (
        notifRef.current &&
        !notifRef.current.contains(target)
      ) {
        setNotifOpen(false)
      }

      if (
        cartRef.current &&
        !cartRef.current.contains(target)
      ) {
        setCartOpen(false)
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(target)
      ) {
        setProfileOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // ==============================================================
  // 4. ESCAPE KEY
  // ==============================================================

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return

      setSearchOpen(false)
      setNotifOpen(false)
      setCartOpen(false)
      setProfileOpen(false)
      setLogoutOpen(false)
    }

    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  // ==============================================================
  // 5. SEARCH HANDLERS
  // ==============================================================

  const handleSearchResult = useCallback(
    (result: SearchResult) => {
      navigate(result.route)

      setQuery('')
      setResults([])
      setSearchOpen(false)
    },
    [navigate]
  )

  const clearSearch = useCallback(() => {
    setQuery('')
    setResults([])
    setSearchOpen(false)
  }, [])

  // ==============================================================
  // 6. DROPDOWN HANDLERS
  // ==============================================================

  const toggleNotifications = useCallback(() => {
    const next = !notifOpen

    setNotifOpen(next)
    setCartOpen(false)
    setProfileOpen(false)

    if (next) {
      loadNotifications()
    }
  }, [notifOpen, loadNotifications])

  const toggleCart = useCallback(() => {
    setCartOpen((previous) => !previous)
    setNotifOpen(false)
    setProfileOpen(false)
  }, [])

  const toggleProfile = useCallback(() => {
    setProfileOpen((previous) => !previous)
    setNotifOpen(false)
    setCartOpen(false)
  }, [])

  // ==============================================================
  // 7. NOTIFICATION ACTIONS
  // ==============================================================

  const handleNotificationClick = useCallback(
    async (notification: NotificationLog) => {
      setNotifOpen(false)

      if (!notification.read) {
        try {
          await notificationsApi.markAsRead(notification.id)

          setNotifList((previous) =>
            previous.map((item) =>
              item.id === notification.id
                ? { ...item, read: true }
                : item
            )
          )
        } catch (error) {
          console.error('Failed to mark notification as read:', error)
        }
      }

      navigate(`/notifications/${notification.id}`)
    },
    [navigate]
  )

  const handleViewAllNotifications = useCallback(() => {
    setNotifOpen(false)
    navigate('/notifications')
  }, [navigate])

  const handleMarkAllRead = useCallback(async () => {
    const unread = notifList.filter((notification) => !notification.read)

    if (unread.length === 0) return

    setMarkingAll(true)

    try {
      await notificationsApi.markAllRead(
        unread.map((notification) => notification.id)
      )

      setNotifList((previous) =>
        previous.map((notification) => ({
          ...notification,
          read: true,
        }))
      )
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error)
    } finally {
      setMarkingAll(false)
    }
  }, [notifList])

  // ==============================================================
  // 8. CART ACTIONS
  // ==============================================================

  const goToQuotation = useCallback(() => {
    setCartOpen(false)

    if (!storeId) {
      navigate('/mteja/quotation')
      return
    }

    navigate(`/mteja/quotation?store=${storeId}`)
  }, [navigate, storeId])

  const goToProducts = useCallback(() => {
    setCartOpen(false)

    if (role === 'muuzaji') {
      navigate('/muuzaji')
      return
    }

    navigate('/mteja/bidhaa')
  }, [navigate, role])

  // ==============================================================
  // 9. PROFILE ACTIONS
  // ==============================================================

  const goToProfile = useCallback(() => {
    setProfileOpen(false)
    navigate(`/${role}/profile`)
  }, [navigate, role])

  const goToSettings = useCallback(() => {
    setProfileOpen(false)
    navigate(`/${role}/settings`)
  }, [navigate, role])

  // ==============================================================
  // 10. LOGOUT
  // ==============================================================

  const handleLogout = useCallback(() => {
    setProfileOpen(false)
    setLogoutOpen(true)
  }, [])

  const confirmLogout = useCallback(() => {
    setLogoutOpen(false)
    logout()
    navigate('/login', { replace: true })
  }, [logout, navigate])

  // ==============================================================
  // RENDER
  // ==============================================================

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">

      <div className="h-16 px-3 md:px-6 flex items-center gap-2 md:gap-3">

        {/* ======================================================
            MOBILE MENU
        ====================================================== */}

        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-1 rounded-lg hover:bg-slate-100 shrink-0"
          aria-label="Fungua menyu"
        >
          <Menu size={22} />
        </button>

        {/* ======================================================
            SEARCH
        ====================================================== */}

        <div
          ref={searchRef}
          className="flex-1 min-w-0 relative"
        >
          <div className="relative">

            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />

            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setSearchOpen(true)
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder={
                role === 'mteja'
                  ? 'Tafuta bidhaa, orders au kurasa...'
                  : 'Tafuta bidhaa, wateja, orders au kurasa...'
              }
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-brand-500 outline-none text-sm transition"
              aria-label="Tafuta kwenye mfumo"
              aria-expanded={searchOpen && Boolean(query)}
            />

            {query && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-slate-200"
                aria-label="Futa utafutaji"
              >
                <X size={14} />
              </button>
            )}

          </div>

          {/* SEARCH RESULTS */}

          {searchOpen && query.trim() && (
            <div className="absolute top-full mt-2 left-0 right-0 bg-white rounded-xl border border-slate-200 shadow-xl max-h-[70vh] overflow-auto z-50">

              {searchLoading ? (
                <div className="p-6 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 size={16} className="animate-spin" />
                  Inatafuta...
                </div>
              ) : results.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Hakuna matokeo ya{' '}
                  <span className="font-medium text-slate-700">
                    "{query}"
                  </span>
                </div>
              ) : (
                <div className="py-1">

                  {results.map((result, index) => {
                    const Icon = TYPE_ICON[result.type] || Package

                    return (
                      <button
                        type="button"
                        key={`${result.type}-${result.route}-${index}`}
                        onClick={() => handleSearchResult(result)}
                        className="w-full px-3 py-2.5 flex items-center gap-3 hover:bg-slate-50 text-left transition"
                      >

                        <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 grid place-items-center shrink-0">
                          <Icon size={17} />
                        </span>

                        <div className="flex-1 min-w-0">

                          <div className="text-sm font-medium text-slate-800 truncate">
                            {result.title}
                          </div>

                          <div className="text-xs text-slate-500 truncate">
                            {result.subtitle}
                          </div>

                        </div>

                        <span className="hidden sm:inline text-[10px] uppercase font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                          {TYPE_LABEL[result.type]}
                        </span>

                      </button>
                    )
                  })}

                </div>
              )}

            </div>
          )}

        </div>

        {/* ======================================================
            RIGHT ACTIONS
        ====================================================== */}

        <div className="flex items-center gap-0.5 md:gap-1 shrink-0">

          {/* ==================================================
              CART
          ================================================== */}

          {showCart && (
            <div
              ref={cartRef}
              className="relative"
            >

              <button
                type="button"
                onClick={toggleCart}
                className="relative flex items-center gap-2 px-2 md:px-2.5 py-2 rounded-lg hover:bg-slate-100 transition"
                aria-label="Cart"
                aria-expanded={cartOpen}
              >

                <div className="relative">

                  <ShoppingCart size={20} />

                  {cart.count > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-4 h-4 px-1 bg-brand-600 text-white text-[10px] rounded-full grid place-items-center font-bold">
                      {cart.count > 99 ? '99+' : cart.count}
                    </span>
                  )}

                </div>

                {cart.total > 0 && (
                  <span className="hidden md:inline text-xs font-semibold text-brand-700 bg-brand-50 px-2 py-1 rounded-md whitespace-nowrap">
                    TZS {cart.total.toLocaleString()}
                  </span>
                )}

              </button>

              {/* CART DROPDOWN */}

              {cartOpen && (
                <div className="absolute right-0 top-full mt-2 w-[calc(100vw-1.5rem)] sm:w-96 max-w-sm bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-50">

                  {/* CART HEADER */}

                  <div className="p-3 border-b border-slate-100 flex justify-between items-center">

                    <div>

                      <div className="font-semibold text-sm flex items-center gap-1.5">
                        <ShoppingCart size={14} className="text-brand-600" />

                        Cart Yako

                        {cart.count > 0 && (
                          <span className="text-[10px] font-bold bg-brand-600 text-white px-1.5 py-0.5 rounded-full">
                            {cart.count}
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 mt-0.5">
                        TZS {cart.total.toLocaleString()}
                      </div>

                    </div>

                    {cart.detailed.length > 0 && (
                      <button
                        type="button"
                        onClick={cart.clear}
                        className="text-xs text-red-600 hover:underline font-medium"
                      >
                        Ondoa zote
                      </button>
                    )}

                  </div>

                  {/* CART ITEMS */}

                  <div className="max-h-80 overflow-auto divide-y divide-slate-100">

                    {cart.detailed.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500">

                        <ShoppingCart
                          size={32}
                          className="mx-auto mb-2 text-slate-300"
                        />

                        <div className="font-medium">
                          Cart yako ni tupu
                        </div>

                        <div className="text-xs text-slate-400 mt-1">
                          Ongeza bidhaa kuanza
                        </div>

                      </div>
                    ) : (
                      cart.detailed.map((item) => {
                        const Icon = iconForKundi(item.iconKey)

                        return (
                          <div
                            key={item.id}
                            className="p-3 flex gap-3"
                          >

                            {/* PRODUCT IMAGE */}

                            <div className="w-12 h-12 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden grid place-items-center shrink-0 text-slate-600">

                              {item.pichaUrl ? (
                                <img
                                  src={item.pichaUrl}
                                  alt={item.jina}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Icon size={18} />
                              )}

                            </div>

                            {/* PRODUCT DETAILS */}

                            <div className="flex-1 min-w-0">

                              <div className="text-sm font-medium truncate">
                                {item.jina}
                              </div>

                              <div className="text-xs text-slate-500">
                                TZS {item.bei.toLocaleString()} / {item.uom}
                              </div>

                              {/* QUANTITY CONTROLS */}

                              <div className="flex items-center gap-1.5 mt-2">

                                <button
                                  type="button"
                                  onClick={() => cart.dec(item.id)}
                                  className="w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 grid place-items-center"
                                  aria-label="Punguza kiasi"
                                >
                                  <Minus size={12} />
                                </button>

                                <span className="text-sm font-bold w-6 text-center">
                                  {item.wingi}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => cart.inc(item.id)}
                                  className="w-7 h-7 rounded-md bg-brand-600 text-white hover:bg-brand-700 grid place-items-center"
                                  aria-label="Ongeza kiasi"
                                >
                                  <Plus size={12} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => cart.remove(item.id)}
                                  className="ml-auto p-1.5 rounded-md text-red-500 hover:bg-red-50"
                                  aria-label="Ondoa bidhaa"
                                >
                                  <Trash2 size={14} />
                                </button>

                              </div>

                            </div>

                            {/* ITEM TOTAL */}

                            <div className="text-sm font-bold self-start whitespace-nowrap">
                              TZS {item.jumla.toLocaleString()}
                            </div>

                          </div>
                        )
                      })
                    )}

                  </div>

                  {/* CART FOOTER */}

                  <div className="p-3 border-t border-slate-100 space-y-2">

                    <div className="flex justify-between text-sm">

                      <span className="font-medium">
                        Jumla
                      </span>

                      <span className="font-bold text-base">
                        TZS {cart.total.toLocaleString()}
                      </span>

                    </div>

                    <div className="grid grid-cols-2 gap-2">

                      <button
                        type="button"
                        onClick={goToProducts}
                        className="px-3 py-2 rounded-lg bg-slate-100 text-sm hover:bg-slate-200 font-medium"
                      >
                        Endelea
                      </button>

                      <button
                        type="button"
                        onClick={goToQuotation}
                        disabled={cart.detailed.length === 0}
                        className="px-3 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1"
                      >
                        Quotation
                        <ArrowRight size={14} />
                      </button>

                    </div>

                  </div>

                </div>
              )}

            </div>
          )}

          {/* ==================================================
              NOTIFICATIONS
          ================================================== */}

          <div
            ref={notifRef}
            className="relative"
          >

            <button
              type="button"
              onClick={toggleNotifications}
              className="relative p-2 rounded-lg hover:bg-slate-100"
              aria-label="Taarifa"
              aria-expanded={notifOpen}
            >

              <Bell size={20} />

              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-4 h-4 px-1 bg-red-500 text-white text-[10px] rounded-full grid place-items-center font-bold">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}

            </button>

            {/* NOTIFICATION DROPDOWN */}

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-[calc(100vw-1.5rem)] sm:w-96 max-w-sm bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-50">

                {/* HEADER */}

                <div className="p-3 border-b border-slate-100 flex justify-between items-center">

                  <div className="font-semibold text-sm flex items-center gap-1.5">

                    Taarifa

                    {unreadCount > 0 && (
                      <span className="text-[10px] bg-brand-600 text-white px-1.5 py-0.5 rounded-full font-bold">
                        {unreadCount}
                      </span>
                    )}

                  </div>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      disabled={markingAll}
                      className="text-xs text-brand-600 hover:underline disabled:opacity-50 inline-flex items-center gap-1"
                    >

                      {markingAll && (
                        <Loader2 size={12} className="animate-spin" />
                      )}

                      Soma zote

                    </button>
                  )}

                </div>

                {/* NOTIFICATION LIST */}

                <div className="max-h-96 overflow-auto divide-y divide-slate-100">

                  {notifLoading ? (
                    <div className="p-8 flex items-center justify-center gap-2 text-sm text-slate-500">

                      <Loader2 size={16} className="animate-spin" />

                      Inapakia...

                    </div>
                  ) : notifList.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">

                      <Bell
                        size={32}
                        className="mx-auto mb-2 text-slate-300"
                      />

                      Hakuna taarifa

                    </div>
                  ) : (
                    notifList.map((notification) => {
                      const Icon =
                        notification.channel === 'email'
                          ? Mail
                          : MessageSquare

                      return (
                        <button
                          type="button"
                          key={notification.id}
                          onClick={() =>
                            handleNotificationClick(notification)
                          }
                          className={`w-full text-left p-3 hover:bg-slate-50 transition ${
                            !notification.read ? 'bg-brand-50/40' : ''
                          }`}
                        >

                          <div className="flex gap-2">

                            <div
                              className={`mt-0.5 shrink-0 ${
                                notification.success
                                  ? 'text-emerald-500'
                                  : 'text-red-500'
                              }`}
                            >
                              <Icon size={16} />
                            </div>

                            <div className="flex-1 min-w-0">

                              <div className="text-sm font-medium flex items-center gap-2">

                                <span className="truncate">
                                  {notification.subject || 'Taarifa'}
                                </span>

                                {!notification.read && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-brand-600 shrink-0" />
                                )}

                              </div>

                              <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                                {notification.message}
                              </div>

                              <div className="text-[10px] text-slate-400 mt-1">
                                {formatDate(notification.created_at)}
                                {' — '}
                                {notification.recipient}
                              </div>

                            </div>

                          </div>

                        </button>
                      )
                    })
                  )}

                </div>

                {/* FOOTER */}

                <div className="p-2 border-t border-slate-100 text-center">

                  <button
                    type="button"
                    onClick={handleViewAllNotifications}
                    className="text-xs text-brand-600 hover:underline"
                  >
                    Ona taarifa zote
                  </button>

                </div>

              </div>
            )}

          </div>

          {/* ==================================================
              PROFILE
          ================================================== */}

          <div
            ref={profileRef}
            className="relative"
          >

            <button
              type="button"
              onClick={toggleProfile}
              className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100"
              aria-label="Wasifu"
              aria-expanded={profileOpen}
            >

              <div className="w-8 h-8 rounded-full bg-brand-600 text-white grid place-items-center text-xs font-bold">
                {initials}
              </div>

              <div className="hidden md:block text-left">

                <div className="text-xs font-semibold leading-tight">
                  {user?.full_name || 'Mtumiaji'}
                </div>

                <div className="text-[10px] text-slate-500 leading-tight">
                  {ROLE_LABEL[role]}
                </div>

              </div>

              <ChevronDown
                size={14}
                className="hidden md:block text-slate-400"
              />

            </button>

            {/* PROFILE DROPDOWN */}

            {profileOpen && (
              <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-50">

                {/* USER DETAILS */}

                <div className="p-3 border-b border-slate-100">

                  <div className="flex items-center gap-3">

                    <div className="w-10 h-10 rounded-full bg-brand-600 text-white grid place-items-center text-sm font-bold">
                      {initials}
                    </div>

                    <div className="min-w-0">

                      <div className="text-sm font-semibold truncate">
                        {user?.full_name || 'Mtumiaji'}
                      </div>

                      <div className="text-xs text-slate-500 truncate">
                        {user?.phone || '—'}
                      </div>

                      <div className="text-[10px] text-brand-600 font-semibold mt-0.5">
                        {ROLE_LABEL[role]}
                      </div>

                    </div>

                  </div>

                </div>

                {/* PROFILE ACTIONS */}

                <div className="p-1">

                  <button
                    type="button"
                    onClick={goToProfile}
                    className="w-full px-3 py-2 flex items-center gap-2 text-sm rounded-lg hover:bg-slate-100"
                  >
                    <User size={16} className="text-slate-500" />
                    Wasifu Wangu
                  </button>

                  <button
                    type="button"
                    onClick={goToSettings}
                    className="w-full px-3 py-2 flex items-center gap-2 text-sm rounded-lg hover:bg-slate-100"
                  >
                    <Settings size={16} className="text-slate-500" />
                    Mipangilio
                  </button>

                  <div className="border-t border-slate-100 my-1" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-3 py-2 flex items-center gap-2 text-sm rounded-lg hover:bg-red-50 text-red-600"
                  >
                    <LogOut size={16} />
                    Toka (Logout)
                  </button>

                </div>

              </div>
            )}

          </div>

        </div>

      </div>

      {/* ==========================================================
          LOGOUT CONFIRMATION MODAL
      ========================================================== */}

      {logoutOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">

          {/* BACKDROP */}

          <button
            type="button"
            aria-label="Funga dirisha"
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm cursor-default"
            onClick={() => setLogoutOpen(false)}
          />

          {/* MODAL */}

          <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">

            <div className="p-5 text-center">

              <div className="w-14 h-14 rounded-full bg-red-50 border border-red-200 grid place-items-center mx-auto">

                <LogOut
                  size={26}
                  className="text-red-600"
                />

              </div>

              <h3 className="font-semibold text-slate-900 mt-3">
                Toka Kwenye Akaunti?
              </h3>

              <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                Una uhakika unataka kutoka kwenye akaunti yako?
                Utahitaji kuingia tena.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2">

                <button
                  type="button"
                  onClick={() => setLogoutOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200"
                >
                  Ghairi
                </button>

                <button
                  type="button"
                  onClick={confirmLogout}
                  className="px-4 py-2.5 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 inline-flex items-center justify-center gap-1.5"
                >
                  <LogOut size={14} />
                  Ndiyo, Toka
                </button>

              </div>

            </div>

          </div>

        </div>
      )}

    </header>
  )
}

// ================================================================
// EXPORT
// ================================================================

export default memo(TopBarInner)
