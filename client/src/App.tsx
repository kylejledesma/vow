import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useMe, useRealtimeInvalidation } from './hooks/useMe';
import { ThemeProvider } from './theme/ThemeProvider';
import { TabBar } from './components/TabBar';
import { LoadingState } from './components/Common';
import { JoinFlow } from './pages/join/JoinFlow';
import { Landing } from './pages/Landing';
import { Home } from './pages/Home';
import { PostAnnouncement } from './pages/PostAnnouncement';
import { ChatList } from './pages/chat/ChatList';
import { ChatThread } from './pages/chat/ChatThread';
import { Schedule } from './pages/Schedule';
import { AddEvent } from './pages/AddEvent';
import { Tasks } from './pages/Tasks';
import { More } from './pages/More';
import { People } from './pages/People';
import { InviteSomeone } from './pages/InviteSomeone';
import { Venue } from './pages/Venue';
import { Music } from './pages/Music';
import { Settings } from './pages/Settings';

export function App() {
  const location = useLocation();
  const { data: me, isLoading, isError } = useMe();

  if (location.pathname.startsWith('/join/')) {
    return (
      <div className="app-shell">
        <Routes>
          <Route path="/join/:token" element={<JoinFlow loggedIn={!!me} />} />
        </Routes>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="app-shell">
        <LoadingState />
      </div>
    );
  }

  if (isError || !me) {
    return (
      <div className="app-shell">
        <Landing />
      </div>
    );
  }

  return (
    <ThemeProvider initialTheme={me.wedding.theme}>
      <SignedInApp />
    </ThemeProvider>
  );
}

function SignedInApp() {
  useRealtimeInvalidation();
  const { data: me } = useMe();
  const unreadTotal = me ? Object.values(me.unreadByChannel).reduce((a, b) => a + b, 0) : 0;

  return (
    <div className="app-shell">
      <div className="flex-1 min-h-0 pb-2 flex flex-col">
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<Home />} />
          <Route path="/post" element={<PostAnnouncement />} />
          <Route path="/chat" element={<ChatList />} />
          <Route path="/chat/:channelId" element={<ChatThread />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/schedule/add" element={<AddEvent />} />
          <Route path="/schedule/:eventId/edit" element={<AddEvent />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/more" element={<More />} />
          <Route path="/people" element={<People />} />
          <Route path="/invite" element={<InviteSomeone />} />
          <Route path="/venue" element={<Venue />} />
          <Route path="/music" element={<Music />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </div>
      <TabBar unreadTotal={unreadTotal} />
    </div>
  );
}
