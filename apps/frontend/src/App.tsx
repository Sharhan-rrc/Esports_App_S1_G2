import { configureSession } from "./repositories/http.ts";
import { useLayoutEffect, useState } from "react";
import { SignInButton, SignUpButton, UserButton, useAuth } from "@clerk/react";
import { ChartNoAxesColumnIncreasing, House, UserRound } from "lucide-react";
import Dashboard from "./components/dashboard/Dashboard";
import Leaderboard from "./components/leaderboard/Leaderboard";
import Profile from "./components/profile/Profile";
import "./App.css";
type View = "dashboard" | "leaderboard" | "profile";
export default function App() {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  useLayoutEffect(() => { configureSession(userId ?? null, getToken); }, [userId, getToken]);
  const [view, setView] = useState<View>("dashboard");
  const sections = [
    { id: "dashboard" as const, label: "Dashboard", icon: <House aria-hidden="true" /> },
    { id: "leaderboard" as const, label: "Leaderboard", icon: <ChartNoAxesColumnIncreasing aria-hidden="true" /> },
    ...(isSignedIn ? [{ id: "profile" as const, label: "Profile", icon: <UserRound aria-hidden="true" /> }] : []),
  ];
  return <main className="app-shell">
    <aside className="app-sidebar">
      <div className="app-brand"><span className="app-brand__name">Esports App</span></div>
      <nav className="app-nav" aria-label="App sections">{sections.map(section =>
        <button key={section.id} type="button" aria-current={view === section.id ? "page" : undefined}
          className={"app-nav__button" + (view === section.id ? " app-nav__button--active" : "")}
          onClick={() => setView(section.id)}>{section.icon}<span>{section.label}</span></button>
      )}</nav>
      {!isLoaded ? <p role="status">Loading account…</p> : isSignedIn ? <UserButton /> :
        <div><SignInButton mode="modal"><button type="button">Sign in</button></SignInButton>
        <SignUpButton mode="modal"><button type="button">Create account</button></SignUpButton></div>}
    </aside>
    <section className="app-content" key={userId ?? "guest"}>
      {view === "dashboard" && <Dashboard />}
      {view === "leaderboard" && <Leaderboard />}
      {view === "profile" && (isSignedIn ? <Profile /> : <p>Sign in to view your Profile.</p>)}
    </section>
  </main>;
}
