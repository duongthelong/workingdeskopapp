import { LogOut, RefreshCw } from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import type { DeskTab } from '../types/desk';

const NAV_ITEMS: { id: DeskTab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan bàn' },
  { id: 'dossiers', label: 'Tập hồ sơ' },
  { id: 'calendar', label: 'Lịch trình' },
  { id: 'vision', label: 'Bảng tầm nhìn' },
];

export function TopBar() {
  const {
    activeTab,
    setActiveTab,
    googleUser,
    needsGoogleAuth,
    isLoggingIn,
    isSyncingCalendar,
    handleGoogleSignIn,
    handleGoogleLogout,
    syncGoogleCalendar,
  } = useDesk();

  return (
    <header className="sticky top-0 z-30 border-b border-[#F4ECE1]/10 bg-[#18120F]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className="font-display text-xl font-semibold tracking-tight text-[#F4ECE1] whitespace-nowrap shrink-0 transition-colors hover:text-[#E59A38]"
        >
          Bàn Làm Việc
        </button>

        {/* Zone 2: 4 clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#E59A38]'
                    : 'text-[#B5A596] hover:text-[#F4ECE1]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[#E59A38]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Google Calendar Sign-In / Account Action */}
        <div className="flex items-center gap-2 shrink-0">
          {needsGoogleAuth ? (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoggingIn}
              className="gsi-material-button"
            >
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isLoggingIn ? 'Đang kết nối...' : 'Sign in with Google'}
                </span>
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-[#F4ECE1]/15 bg-[#281F1A] px-3 py-1.5">
              <span className="max-w-[140px] truncate text-xs font-medium text-[#F4ECE1]">
                {googleUser?.displayName || googleUser?.email || 'Đã kết nối Google'}
              </span>
              <button
                type="button"
                onClick={() => void syncGoogleCalendar()}
                disabled={isSyncingCalendar}
                title="Đồng bộ Google Calendar ngay"
                className="rounded p-1 text-[#E59A38] transition-colors hover:bg-[#F4ECE1]/10 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncingCalendar ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => void handleGoogleLogout()}
                title="Đăng xuất Google Calendar"
                className="rounded p-1 text-[#B5A596] transition-colors hover:bg-[#F4ECE1]/10 hover:text-[#F4ECE1]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile compact single-line nav */}
      <nav
        className="flex md:hidden items-center justify-around border-t border-[#F4ECE1]/10 px-3 py-2"
        aria-label="Điều hướng di động"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active ? 'text-[#E59A38]' : 'text-[#B5A596]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
