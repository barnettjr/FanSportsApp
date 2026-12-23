import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { PlayerDrawer } from './components/PlayerDrawer';
import { SyncSettingsModal } from './components/SyncSettingsModal';
import { DashboardView } from './views/DashboardView';
import { RosterView } from './views/RosterView';
import { WaiversView } from './views/WaiversView';
import { KeepersView } from './views/KeepersView';
import { TradeLabView } from './views/TradeLabView';
import { NotesView } from './views/NotesView';

function ActiveView() {
  const { activeTab } = useApp();
  switch (activeTab) {
    case 'dashboard':
      return <DashboardView />;
    case 'roster':
      return <RosterView />;
    case 'waivers':
      return <WaiversView />;
    case 'keepers':
      return <KeepersView />;
    case 'trades':
      return <TradeLabView />;
    case 'notes':
      return <NotesView />;
  }
}

export function App() {
  return (
    <AppProvider>
      <Layout>
        <ActiveView />
      </Layout>
      <PlayerDrawer />
      <SyncSettingsModal />
    </AppProvider>
  );
}

export default App;
