import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Bell, Menu, Settings, LogOut, Building, User, TrendingUp, TrendingDown, FileText, CheckSquare, Calendar, AlertCircle, ChevronDown } from 'lucide-react'
import BusinessTypeSwitcher from './BusinessTypeSwitcher'
import CreateBusinessTypeModal from './CreateBusinessTypeModal'
import BrandLogo from './BrandLogo'
import { useAuth } from '../hooks/useAuth'
import { useBusinessTypeContext } from '../context/BusinessTypeContext'
import { useGlobalSearch } from '../hooks/useGlobalSearch'
import { createPortal } from 'react-dom'
import { getReceipts } from '../services/receiptService'
import { useTransactions } from '../hooks/useTransactions'
import { useFiscalYear } from '../context/FiscalYearContext'
import {
  getNotificationPreferences,
  NotificationPreferences,
  sendBrowserNotifications
} from '../services/notificationService'

interface HeaderProps {
  onMenuClick: () => void;
}

interface NotificationItem {
  id: string;
  type: 'receipt' | 'transaction' | 'tax' | 'system';
  title: string;
  message: string;
  link?: string;
  date?: string;
  priority: 'high' | 'medium' | 'low';
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const navigate = useNavigate()
  const { user, signOut, loading } = useAuth()
  const { currentBusinessType, businessTypes, switchBusinessType } = useBusinessTypeContext()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showBusinessMenu, setShowBusinessMenu] = useState(false)
  const [businessMenuPos, setBusinessMenuPos] = useState({ top: 0, right: 0 })
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 })
  const [searchTerm, setSearchTerm] = useState('')
  const [isSearchExpanded, setIsSearchExpanded] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferences>(
    getNotificationPreferences(user?.user_metadata)
  )
  const notificationRef = useRef<HTMLDivElement>(null)
  const { selectedYear, setSelectedYear, yearOptions } = useFiscalYear()

  const handleQuickSwitchBusinessType = async (targetType: 'individual' | 'corporation') => {
    if (currentBusinessType?.business_type === targetType) return
    const target = businessTypes.find((bt) => bt.business_type === targetType)
    if (target) {
      await switchBusinessType(target.id)
    } else {
      setShowCreateModal(true)
    }
  }

  const { pages, transactions: searchTransactions } = useGlobalSearch(searchTerm)
  const { transactions: allTransactions } = useTransactions(user?.id, currentBusinessType?.business_type)

  useEffect(() => {
    setNotificationPreferences(getNotificationPreferences(user?.user_metadata))
  }, [user?.user_metadata])

  useEffect(() => {
    const handlePreferencesChanged = (event: Event) => {
      setNotificationPreferences((event as CustomEvent<NotificationPreferences>).detail)
    }

    window.addEventListener('notificationPreferencesChanged', handlePreferencesChanged)
    return () => window.removeEventListener('notificationPreferencesChanged', handlePreferencesChanged)
  }, [])

  // 通知データの取得と生成
  useEffect(() => {
    if (!user || !currentBusinessType) return;

    const fetchNotifications = async () => {
      const newNotifications: NotificationItem[] = [];

      // 1. 未処理のレシート (Inboxにあるもの)
      if (notificationPreferences.transaction) try {
        const receipts = await getReceipts(user.id);
        const pendingReceipts = receipts.filter(r => r.status === 'pending');
        if (pendingReceipts.length > 0) {
          newNotifications.push({
            id: 'receipts-pending',
            type: 'receipt',
            title: '未処理のレシート',
            message: `${pendingReceipts.length}件のレシートが確認待ちです`,
            link: '/receipt-processing',
            priority: 'high'
          });
        }
      } catch (error) {
        console.error('レシート取得エラー:', error);
      }

      // 2. 承認待ちの取引 (AI登録など)
      const pendingTransactions = notificationPreferences.transaction
        ? allTransactions.filter(t => t.approval_status === 'pending')
        : [];
      if (pendingTransactions.length > 0) {
        newNotifications.push({
          id: 'transactions-pending',
          type: 'transaction',
          title: '承認待ちの取引',
          message: `${pendingTransactions.length}件の取引が承認待ちです`,
          link: '/transaction-inbox',
          priority: 'medium'
        });
      }

      // 3. 確定申告期限 (個人事業主の場合)
      if (notificationPreferences.taxDeadline && currentBusinessType.business_type === 'individual') {
        const today = new Date();
        const currentYear = today.getFullYear();
        let deadlineYear = currentYear;
        if (today.getMonth() + 1 <= 3 && today.getDate() <= 15) {
          // そのまま
        } else {
          deadlineYear = currentYear + 1;
        }

        const deadline = new Date(deadlineYear, 2, 15);
        const diffTime = deadline.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays > 0 && diffDays <= 60) {
          newNotifications.push({
            id: 'tax-deadline',
            type: 'tax',
            title: '確定申告期限',
            message: `申告期限まであと${diffDays}日です`,
            link: '/tax-return',
            priority: diffDays <= 14 ? 'high' : 'medium'
          });
        }
      }

      setNotifications(newNotifications);
      if (notificationPreferences.push) {
        sendBrowserNotifications(user.id, newNotifications);
      }
    };

    fetchNotifications();
  }, [
    user,
    currentBusinessType,
    allTransactions,
    notificationPreferences.push,
    notificationPreferences.transaction,
    notificationPreferences.taxDeadline
  ]);

  // クリック外側の検知（通知用）
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut()
      navigate('/')
    } catch (error) {
      console.error('ログアウトエラー:', error)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchTerm.trim()) {
      navigate(`/transaction-history?search=${encodeURIComponent(searchTerm)}`)
      setIsSearchExpanded(false)
      setSearchTerm('')
    }
  }

  const handlePageClick = (path: string) => {
    navigate(path)
    setIsSearchExpanded(false)
    setSearchTerm('')
  }

  const handleTransactionClick = (item: string) => {
    navigate(`/transaction-history?search=${encodeURIComponent(item)}`)
    setIsSearchExpanded(false)
    setSearchTerm('')
  }

  const handleNotificationClick = (link?: string) => {
    if (link) {
      navigate(link);
      setShowNotifications(false);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'receipt': return <FileText className="w-4 h-4 text-primary" />;
      case 'transaction': return <CheckSquare className="w-4 h-4 text-success" />;
      case 'tax': return <Calendar className="w-4 h-4 text-warning" />;
      default: return <AlertCircle className="w-4 h-4 text-text-muted" />;
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#0F172A] border-b border-slate-800/80 md:bg-surface md:border-border h-[52px] sm:h-16 transition-colors duration-200">
        <div className="px-3.5 sm:px-6 lg:px-8 h-full">
          <div className="flex justify-between items-center h-full gap-2 sm:gap-3">
            {/* Left: Mobile Logo / Desktop Workspace Name (ページタイトルはページ内に配置) */}
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
              <Link to="/dashboard" className="md:hidden inline-flex items-center gap-2 shrink-0" aria-label="Ainance ダッシュボード">
                <BrandLogo size={26} variant="mark" surface="dark" />
                <span className="text-[15px] font-bold tracking-tight text-white">Ainance</span>
              </Link>

              <div className="hidden md:block min-w-0">
                <span className="text-sm font-semibold text-text-main tracking-tight truncate block">
                  {currentBusinessType?.company_name || user?.name || (currentBusinessType?.business_type === 'corporation' ? '法人アカウント' : '個人事業主')}
                </span>
              </div>
            </div>

            {/* Right: Clean, minimal controls */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* 1. Search (Desktop) */}
              <div className="hidden lg:block relative">
                <form onSubmit={handleSearch} className={`relative flex items-center transition-all duration-200 ${isSearchExpanded ? 'w-64' : 'w-48'}`}>
                  <Search className="h-4 w-4 text-text-muted absolute left-3 pointer-events-none" />
                  <input
                    id="search-input"
                    type="text"
                    placeholder="取引・ページを検索..."
                    value={searchTerm}
                    onFocus={() => setIsSearchExpanded(true)}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onBlur={() => {
                      setTimeout(() => {
                        if (!searchTerm) setIsSearchExpanded(false);
                      }, 200);
                    }}
                    className="w-full pl-9 pr-3 py-1.5 bg-surface-highlight border border-border rounded-lg text-xs sm:text-sm text-text-main placeholder:text-text-muted focus:outline-none focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                  />
                </form>

                {/* Search Results Dropdown */}
                {isSearchExpanded && searchTerm && (pages.length > 0 || searchTransactions.length > 0) && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-surface border border-border rounded-xl shadow-lg overflow-hidden z-50">
                    {pages.length > 0 && (
                      <div className="py-2">
                        <div className="px-4 py-1 text-[11px] font-semibold text-text-muted uppercase tracking-wider">ページ</div>
                        {pages.map((page) => (
                          <button
                            key={page.path}
                            onClick={() => handlePageClick(page.path)}
                            className="w-full text-left px-4 py-2 hover:bg-surface-highlight flex items-center gap-3 transition-colors"
                          >
                            <div className="p-1.5 rounded-lg bg-primary-light text-primary">
                              <page.icon size={15} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-text-main truncate">{page.title}</div>
                              <div className="text-xs text-text-muted truncate">{page.description}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {pages.length > 0 && searchTransactions.length > 0 && <div className="h-px bg-border mx-2" />}

                    {searchTransactions.length > 0 && (
                      <div className="py-2">
                        <div className="px-4 py-1 text-[11px] font-semibold text-text-muted uppercase tracking-wider">最近の取引</div>
                        {searchTransactions.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => handleTransactionClick(t.item)}
                            className="w-full text-left px-4 py-2 hover:bg-surface-highlight flex items-center gap-3 transition-colors"
                          >
                            <div className={`p-1.5 rounded-lg ${t.type === 'income' ? 'bg-success-light text-success' : 'bg-error-light text-error'}`}>
                              {t.type === 'income' ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-text-main truncate">{t.item}</div>
                              <div className="text-xs text-text-muted truncate">{t.date} • {t.category}</div>
                            </div>
                            <div className={`text-sm font-semibold tabular-nums ${t.type === 'income' ? 'text-success' : 'text-text-main'}`}>
                              {t.amount.toLocaleString()}円
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 2. Fiscal Year Selector */}
              <div className="relative group">
                <div className="flex items-center h-8 px-2.5 rounded-lg bg-white/[0.08] border border-white/15 md:bg-surface md:border-border transition-colors hover:bg-white/[0.14] md:hover:bg-surface-highlight active:scale-[0.98]">
                  <span className="text-xs sm:text-sm font-semibold text-white md:text-text-main tabular-nums mr-1">
                    {selectedYear}
                    <span className="hidden sm:inline">年度</span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-300 md:text-text-muted" />
                </div>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  title="会計年度を選択"
                >
                  {yearOptions.map(y => (
                    <option key={y} value={y} className="bg-surface text-text-main">
                      {y}年度
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. Unified Business Type Switcher (モバイル: プルダウン / デスクトップ: セグメント+メニュー) */}
              {user && (
                <div className="relative">
                  {/* Mobile Pull-down */}
                  <button
                    type="button"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setBusinessMenuPos({ top: rect.bottom + 8, right: Math.max(12, window.innerWidth - rect.right) });
                      setShowBusinessMenu((prev) => !prev);
                    }}
                    className="md:hidden flex items-center h-8 px-2.5 rounded-lg bg-white/[0.08] border border-white/15 text-xs font-semibold text-white hover:bg-white/[0.14] active:bg-white/20 active:scale-[0.98] transition-all"
                    title="個人・法人を切り替え"
                    aria-label="個人・法人を切り替え"
                  >
                    <span className="mr-1">
                      {currentBusinessType?.business_type === 'corporation' ? '法人' : '個人'}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-300 transition-transform ${showBusinessMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Desktop Segmented Switcher */}
                  <div className="hidden md:inline-flex p-0.5 bg-surface-highlight border border-border rounded-lg text-[11px] h-8 items-center">
                    <button
                      type="button"
                      onClick={() => handleQuickSwitchBusinessType('individual')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
                        currentBusinessType?.business_type !== 'corporation'
                          ? 'bg-surface text-text-main font-semibold'
                          : 'text-text-secondary hover:text-text-main font-medium'
                      }`}
                    >
                      <span>個人</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickSwitchBusinessType('corporation')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
                        currentBusinessType?.business_type === 'corporation'
                          ? 'bg-surface text-text-main font-semibold'
                          : 'text-text-secondary hover:text-text-main font-medium'
                      }`}
                    >
                      <span>法人</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setBusinessMenuPos({ top: rect.bottom + 8, right: Math.max(12, window.innerWidth - rect.right) });
                        setShowBusinessMenu((prev) => !prev);
                      }}
                      className="inline-flex px-1 py-1 text-text-muted hover:text-text-main rounded-md transition-colors"
                      title="業態の追加・管理"
                      aria-label="業態の追加・管理"
                    >
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showBusinessMenu ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {showBusinessMenu && createPortal(
                    <>
                      <div
                        className="fixed inset-0 z-[999]"
                        onClick={() => setShowBusinessMenu(false)}
                      />
                      <div
                        className="fixed w-64 bg-surface border border-border rounded-xl shadow-lg z-[1000] p-2 overflow-hidden"
                        style={{
                          top: `${businessMenuPos.top}px`,
                          right: `${businessMenuPos.right}px`
                        }}
                      >
                        <div className="px-2 py-1">
                          <h3 className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">業態の切り替え・管理</h3>
                          <BusinessTypeSwitcher
                            displayMode="inline"
                            onCreateClick={() => {
                              setShowCreateModal(true);
                              setShowBusinessMenu(false);
                            }}
                          />
                        </div>
                      </div>
                    </>,
                    document.body
                  )}
                </div>
              )}

              {/* 4. Notifications */}
              <div className="relative" ref={notificationRef}>
                <button
                  className={`relative p-1.5 sm:p-2 rounded-lg transition-colors border ${showNotifications ? 'bg-primary/20 border-primary/30 text-blue-300 md:bg-primary-light md:border-primary/20 md:text-primary' : 'border-transparent text-slate-300 hover:text-white hover:bg-white/10 md:text-text-secondary md:hover:text-text-main md:hover:bg-surface-highlight'}`}
                  onClick={() => setShowNotifications(!showNotifications)}
                  aria-label="お知らせ"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {notifications.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-error ring-2 ring-[#0F172A] md:ring-surface"></span>
                  )}
                </button>

                {/* Notification Dropdown */}
                {showNotifications && (
                  <div className="fixed top-16 right-4 left-4 w-auto md:absolute md:top-full md:right-0 md:left-auto md:w-80 md:mt-2 bg-surface border border-border rounded-xl shadow-lg overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-text-main">お知らせ</h3>
                      {notifications.length > 0 && (
                        <span className="text-xs font-medium bg-primary-light text-primary px-2 py-0.5 rounded-md">
                          {notifications.length}件
                        </span>
                      )}
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length > 0 ? (
                        <div className="divide-y divide-border">
                          {notifications.map((notification) => (
                            <button
                              key={notification.id}
                              onClick={() => handleNotificationClick(notification.link)}
                              className="w-full text-left px-4 py-3 hover:bg-surface-highlight flex items-start gap-3 transition-colors"
                            >
                              <div className="mt-0.5 p-1.5 rounded-lg bg-surface-highlight border border-border">
                                {getNotificationIcon(notification.type)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-text-main">{notification.title}</div>
                                <div className="text-xs text-text-secondary mt-0.5">{notification.message}</div>
                              </div>
                              {notification.priority === 'high' && (
                                <span className="h-2 w-2 rounded-full bg-error mt-2 flex-shrink-0"></span>
                              )}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="px-4 py-8 text-center text-text-muted">
                          <Bell className="w-7 h-7 mx-auto mb-2 opacity-30" />
                          <p className="text-sm">新しいお知らせはありません</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 5. User Menu (PCのみ表示・モバイルはサイドバーに集約してシンプル化) */}
              <div className="hidden md:block relative">
                {loading ? (
                  <div className="w-8 h-8 rounded-lg bg-surface-highlight flex items-center justify-center animate-pulse">
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : user ? (
                  <>
                    <button
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setMenuPosition({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
                        setShowUserMenu(!showUserMenu);
                      }}
                      className="flex items-center justify-center p-0.5 rounded-lg hover:bg-white/10 md:hover:bg-surface-highlight transition-colors border border-transparent md:hover:border-border"
                      title={currentBusinessType?.company_name || user.name || 'アカウント'}
                      aria-label="アカウントメニュー"
                    >
                      <div className="w-8 h-8 rounded-lg bg-white/15 md:bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center">
                        {currentBusinessType?.business_type === 'corporation' ? (
                          <Building className="w-4 h-4" />
                        ) : (
                          <User className="w-4 h-4" />
                        )}
                      </div>
                    </button>

                    {showUserMenu && createPortal(
                      <>
                        <div
                          className="fixed inset-0 z-[999]"
                          onClick={() => setShowUserMenu(false)}
                        />
                        <div
                          className="fixed w-56 bg-surface border border-border rounded-xl shadow-lg z-[1000] py-1.5 overflow-hidden"
                          style={{
                            top: `${menuPosition.top}px`,
                            right: `${menuPosition.right}px`
                          }}
                        >
                          <div className="px-4 py-3 border-b border-border bg-surface-highlight">
                            <div className="text-sm font-semibold text-text-main">{user?.name}</div>
                            <div className="text-xs text-text-muted truncate">{user?.email}</div>
                          </div>

                          <div className="p-1.5">
                            <Link
                              to="/account-settings"
                              className="flex items-center px-3 py-2 text-sm text-text-secondary hover:bg-surface-highlight hover:text-text-main rounded-lg transition-colors"
                              onClick={() => setShowUserMenu(false)}
                            >
                              <Settings className="w-4 h-4 mr-2.5" />
                              アカウント設定
                            </Link>
                            <button
                              onClick={() => {
                                setShowUserMenu(false)
                                handleSignOut()
                              }}
                              className="flex items-center w-full px-3 py-2 text-sm text-error hover:bg-error-light rounded-lg transition-colors"
                            >
                              <LogOut className="w-4 h-4 mr-2.5" />
                              ログアウト
                            </button>
                          </div>
                        </div>
                      </>,
                      document.body
                    )}
                  </>
                ) : (
                  <Link
                    to="/login"
                    className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-primary text-white hover:bg-primary-hover transition-colors text-xs sm:text-sm font-medium"
                  >
                    <User className="w-4 h-4" />
                    <span>ログイン</span>
                  </Link>
                )}
              </div>
              {/* 6. Mobile Menu Button (Right Edge) */}
              <button
                onClick={onMenuClick}
                className="md:hidden inline-flex items-center justify-center w-9 h-9 -mr-1 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors shrink-0 active:scale-95"
                aria-label="メニューを開く"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>
      <CreateBusinessTypeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </>
  )
}

export default Header
