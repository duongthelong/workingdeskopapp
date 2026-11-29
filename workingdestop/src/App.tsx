import { CalendarView } from './components/CalendarView';
import { DossierShelfView } from './components/DossierShelfView';
import { OverviewDeskView } from './components/OverviewDeskView';
import { TopBar } from './components/TopBar';
import { VisionBoardView } from './components/VisionBoardView';
import { DeskProvider, useDesk } from './context/DeskContext';

function DeskShell() {
  const { activeTab, toastMessage } = useDesk();

  return (
    <div className="min-h-screen bg-[#18120F] text-[#F4ECE1]">
      <TopBar />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {activeTab === 'overview' && <OverviewDeskView />}
        {activeTab === 'dossiers' && <DossierShelfView />}
        {activeTab === 'calendar' && <CalendarView />}
        {activeTab === 'vision' && <VisionBoardView />}
      </main>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-[#E59A38]/40 bg-[#281F1A] px-4 py-3 text-xs font-medium text-[#F4ECE1] shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <DeskProvider>
      <DeskShell />
    </DeskProvider>
  );
}
