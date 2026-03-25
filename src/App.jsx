import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  Trophy, Crosshair, Zap, Clock, Play, Shield, Activity, 
  Target, Award, Crown, Flame, Home, User, Swords, Flag, 
  History, Radio, ChevronRight, Sparkles, AlertTriangle, Plus, Star
} from 'lucide-react';

// --- CONSTANTS & MOCK DATA ---
const GAME_DURATION = 30; // seconds
const DAY_MS = 86400000;
const MAX_BONUS_TIME = 6; // Max seconds gained per round

const FACTIONS = [
  { id: 'f1', name: 'Neon Syndicate', color: 'text-cyan-400', bg: 'bg-cyan-500', glow: 'shadow-[0_0_15px_rgba(6,182,212,0.6)]', border: 'border-cyan-500' },
  { id: 'f2', name: 'Void Walkers', color: 'text-purple-400', bg: 'bg-purple-500', glow: 'shadow-[0_0_15px_rgba(168,85,247,0.6)]', border: 'border-purple-500' },
  { id: 'f3', name: 'Crimson Vanguard', color: 'text-rose-400', bg: 'bg-rose-500', glow: 'shadow-[0_0_15px_rgba(244,63,94,0.6)]', border: 'border-rose-500' }
];

const INITIAL_PLAYERS = [
  { id: 'p1', nickname: 'ShadowStriker', factionId: 'f2', highScore: 4250, totalScore: 125000, appearances: 12, maxCombo: 24, lastPlayed: Date.now() - 10000, title: 'Elite Agent', lastScore: 4100 },
  { id: 'p2', nickname: 'NeonNinja', factionId: 'f1', highScore: 3800, totalScore: 89000, appearances: 8, maxCombo: 15, lastPlayed: Date.now() - 50000, title: 'Speed Demon', lastScore: 3600 },
  { id: 'p3', nickname: 'VoidWalker', factionId: 'f2', highScore: 6100, totalScore: 210000, appearances: 24, maxCombo: 42, lastPlayed: Date.now() - 360000, title: 'Combo God', lastScore: 5900 },
  { id: 'p4', nickname: 'AetherBlade', factionId: 'f3', highScore: 2900, totalScore: 45000, appearances: 5, maxCombo: 11, lastPlayed: Date.now() - (DAY_MS * 2), title: 'Grunt', lastScore: 2900 },
  { id: 'p5', nickname: 'CyberPunk99', factionId: 'f1', highScore: 4850, totalScore: 185000, appearances: 18, maxCombo: 31, lastPlayed: Date.now() - 150000, title: 'Sharpshooter', lastScore: 4700 }
];

const INITIAL_FEED = [
  { id: 'm1', nickname: 'VoidWalker', score: 6100, timestamp: Date.now() - 120000, title: 'Combo God' },
  { id: 'm2', nickname: 'ShadowStriker', score: 3950, timestamp: Date.now() - 300000, title: 'Grunt' },
  { id: 'm3', nickname: 'NeonNinja', score: 3800, timestamp: Date.now() - 720000, title: 'Speed Demon' }
];

const INITIAL_MATCH_HISTORY = [
  { id: 'h1', userId: 'p5', score: 4850, accuracy: 96, maxCombo: 31, date: Date.now() - 150000 }
];

const generateId = () => Math.random().toString(36).substr(2, 9);

const getRelativeTime = (ts) => {
  const diffMs = Date.now() - ts;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return `${Math.floor(diffHrs / 24)}d ago`;
};

// --- MAIN APP ---
export default function App() {
  const [route, setRoute] = useState('HOME');
  const [players, setPlayers] = useState([]);
  const [feed, setFeed] = useState([]);
  const [matchHistory, setMatchHistory] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [gameStats, setGameStats] = useState(null);

  useEffect(() => {
    const savedPlayers = localStorage.getItem('guildrush_arcade_v7_players');
    setPlayers(savedPlayers ? JSON.parse(savedPlayers) : INITIAL_PLAYERS);
    const savedFeed = localStorage.getItem('guildrush_arcade_v7_feed');
    setFeed(savedFeed ? JSON.parse(savedFeed) : INITIAL_FEED);
    const savedHistory = localStorage.getItem('guildrush_arcade_v7_history');
    setMatchHistory(savedHistory ? JSON.parse(savedHistory) : INITIAL_MATCH_HISTORY);
  }, []);

  useEffect(() => {
    if (players.length > 0) localStorage.setItem('guildrush_arcade_v7_players', JSON.stringify(players));
    if (feed.length > 0) localStorage.setItem('guildrush_arcade_v7_feed', JSON.stringify(feed));
    if (matchHistory.length > 0) localStorage.setItem('guildrush_arcade_v7_history', JSON.stringify(matchHistory));
  }, [players, feed, matchHistory]);

  const handleLogin = (nickname, factionId) => {
    let user = players.find(p => p.nickname.toLowerCase() === nickname.toLowerCase());
    if (!user) {
      user = { id: generateId(), nickname, factionId, highScore: 0, totalScore: 0, appearances: 0, maxCombo: 0, lastPlayed: Date.now(), title: 'Rookie', lastScore: 0 };
      setPlayers(prev => [...prev, user]);
    }
    setCurrentUser(user);
    setRoute('GAME');
  };

  const handleGameEnd = (stats) => {
    const now = Date.now();
    let earnedTitle = 'Grunt';
    if (stats.accuracy >= 95 && stats.hits > 15) earnedTitle = 'Sharpshooter';
    else if (stats.maxCombo >= 30) earnedTitle = 'Combo God';
    else if (stats.score > 5000) earnedTitle = 'Elite Agent';
    else if (stats.hits > 45) earnedTitle = 'Speed Demon';

    const awards = [];
    if (stats.misses === 0 && stats.hits > 10) awards.push('Clean Run');
    if (stats.maxCombo >= 20) awards.push('Combo Specialist');
    if (stats.accuracy >= 90 && stats.hits > 20) awards.push('Accuracy Beast');
    if (stats.score >= 4000) awards.push('Faction Carry');

    const isPB = stats.score > (currentUser.highScore || 0);
    const isGlobalHigh = players.length > 0 && players.every(p => stats.score >= p.highScore);
    const previousScore = currentUser.lastScore || 0;

    const finalStats = { ...stats, title: earnedTitle, isPB, isGlobalHigh, previousScore, awards };
    setGameStats(finalStats);
    
    const updatedUser = {
      ...currentUser,
      highScore: Math.max(currentUser.highScore, finalStats.score),
      totalScore: currentUser.totalScore + finalStats.score,
      appearances: currentUser.appearances + 1,
      maxCombo: Math.max(currentUser.maxCombo || 0, finalStats.maxCombo),
      lastPlayed: now,
      title: earnedTitle,
      lastScore: finalStats.score
    };

    setPlayers(prev => {
      const exists = prev.some(p => p.id === currentUser.id);
      return exists ? prev.map(p => p.id === currentUser.id ? updatedUser : p) : [...prev, updatedUser];
    });
    
    setCurrentUser(updatedUser);

    setFeed(prev => [{ id: generateId(), nickname: currentUser.nickname, score: finalStats.score, timestamp: now, title: earnedTitle }, ...prev].slice(0, 10));
    setMatchHistory(prev => [{ id: generateId(), userId: currentUser.id, score: finalStats.score, accuracy: finalStats.accuracy, maxCombo: finalStats.maxCombo, date: now }, ...prev].slice(0, 50));
    
    setRoute('RESULTS');
  };

  return (
    <div className="min-h-screen bg-[#050505] text-slate-200 font-sans selection:bg-cyan-500/30 flex flex-col overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,#000_20%,transparent_100%)]"></div>
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-cyan-900/20 blur-[150px] mix-blend-screen"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-rose-900/15 blur-[150px] mix-blend-screen"></div>
      </div>

      <header className="relative z-20 border-b border-white/5 bg-black/80 backdrop-blur-md shadow-lg">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setRoute('HOME')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-rose-600 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)] group-hover:scale-110 transition-transform">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-black text-2xl tracking-tighter text-white uppercase italic group-hover:text-cyan-400 transition-colors">GuildRush</span>
          </div>
          <nav className="flex items-center gap-1 sm:gap-2">
            <NavBtn icon={<Home/>} label="Hub" isActive={route==='HOME'} onClick={() => setRoute('HOME')} />
            <NavBtn icon={<Trophy/>} label="Ranks" isActive={route==='LEADERBOARD'} onClick={() => setRoute('LEADERBOARD')} />
            {currentUser && <NavBtn icon={<User/>} label="Profile" isActive={route==='PROFILE'} onClick={() => setRoute('PROFILE')} />}
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col overflow-y-auto overflow-x-hidden p-4 md:p-6">
        <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col">
          {route === 'HOME' && <HomeView setRoute={setRoute} players={players} feed={feed} matchHistory={matchHistory} />}
          {route === 'LOGIN' && <LoginView onLogin={handleLogin} setRoute={setRoute} />}
          {route === 'GAME' && <GameView player={currentUser} onEnd={handleGameEnd} setRoute={setRoute} />}
          {route === 'RESULTS' && <ResultsView stats={gameStats} player={currentUser} setRoute={setRoute} />}
          {route === 'LEADERBOARD' && <LeaderboardView players={players} currentUser={currentUser} />}
          {route === 'PROFILE' && <ProfileView user={currentUser} setRoute={setRoute} setCurrentUser={setCurrentUser} matchHistory={matchHistory.filter(m => m.userId === currentUser?.id)} players={players} />}
        </div>
      </main>
    </div>
  );
}

function NavBtn({ icon, label, isActive, onClick }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2 px-3 py-2 rounded-lg font-black text-xs sm:text-sm uppercase tracking-wider transition-all ${isActive ? 'bg-white/10 text-white shadow-inner' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
      {React.cloneElement(icon, { className: "w-4 h-4" })}<span className="hidden sm:block">{label}</span>
    </button>
  );
}

// --- VIEWS ---

function HomeView({ setRoute, players, feed, matchHistory }) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 10000);
    return () => clearInterval(timer);
  }, []);

  const sortedPlayers = [...players].sort((a,b) => b.highScore - a.highScore);
  const topPlayer = sortedPlayers[0];
  const factionScores = FACTIONS.map(f => ({ ...f, score: players.filter(p => p.factionId === f.id).reduce((sum, p) => sum + p.totalScore, 0) })).sort((a, b) => b.score - a.score);
  const topFaction = factionScores[0];

  const todaysMatches = matchHistory.filter(m => (Date.now() - m.date) < DAY_MS && m.score > 0);
  const bestAccMatch = [...todaysMatches].sort((a,b) => {
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    return b.score - a.score;
  })[0];
  const bestAccPlayer = players.find(p => p.id === bestAccMatch?.userId);

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-8 lg:gap-12 items-center lg:items-stretch justify-center animate-in fade-in duration-500">
      <div className="flex-1 w-full max-w-2xl text-center lg:text-left flex flex-col justify-center space-y-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-rose-500/10 border border-rose-500/30 rounded-full text-rose-400 text-xs font-black tracking-widest uppercase mx-auto lg:mx-0 shadow-[0_0_20px_rgba(244,63,94,0.2)]">
          <Radio className="w-3 h-3 animate-pulse" /> Live: Alpha Strike Tournament
        </div>
        
        <h1 className="text-6xl md:text-[6rem] font-black text-white leading-[0.85] tracking-tighter uppercase italic drop-shadow-2xl">
          Faction <br className="hidden lg:block"/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-rose-500">Battles</span>
        </h1>
        
        <p className="text-lg md:text-xl text-slate-400 font-bold max-w-lg mx-auto lg:mx-0">
          The ultimate community reflex arena. Drop in, dodge traps, chain combos, and claim the high score for your faction.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start pt-4">
          <button onClick={() => setRoute('LOGIN')} className="px-10 py-5 bg-white text-black text-xl font-black uppercase italic tracking-wider rounded-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(255,255,255,0.4)] group">
            <Play className="w-6 h-6 fill-current group-hover:text-rose-500 transition-colors" /> Play Now
          </button>
          <button onClick={() => setRoute('LEADERBOARD')} className="px-8 py-5 bg-black/40 border-2 border-white/10 hover:border-white/30 hover:bg-white/5 text-white text-lg font-black uppercase italic tracking-wider rounded-xl transition-all flex items-center justify-center gap-3 backdrop-blur-sm">
            <Trophy className="w-5 h-5 text-yellow-400" /> Leaderboard
          </button>
        </div>

        <div className="mt-8 bg-gradient-to-r from-cyan-900/40 to-black border border-cyan-500/30 rounded-2xl p-5 text-left max-w-lg mx-auto lg:mx-0 flex items-center gap-4">
          <div className="w-12 h-12 bg-cyan-500/20 rounded-xl flex items-center justify-center"><Target className="w-6 h-6 text-cyan-400"/></div>
          <div>
            <h4 className="font-black text-white uppercase italic tracking-wider text-sm">Daily Bounty</h4>
            <p className="text-slate-400 text-xs font-bold mt-1">Survive 30 seconds with 100% accuracy. Reward: +2000 Faction Pts.</p>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-[420px] flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-black/60 border border-yellow-500/30 rounded-2xl p-5 backdrop-blur-xl shadow-[0_0_20px_rgba(250,204,21,0.1)] relative overflow-hidden">
            <div className="absolute -top-4 -right-4 w-16 h-16 bg-yellow-500/20 rounded-full blur-xl"></div>
            <h3 className="font-black text-yellow-400 uppercase tracking-widest text-[10px] mb-2 flex items-center gap-1"><Crown className="w-3 h-3"/> Global MVP</h3>
            <div className="font-black text-xl text-white truncate">{topPlayer?.nickname || 'N/A'}</div>
            <div className="text-2xl font-black text-yellow-400 tabular-nums mt-1">{topPlayer?.highScore?.toLocaleString() || '0'}</div>
          </div>
          <div className={`bg-black/60 border ${topFaction?.border || 'border-slate-500'}/30 rounded-2xl p-5 backdrop-blur-xl shadow-xl relative overflow-hidden`}>
            <div className={`absolute -top-4 -right-4 w-16 h-16 ${topFaction?.bg || 'bg-slate-500'} opacity-20 rounded-full blur-xl`}></div>
            <h3 className={`font-black ${topFaction?.color || 'text-slate-400'} uppercase tracking-widest text-[10px] mb-2 flex items-center gap-1`}><Flag className="w-3 h-3"/> Top Faction</h3>
            <div className="font-black text-xl text-white truncate">{topFaction?.name || 'N/A'}</div>
            <div className="text-2xl font-black text-white tabular-nums mt-1">{topFaction?.score?.toLocaleString() || '0'}</div>
          </div>
        </div>

        <div className="bg-black/60 border border-fuchsia-500/30 rounded-2xl p-4 backdrop-blur-xl shadow-xl flex items-center justify-between">
           <div>
              <h3 className="font-black text-fuchsia-400 uppercase tracking-widest text-[10px] mb-1 flex items-center gap-1"><Crosshair className="w-3 h-3"/> Sharpest Agent Today</h3>
              <div className="font-black text-lg text-white truncate">{bestAccPlayer?.nickname || 'N/A'}</div>
           </div>
           <div className="text-2xl font-black text-fuchsia-400 tabular-nums">{bestAccMatch?.accuracy || 0}%</div>
        </div>

        <div className="bg-black/60 border border-white/10 rounded-2xl p-5 backdrop-blur-xl shadow-xl flex-1 min-h-[220px] flex flex-col">
          <h3 className="font-black text-white uppercase italic tracking-wider mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-rose-400 animate-pulse"/> Battle Feed
          </h3>
          <div className="space-y-3 flex-1 overflow-y-auto pr-2">
            {feed.length > 0 ? feed.map((item) => (
              <div key={item.id} className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                <div>
                  <div className="font-bold text-slate-200 text-sm flex items-center gap-2">
                    {item.nickname}
                    <span className="text-[9px] px-1.5 py-0.5 bg-black/50 text-slate-400 rounded-sm uppercase tracking-widest">{item.title}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest">{getRelativeTime(item.timestamp)}</span>
                </div>
                <span className="font-black text-cyan-400 text-lg tabular-nums">+{item.score.toLocaleString()}</span>
              </div>
            )) : <div className="text-center text-slate-500 text-sm py-4">Waiting for first drop...</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function LoginView({ onLogin, setRoute }) {
  const [nickname, setNickname] = useState('');
  const [faction, setFaction] = useState(FACTIONS[0].id);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (nickname.trim().length >= 3) onLogin(nickname.trim(), faction);
  };

  return (
    <div className="flex-1 flex items-center justify-center animate-in zoom-in-95 duration-300">
      <div className="w-full max-w-md bg-black/80 border border-white/10 rounded-[2rem] p-8 md:p-10 backdrop-blur-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-rose-500"></div>
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
            <Swords className="w-8 h-8 text-cyan-400" />
          </div>
          <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">Quick Join</h2>
          <p className="text-slate-400 text-sm mt-1 font-bold">Enter the arena in seconds.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Agent Callsign</label>
            <input type="text" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="e.g. ShadowStriker" className="w-full bg-black/50 border-2 border-white/10 rounded-xl px-5 py-4 text-white text-xl font-black uppercase focus:outline-none focus:border-cyan-500 focus:shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all" autoFocus maxLength={12} />
          </div>
          <div className="space-y-2">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Pledge Faction</label>
             <div className="grid grid-cols-1 gap-3">
               {FACTIONS.map(f => (
                 <button key={f.id} type="button" onClick={() => setFaction(f.id)} className={`flex items-center gap-3 p-4 rounded-xl border-2 font-black uppercase tracking-wider transition-all ${faction === f.id ? `bg-white/10 ${f.border} text-white ${f.glow}` : 'border-white/5 bg-black hover:border-white/20 text-slate-500 hover:text-slate-300'}`}>
                   <div className={`w-4 h-4 rounded-full ${f.bg} ${faction === f.id ? 'animate-pulse' : ''}`}></div>{f.name}
                 </button>
               ))}
             </div>
          </div>
          <div className="pt-4 flex gap-3">
            <button type="button" onClick={() => setRoute('HOME')} className="px-6 py-4 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-wider rounded-xl transition-colors">Back</button>
            <button type="submit" disabled={nickname.trim().length < 3} className="flex-1 py-4 bg-white hover:bg-slate-200 disabled:opacity-50 text-black font-black text-lg uppercase italic tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,255,255,0.2)]">
              Play Now <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function GameView({ player, onEnd, setRoute }) {
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [isPlaying, setIsPlaying] = useState(false);
  const [countdown, setCountdown] = useState(3);
  
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [bonusTimeGained, setBonusTimeGained] = useState(0);
  
  const [targets, setTargets] = useState([]);
  const [particles, setParticles] = useState([]); 
  const [ripples, setRipples] = useState([]);
  const [screenEffect, setScreenEffect] = useState(''); 
  const [milestoneBanner, setMilestoneBanner] = useState('');
  
  const gameAreaRef = useRef(null);

  useEffect(() => {
    if (!player) setRoute('HOME');
  }, [player, setRoute]);

  const currentMultiplier = 1 + Math.floor(combo / 10) * 0.5;
  
  let phase = 'WARMUP';
  if (timeLeft <= 20 && timeLeft > 10) phase = 'PRESSURE';
  if (timeLeft <= 10 && timeLeft > 5) phase = 'DANGER';
  if (timeLeft <= 5) phase = 'BURST';

  const isIntense = phase === 'DANGER' || phase === 'BURST';

  useEffect(() => {
    if (countdown > 0) { const timer = setTimeout(() => setCountdown(c => c - 1), 1000); return () => clearTimeout(timer); } 
    else if (countdown === 0 && !isPlaying) setIsPlaying(true);
  }, [countdown, isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;
    if (timeLeft <= 0) { setIsPlaying(false); onEnd({ score, hits, misses, maxCombo: Math.max(maxCombo, combo), accuracy: hits+misses===0?0:Math.round((hits/(hits+misses))*100) }); return; }
    const timer = setTimeout(() => setTimeLeft(t => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [isPlaying, timeLeft, onEnd, score, hits, misses, maxCombo, combo]);

  useEffect(() => {
    if (timeLeft === 5 && isPlaying) {
      showMilestone('FINAL BURST!');
      triggerEffect('shake-red');
    }
  }, [timeLeft, isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;
    
    let spawnRate = 600;
    let pFast = 0, pGold = 0, pTrap = 0, pTime = 0;

    if (phase === 'WARMUP') { spawnRate = 600; pFast = 0.1; }
    else if (phase === 'PRESSURE') { spawnRate = 450; pFast = 0.2; pGold = 0.05; pTrap = 0.1; pTime = bonusTimeGained < MAX_BONUS_TIME && timeLeft > 10 ? 0.05 : 0; }
    else if (phase === 'DANGER') { spawnRate = 350; pFast = 0.3; pGold = 0.1; pTrap = 0.15; pTime = bonusTimeGained < MAX_BONUS_TIME && timeLeft > 10 ? 0.05 : 0; }
    else if (phase === 'BURST') { spawnRate = 250; pFast = 0.4; pGold = 0.25; pTrap = 0.1; pTime = 0; }
    
    const interval = setInterval(() => {
      setTargets(prev => {
        if (prev.length >= (phase === 'BURST' ? 10 : 8)) return prev;
        
        const rand = Math.random();
        let type = 'normal';
        let lifespan = phase === 'WARMUP' ? 1600 : phase === 'PRESSURE' ? 1300 : phase === 'DANGER' ? 1000 : 800;
        
        if (rand < pTime && timeLeft >= 10) { type = 'time'; lifespan *= 0.8; }
        else if (rand < pTime + pTrap) { type = 'trap'; lifespan *= 1.2; }
        else if (rand < pTime + pTrap + pGold) { type = 'gold'; lifespan *= 0.6; } 
        else if (rand < pTime + pTrap + pGold + pFast) { type = 'fast'; lifespan *= 0.7; }
        
        lifespan = Math.max(lifespan, 400);

        let x = 0, y = 0;
        let validPos = false;
        let attempts = 0;
        
        while (!validPos && attempts < 10) {
          x = 10 + Math.random() * 80; 
          y = 10 + Math.random() * 80;
          validPos = true;
          
          for (let t of prev) {
            const dist = Math.sqrt(Math.pow(t.x - x, 2) + Math.pow(t.y - y, 2));
            const reqDist = (type === 'trap' && (t.type === 'gold' || t.type === 'time')) || 
                            (t.type === 'trap' && (type === 'gold' || type === 'time')) ? 28 : 15;
            
            if (dist < reqDist) {
              validPos = false;
              break;
            }
          }
          attempts++;
        }
        
        if (!validPos) return prev; 

        return [...prev, { 
          id: generateId(), 
          x, 
          y, 
          type, 
          expiresAt: Date.now() + lifespan,
          armedAt: type === 'trap' ? Date.now() + 600 : Date.now()
        }];
      });
    }, spawnRate);
    return () => clearInterval(interval);
  }, [isPlaying, timeLeft, phase, bonusTimeGained]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      const now = Date.now();
      setTargets(prev => {
        const remaining = prev.filter(t => t.expiresAt > now);
        const expired = prev.filter(t => t.expiresAt <= now);
        
        const missedStandard = expired.filter(t => t.type !== 'trap' && t.type !== 'time').length;
        if (missedStandard > 0) {
          setMisses(m => m + missedStandard);
          setCombo(0);
          triggerEffect('shake-red');
        }
        return remaining;
      });
    }, 50);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const triggerEffect = (effect) => {
    setScreenEffect(effect);
    setTimeout(() => setScreenEffect(''), 200);
  };

  const showMilestone = (text) => {
    setMilestoneBanner(text);
    setTimeout(() => setMilestoneBanner(''), 1000);
  };

  const spawnText = (x, y, text, customClass) => {
    const id = generateId();
    setParticles(prev => [...prev, { id, x, y, text, customClass }]);
    setTimeout(() => setParticles(prev => prev.filter(p => p.id !== id)), 800);
  };

  const spawnRipple = (x, y, color) => {
    const id = generateId();
    setRipples(prev => [...prev, { id, x, y, color }]);
    setTimeout(() => setRipples(prev => prev.filter(r => r.id !== id)), 400);
  };

  const handleTargetHit = (e, target) => {
    e.stopPropagation(); e.preventDefault();
    if (!isPlaying) return;

    if (target.type === 'trap') {
      if (Date.now() < target.armedAt) return; 
      
      setScore(s => Math.max(0, s - 500));
      setCombo(0);
      setMisses(m => m + 1);
      spawnRipple(target.x, target.y, 'border-red-600');
      spawnText(target.x, target.y, "-500 COMBO LOST!", "text-red-500 text-3xl font-black drop-shadow-[0_0_10px_rgba(239,68,68,1)]");
      triggerEffect('shake-red');
      setTargets(prev => prev.filter(t => t.id !== target.id));
      return;
    }

    if (target.type === 'time') {
      const timeToAdd = 2;
      setTimeLeft(t => Math.min(GAME_DURATION, t + timeToAdd));
      setBonusTimeGained(b => b + timeToAdd);
      setHits(h => h + 1);
      spawnRipple(target.x, target.y, 'border-green-400');
      spawnText(target.x, target.y, "+2 SEC", "text-green-400 text-3xl font-black drop-shadow-[0_0_10px_rgba(74,222,128,1)]");
      setTargets(prev => prev.filter(t => t.id !== target.id));
      return;
    }

    let basePts = 100;
    if (target.type === 'fast') basePts = 150;
    if (target.type === 'gold') basePts = 500;

    const points = Math.floor(basePts * currentMultiplier);

    setScore(s => s + points);
    setHits(h => h + 1);
    
    setCombo(c => {
      const n = c + 1;
      if (n > maxCombo) setMaxCombo(n);
      if (n === 10) showMilestone('10x COMBO!');
      if (n === 20) showMilestone('20x UNSTOPPABLE!');
      if (n === 30) showMilestone('30x GODLIKE!');
      return n;
    });

    const isBurst = phase === 'BURST';
    let textColor = 'text-cyan-400';
    if (target.type === 'fast') textColor = 'text-fuchsia-400';
    if (target.type === 'gold') textColor = 'text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,1)]';
    if (isBurst && target.type !== 'gold') textColor = 'text-red-400 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]';

    const textSize = isBurst ? 'text-5xl md:text-6xl font-black' : (target.type === 'gold' ? 'text-5xl font-black' : 'text-3xl md:text-4xl font-black');
    const rippleColor = target.type === 'gold' ? 'border-yellow-400' : target.type === 'fast' ? 'border-fuchsia-400' : 'border-cyan-400';

    spawnRipple(target.x, target.y, rippleColor);
    spawnText(target.x, target.y, `+${points}`, `${textColor} ${textSize}`);
    if (target.type === 'gold') triggerEffect('shake-white');

    setTargets(prev => prev.filter(t => t.id !== target.id));
  };

  const handleMissClick = (e) => {
    e.preventDefault();
    if (!isPlaying) return;
    setMisses(m => m + 1);
    setCombo(0);
    triggerEffect('shake-red');
    
    if (gameAreaRef.current) {
      const rect = gameAreaRef.current.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const x = ((clientX) - rect.left) / rect.width * 100;
      const y = ((clientY) - rect.top) / rect.height * 100;
      spawnRipple(x, y, 'border-red-500');
      spawnText(x, y, "MISS", "text-red-500 text-3xl font-black drop-shadow-lg");
    }
  };

  const accuracy = hits + misses === 0 ? 0 : Math.round((hits / (hits + misses)) * 100);

  if (!player) return null;

  return (
    <div className={`flex-1 flex flex-col h-full ${screenEffect.includes('shake') ? 'translate-x-2 translate-y-2' : ''} transition-transform duration-75`}>
      
      {/* HUD Strip */}
      <div className={`grid grid-cols-4 gap-2 mb-4 rounded-2xl p-3 backdrop-blur-xl shadow-lg z-10 transition-colors border ${phase === 'BURST' ? 'border-red-500 bg-red-950/40' : phase === 'DANGER' ? 'border-orange-500/50 bg-black/80' : 'border-white/5 bg-black/40'}`}>
        <div className="flex flex-col items-center justify-center">
          <span className="text-[10px] md:text-xs text-slate-500 font-black uppercase tracking-widest mb-0.5 flex items-center gap-1"><Clock className="w-3 h-3"/> Time</span>
          <span className={`text-2xl md:text-4xl font-black tabular-nums ${isIntense ? 'text-red-500 animate-pulse drop-shadow-[0_0_15px_rgba(239,68,68,1)]' : 'text-white'}`}>{timeLeft}</span>
        </div>
        <div className="flex flex-col items-center justify-center border-l border-white/10">
          <span className="text-[10px] md:text-xs text-slate-500 font-black uppercase tracking-widest mb-0.5 flex items-center gap-1"><Target className="w-3 h-3"/> Score</span>
          <span key={score} className={`text-2xl md:text-4xl font-black tabular-nums animate-in zoom-in-110 duration-100 ${phase === 'BURST' ? 'text-red-400 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]' : 'text-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]'}`}>{score.toLocaleString()}</span>
        </div>
        <div className="flex flex-col items-center justify-center border-l border-white/10 relative overflow-hidden rounded-lg">
          {combo >= 20 && <div className="absolute inset-0 bg-orange-500/20 animate-pulse"></div>}
          <div className="flex items-center gap-2 relative z-10">
            <span className="text-[10px] md:text-xs text-slate-500 font-black uppercase tracking-widest mb-0.5 flex items-center gap-1"><Flame className={`w-3 h-3 ${combo>=10?'text-orange-500':''}`}/> Multiplier</span>
          </div>
          <div className="flex items-baseline gap-2 relative z-10">
            <span key={currentMultiplier} className={`text-2xl md:text-4xl font-black tabular-nums animate-in zoom-in-125 duration-100 ${combo >= 20 ? 'text-orange-500 drop-shadow-[0_0_15px_rgba(249,115,22,1)]' : combo >= 10 ? 'text-yellow-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.8)]' : 'text-white'}`}>{currentMultiplier}x</span>
            <span className="text-xs md:text-sm font-bold text-slate-400">({combo})</span>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center border-l border-white/10">
          <span className="text-[10px] md:text-xs text-slate-500 font-black uppercase tracking-widest mb-0.5 flex items-center gap-1"> System</span>
          {phase === 'BURST' ? (
             <span className="text-sm md:text-lg font-black uppercase tracking-widest text-red-500 animate-pulse drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]">BURST</span>
          ) : phase === 'DANGER' ? (
             <span className="text-sm md:text-lg font-black uppercase tracking-widest text-orange-400">DANGER</span>
          ) : (
             <span className="text-sm md:text-lg font-black uppercase tracking-widest text-cyan-500/30">STABLE</span>
          )}
        </div>
      </div>

      {/* Play Area */}
      <div 
        ref={gameAreaRef}
        onPointerDown={handleMissClick}
        className={`flex-1 w-full bg-[#030303] rounded-3xl relative overflow-hidden cursor-crosshair touch-none select-none transition-all duration-100 shadow-2xl border-4 ${
          screenEffect === 'shake-red' ? 'border-red-600 bg-red-950/40' : 
          screenEffect === 'shake-white' ? 'border-white bg-white/20' :
          phase === 'BURST' ? 'border-red-500/80 shadow-[inset_0_0_100px_rgba(239,68,68,0.3)]' :
          combo >= 20 ? 'border-orange-500 shadow-[inset_0_0_50px_rgba(249,115,22,0.2)]' :
          'border-white/5'
        }`}
      >
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:10%_10%] pointer-events-none"></div>

        {/* Milestone Banner */}
        {milestoneBanner && (
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none">
            <span className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-orange-500 uppercase italic tracking-tighter drop-shadow-[0_0_30px_rgba(250,204,21,1)] animate-in zoom-in-50 fade-in duration-200">
              {milestoneBanner}
            </span>
          </div>
        )}

        {!isPlaying && countdown > 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-30">
            <span key={countdown} className="text-[12rem] md:text-[20rem] font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-600 animate-in zoom-in-150 fade-in duration-300 drop-shadow-2xl">{countdown}</span>
          </div>
        )}
        {!isPlaying && countdown === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-30">
            <span className="text-6xl md:text-9xl font-black text-red-500 uppercase italic tracking-tighter drop-shadow-[0_0_40px_rgba(239,68,68,1)] animate-in zoom-in-150 duration-300">Time Up</span>
          </div>
        )}

        {ripples.map(r => (
          <div key={r.id} className={`absolute w-12 h-12 rounded-full border-4 ${r.color} transform -translate-x-1/2 -translate-y-1/2 pointer-events-none animate-ping opacity-0`} style={{ left: `${r.x}%`, top: `${r.y}%`, animationDuration: '400ms' }}></div>
        ))}

        {targets.map(t => {
          let styles = 'bg-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.8)] border-[3px] border-white w-16 h-16 md:w-20 md:h-20';
          let content = <div className="w-3 h-3 md:w-4 md:h-4 bg-white rounded-full pointer-events-none"></div>;
          
          if (t.type === 'fast') {
             styles = 'bg-fuchsia-500 shadow-[0_0_25px_rgba(217,70,239,0.9)] border-[3px] border-white w-12 h-12 md:w-14 md:h-14';
             content = <Zap className="w-5 h-5 text-white pointer-events-none" />;
          } else if (t.type === 'gold') {
             styles = 'bg-yellow-400 shadow-[0_0_40px_rgba(250,204,21,1)] border-4 border-white animate-pulse w-14 h-14 md:w-16 md:h-16';
             content = <Star className="w-6 h-6 text-white pointer-events-none fill-white" />;
          } else if (t.type === 'trap') {
             const isArmed = Date.now() > t.armedAt;
             styles = `${isArmed ? 'bg-red-600 shadow-[0_0_30px_rgba(239,68,68,0.9)] border-black' : 'bg-orange-500/30 border-orange-500 shadow-none'} border-[3px] w-16 h-16 md:w-20 md:h-20 scale-110 transition-colors duration-200`;
             content = <AlertTriangle className={`w-8 h-8 ${isArmed ? 'text-black' : 'text-orange-200/50'} pointer-events-none transition-colors duration-200`} />;
          } else if (t.type === 'time') {
             styles = 'bg-green-500 shadow-[0_0_25px_rgba(34,197,94,0.9)] border-[3px] border-white w-14 h-14 md:w-16 md:h-16';
             content = <Plus className="w-6 h-6 text-white pointer-events-none stroke-[4px]" />;
          }

          return (
            <div
              key={t.id}
              onPointerDown={(e) => handleTargetHit(e, t)}
              className={`absolute rounded-full flex items-center justify-center cursor-crosshair transform -translate-x-1/2 -translate-y-1/2 active:scale-50 transition-transform animate-in zoom-in duration-100 ${styles}`}
              style={{ left: `${t.x}%`, top: `${t.y}%` }}
            >
              {content}
              {t.type !== 'trap' && <div className="absolute inset-1 border-2 border-white/40 rounded-full pointer-events-none"></div>}
            </div>
          );
        })}

        {particles.map(p => (
          <div key={p.id} className={`absolute pointer-events-none transform -translate-x-1/2 -translate-y-1/2 z-20 ${p.customClass}`} style={{ left: `${p.x}%`, top: `${p.y}%`, textShadow: '0px 4px 10px rgba(0,0,0,0.8)' }}>{p.text}</div>
        ))}
      </div>
    </div>
  );
}

function ResultsView({ stats, player, setRoute }) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    if (!stats || !player) {
      setRoute('HOME');
      return;
    }
    let startTime = null;
    const animate = (currentTime) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / 1200, 1);
      setAnimatedScore(Math.floor((1 - Math.pow(1 - progress, 4)) * stats.score));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [stats, player, setRoute]);

  if (!stats || !player) return null;

  const scoreDiff = stats.previousScore ? stats.score - stats.previousScore : 0;
  
  let resultMsg = "";
  let resultColor = "";
  if (stats.isGlobalHigh) { resultMsg = "Global #1 Hit"; resultColor = "bg-gradient-to-r from-yellow-400 to-orange-500 text-black shadow-[0_0_20px_rgba(250,204,21,0.8)]"; }
  else if (stats.isPB) { resultMsg = "New Personal Best"; resultColor = "bg-yellow-400 text-black shadow-[0_0_15px_rgba(250,204,21,0.6)]"; }
  else if (scoreDiff > 0) { resultMsg = `Session Improvement: +${scoreDiff}`; resultColor = "bg-cyan-400 text-black shadow-[0_0_15px_rgba(6,182,212,0.6)]"; }
  else { resultMsg = "Keep Grinding!"; resultColor = "bg-slate-700 text-slate-200 border border-slate-500"; }

  return (
    <div className="flex-1 flex items-center justify-center py-6 animate-in slide-in-from-bottom-12 duration-500">
      <div className="w-full max-w-2xl bg-black/80 border border-white/10 rounded-[2rem] p-8 md:p-12 relative overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)] backdrop-blur-xl">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-rose-500"></div>
        {stats.isPB && <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-yellow-500/15 rounded-full blur-[100px] pointer-events-none animate-pulse"></div>}

        <div className="text-center mb-8 relative z-10">
          <h2 className="text-4xl md:text-6xl font-black text-white uppercase italic tracking-tighter mb-2 drop-shadow-lg">Mission Complete</h2>
          <div className="flex flex-col items-center gap-3">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/5 rounded-full border border-white/10 text-sm font-bold uppercase tracking-widest text-slate-300">
               Agent: <span className="text-cyan-400">{player.nickname}</span>
            </div>
            
            <div className="inline-flex flex-col items-center gap-1.5 px-6 py-2 bg-rose-500/10 border border-rose-500/30 rounded-xl">
               <span className="text-[10px] font-black uppercase tracking-widest text-rose-400 opacity-70">Current Title</span>
               <span className="text-xl font-black uppercase italic tracking-widest text-rose-400 drop-shadow-[0_0_10px_rgba(244,63,94,0.6)]">
                 <Shield className="w-4 h-4 inline-block mr-1 mb-1"/> {stats.title}
               </span>
            </div>

            {stats.awards && stats.awards.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                {stats.awards.map(award => (
                  <span key={award} className="px-2.5 py-1 bg-gradient-to-r from-purple-500/20 to-rose-500/20 border border-rose-500/50 text-rose-300 text-[10px] font-black uppercase tracking-widest rounded-md shadow-sm">
                    {award}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-center mb-8 relative z-10">
          <div className="text-center relative bg-black/60 px-12 py-6 rounded-3xl border border-white/10 shadow-inner w-full sm:w-auto">
            <div className={`absolute -top-5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest animate-bounce whitespace-nowrap flex items-center gap-1 ${resultColor}`}>
              {stats.isGlobalHigh ? <Crown className="w-3 h-3"/> : stats.isPB ? <Sparkles className="w-3 h-3"/> : null} {resultMsg}
            </div>
            
            <span className="block text-slate-500 text-sm font-black uppercase tracking-widest mb-2">Final Score</span>
            <span className={`text-7xl md:text-8xl font-black tabular-nums tracking-tighter leading-none ${stats.isPB ? 'text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-orange-500 drop-shadow-[0_0_20px_rgba(250,204,21,0.6)]' : 'text-cyan-400 drop-shadow-[0_0_15px_rgba(6,182,212,0.4)]'}`}>
              {animatedScore.toLocaleString()}
            </span>
            <div className="mt-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
              + {stats.score.toLocaleString()} Pts to <span className={FACTIONS.find(f=>f.id===player.factionId)?.color}>{FACTIONS.find(f=>f.id===player.factionId)?.name}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10 relative z-10">
          <div className="bg-black/60 border border-white/5 rounded-xl p-4 flex flex-col items-center justify-center"><span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Targets</span><span className="text-2xl md:text-3xl font-black tabular-nums text-cyan-400">{stats.hits}</span></div>
          <div className="bg-black/60 border border-white/5 rounded-xl p-4 flex flex-col items-center justify-center"><span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Misses</span><span className="text-2xl md:text-3xl font-black tabular-nums text-red-500">{stats.misses}</span></div>
          <div className="bg-black/60 border border-white/5 rounded-xl p-4 flex flex-col items-center justify-center"><span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Accuracy</span><span className="text-2xl md:text-3xl font-black tabular-nums text-slate-200">{stats.accuracy}%</span></div>
          <div className={`border rounded-xl p-4 flex flex-col items-center justify-center ${stats.maxCombo >= 30 ? 'bg-orange-500/20 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.3)] scale-105' : 'bg-black/60 border-white/5'}`}><span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 flex items-center gap-1"><Flame className="w-3 h-3"/> Max Combo</span><span className={`text-2xl md:text-3xl font-black tabular-nums ${stats.maxCombo >= 30 ? 'text-orange-500' : 'text-yellow-400'}`}>x{stats.maxCombo}</span></div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 relative z-10">
          <button onClick={() => setRoute('GAME')} className="flex-1 py-5 bg-white text-black font-black text-xl uppercase italic tracking-wider rounded-xl flex items-center justify-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-[0_0_30px_rgba(255,255,255,0.3)] group"><Play className="w-6 h-6 fill-current group-hover:text-rose-500 transition-colors" /> Play Again</button>
          <button onClick={() => setRoute('LEADERBOARD')} className="flex-1 py-5 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-black text-lg uppercase italic tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all backdrop-blur-sm"><Trophy className="w-5 h-5 text-yellow-400" /> Leaderboard</button>
        </div>
      </div>
    </div>
  );
}

function LeaderboardView({ players, currentUser }) {
  const [timeFilter, setTimeFilter] = useState('ALL_TIME'); 
  const [entityFilter, setEntityFilter] = useState('AGENTS'); 

  const filteredPlayers = useMemo(() => timeFilter === 'TODAY' ? players.filter(p => (Date.now() - p.lastPlayed) < DAY_MS) : players, [players, timeFilter]);
  const sortedPlayers = useMemo(() => [...filteredPlayers].sort((a, b) => b.highScore - a.highScore).slice(0, 50), [filteredPlayers]);
  const factionScores = useMemo(() => FACTIONS.map(f => ({ ...f, score: filteredPlayers.filter(p => p.factionId === f.id).reduce((sum, p) => sum + p.totalScore, 0) })).sort((a, b) => b.score - a.score), [filteredPlayers]);

  const hotStreakPlayer = useMemo(() => [...players].sort((a, b) => b.appearances - a.appearances)[0], [players]);

  return (
    <div className="flex-1 flex flex-col animate-in fade-in duration-300 w-full max-w-5xl mx-auto py-2 h-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-6">
        <div>
          <h2 className="text-4xl md:text-5xl font-black text-white uppercase italic tracking-tight flex items-center gap-3">
            <Trophy className="w-10 h-10 text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]" /> Global Ranks
          </h2>
        </div>
        <div className="flex flex-col gap-2 w-full md:w-auto">
          <div className="flex bg-black/60 p-1 rounded-xl border border-white/10 w-full"><button onClick={() => setTimeFilter('TODAY')} className={`flex-1 px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${timeFilter === 'TODAY' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-inner' : 'text-slate-400 hover:text-white border border-transparent'}`}>Today</button><button onClick={() => setTimeFilter('ALL_TIME')} className={`flex-1 px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${timeFilter === 'ALL_TIME' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-inner' : 'text-slate-400 hover:text-white border border-transparent'}`}>All Time</button></div>
          <div className="flex bg-black/60 p-1 rounded-xl border border-white/10 w-full"><button onClick={() => setEntityFilter('AGENTS')} className={`flex-1 px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${entityFilter === 'AGENTS' ? 'bg-white text-black shadow-md' : 'text-slate-400 hover:text-white border border-transparent'}`}>Agents</button><button onClick={() => setEntityFilter('FACTIONS')} className={`flex-1 px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${entityFilter === 'FACTIONS' ? 'bg-white text-black shadow-md' : 'text-slate-400 hover:text-white border border-transparent'}`}>Factions</button></div>
        </div>
      </div>

      {entityFilter === 'AGENTS' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="bg-black/60 border border-yellow-500/30 rounded-2xl p-4 flex items-center justify-between">
            <div><div className="text-[10px] font-black uppercase tracking-widest text-yellow-400 flex items-center gap-1 mb-1"><Crown className="w-3 h-3"/> Current MVP</div><div className="text-xl font-black text-white">{sortedPlayers[0]?.nickname || 'N/A'}</div></div>
            <div className="text-2xl font-black tabular-nums text-yellow-400">{sortedPlayers[0]?.highScore.toLocaleString() || 0}</div>
          </div>
          <div className="bg-black/60 border border-orange-500/30 rounded-2xl p-4 flex items-center justify-between">
            <div><div className="text-[10px] font-black uppercase tracking-widest text-orange-400 flex items-center gap-1 mb-1"><Flame className="w-3 h-3"/> Most Active</div><div className="text-xl font-black text-white">{hotStreakPlayer?.nickname || 'N/A'}</div></div>
            <div className="text-2xl font-black tabular-nums text-orange-400">{hotStreakPlayer?.appearances || 0} Drops</div>
          </div>
        </div>
      )}

      <div className="bg-black/60 border border-white/10 rounded-3xl flex-1 flex flex-col overflow-hidden backdrop-blur-xl shadow-2xl">
        {entityFilter === 'AGENTS' ? (
          <div className="flex-1 overflow-y-auto p-3 md:p-4 space-y-2">
            {sortedPlayers.length > 0 ? sortedPlayers.map((player, idx) => {
              const isMe = currentUser?.id === player.id;
              const faction = FACTIONS.find(f => f.id === player.factionId);
              const isTop3 = idx < 3;
              return (
                <div key={player.id} className={`flex items-center p-4 md:p-5 rounded-2xl border transition-all ${isMe ? 'bg-cyan-500/15 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.3)] scale-[1.02]' : isTop3 ? 'bg-white/10 border-white/20' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}>
                  <div className={`w-12 text-center font-black ${isTop3 ? 'text-4xl' : 'text-2xl'} mr-4 ${idx===0 ? 'text-yellow-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.8)]' : idx===1 ? 'text-slate-300' : idx===2 ? 'text-orange-400' : 'text-slate-500'}`}>{idx + 1}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3"><span className={`font-black ${isTop3 ? 'text-2xl md:text-3xl' : 'text-xl md:text-2xl'} truncate uppercase italic tracking-tight ${isMe ? 'text-cyan-400' : 'text-white'}`}>{player.nickname}</span>{isMe && <span className="px-2.5 py-1 bg-cyan-500 text-black text-[10px] font-black uppercase rounded-md tracking-widest animate-pulse">You</span>}</div>
                    <div className={`text-xs font-bold uppercase tracking-widest flex items-center gap-1.5 mt-1 ${faction?.color}`}><div className={`w-2.5 h-2.5 rounded-full ${faction?.bg} ${faction?.glow}`}></div> {faction?.name} <span className="text-slate-500">• {player.title}</span></div>
                  </div>
                  <div className="text-right ml-4"><div className={`${isTop3 ? 'text-4xl md:text-5xl' : 'text-3xl md:text-4xl'} font-black tabular-nums tracking-tighter ${idx === 0 ? 'text-yellow-400 drop-shadow-md' : 'text-white'}`}>{player.highScore.toLocaleString()}</div><div className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-1">High Score</div></div>
                </div>
              );
            }) : <div className="text-center py-20 text-slate-500 font-bold uppercase tracking-widest">No records found for this period.</div>}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {factionScores.map((faction, idx) => (
              <div key={faction.id} className="p-6 md:p-8 rounded-3xl border border-white/10 bg-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:bg-white/15 transition-colors">
                 <div className="flex items-center gap-6"><div className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl ${faction.bg} flex items-center justify-center font-black text-black text-4xl shadow-xl ${faction.glow}`}>{idx + 1}</div><div><h3 className={`text-3xl md:text-4xl font-black uppercase italic tracking-tighter ${faction.color}`}>{faction.name}</h3><p className="text-slate-300 text-sm font-bold uppercase tracking-widest mt-1">{filteredPlayers.filter(p => p.factionId === faction.id).length} Active Agents</p></div></div>
                 <div className="text-left sm:text-right bg-black/60 sm:bg-transparent p-4 sm:p-0 rounded-xl border border-white/5 sm:border-transparent"><div className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Total War Score</div><div className="text-4xl md:text-6xl font-black text-white tabular-nums tracking-tighter drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">{faction.score.toLocaleString()}</div></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ProfileView({ user, setRoute, setCurrentUser, matchHistory, players }) {
  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center flex-col gap-6 animate-in fade-in">
        <div className="w-20 h-20 bg-white/5 border border-white/10 rounded-full flex items-center justify-center"><User className="w-10 h-10 text-slate-500"/></div>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-center">No agent identified.<br/>Join the battle to view your dossier.</p>
        <button onClick={() => setRoute('LOGIN')} className="px-8 py-4 bg-white text-black font-black uppercase italic tracking-wider rounded-xl shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:scale-105 transition-transform">Deploy Now</button>
      </div>
    );
  }

  const faction = FACTIONS.find(f => f.id === user.factionId);
  const factionRank = players.filter(p => p.factionId === user.factionId).sort((a,b) => b.highScore - a.highScore).findIndex(p => p.id === user.id) + 1;

  const handleLogout = () => {
    setCurrentUser(null);
    setRoute('HOME');
  };

  return (
    <div className="flex-1 flex flex-col py-6 animate-in zoom-in-95 duration-300 w-full max-w-4xl mx-auto gap-6">
       <div className="w-full bg-black/80 border border-white/10 rounded-[2rem] overflow-hidden backdrop-blur-2xl shadow-2xl">
          <div className={`p-8 md:p-10 relative border-b border-white/10 ${faction?.bg} bg-opacity-10`}>
             <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-b from-transparent to-black/80"></div>
             <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-rose-500"></div>
             
             <div className="relative z-10 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-6">
               <div className="flex items-center gap-6">
                 <div className={`w-24 h-24 md:w-28 md:h-28 rounded-2xl ${faction?.bg} flex items-center justify-center text-5xl font-black text-black shadow-xl ${faction?.glow}`}>{user.nickname.charAt(0).toUpperCase()}</div>
                 <div>
                   <h2 className="text-4xl md:text-5xl font-black text-white uppercase italic tracking-tighter drop-shadow-md">{user.nickname}</h2>
                   <div className="flex flex-wrap gap-2 mt-3">
                     <span className={`inline-flex items-center gap-1.5 px-3 py-1 bg-black/50 rounded-full border border-white/10 text-xs font-black uppercase tracking-widest ${faction?.color}`}><Shield className="w-3 h-3"/> {faction?.name}</span>
                     <span className={`inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full border border-white/10 text-xs font-black uppercase tracking-widest text-slate-200`}><Award className="w-3 h-3"/> {user.title}</span>
                   </div>
                 </div>
               </div>
               <button onClick={handleLogout} className="w-full sm:w-auto px-6 py-3 bg-white/5 hover:bg-white/10 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-colors border border-white/10 backdrop-blur-sm">Sign Out</button>
             </div>
          </div>

          <div className="p-8 md:p-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
             <div className="bg-white/5 border border-white/5 rounded-2xl p-5 flex flex-col justify-center relative overflow-hidden group hover:border-cyan-500/50 transition-colors">
               <span className="text-[10px] md:text-xs font-black text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2"><Target className="w-4 h-4 text-cyan-400"/> Personal Best</span>
               <span className="text-3xl md:text-4xl font-black text-white tabular-nums tracking-tighter">{user.highScore.toLocaleString()}</span>
             </div>
             <div className="bg-white/5 border border-white/5 rounded-2xl p-5 flex flex-col justify-center relative overflow-hidden group hover:border-purple-500/50 transition-colors">
               <span className="text-[10px] md:text-xs font-black text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2"><Trophy className="w-4 h-4 text-purple-400"/> Faction Rank</span>
               <span className="text-3xl md:text-4xl font-black text-slate-200 tabular-nums tracking-tighter">#{factionRank}</span>
             </div>
             <div className="bg-white/5 border border-white/5 rounded-2xl p-5 flex flex-col justify-center relative overflow-hidden group hover:border-rose-500/50 transition-colors">
               <span className="text-[10px] md:text-xs font-black text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2"><Activity className="w-4 h-4 text-rose-400"/> Deployments</span>
               <span className="text-3xl md:text-4xl font-black text-slate-200 tabular-nums tracking-tighter">{user.appearances}</span>
             </div>
             <div className="bg-white/5 border border-white/5 rounded-2xl p-5 flex flex-col justify-center relative overflow-hidden group hover:border-orange-500/50 transition-colors">
               <span className="text-[10px] md:text-xs font-black text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2"><Flame className="w-4 h-4 text-orange-500"/> Max Combo</span>
               <span className="text-3xl md:text-4xl font-black text-orange-400 tabular-nums tracking-tighter">x{user.maxCombo || 0}</span>
             </div>
          </div>
       </div>

       <div className="w-full bg-black/60 border border-white/10 rounded-[2rem] p-8 backdrop-blur-xl shadow-xl flex-1">
          <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-6 flex items-center gap-3"><History className="w-6 h-6 text-cyan-400"/> Recent Drops</h3>
          {matchHistory.length > 0 ? (
            <div className="space-y-3">
              {matchHistory.map(match => (
                <div key={match.id} className="flex flex-col sm:flex-row sm:items-center justify-between bg-white/5 border border-white/5 rounded-xl p-4 gap-4">
                  <div className="flex items-center gap-4">
                    <div className="text-3xl font-black text-cyan-400 tabular-nums">{match.score.toLocaleString()}</div>
                    <div className="flex flex-col text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <span>Acc: {match.accuracy}%</span>
                      <span>Max Combo: x{match.maxCombo}</span>
                    </div>
                  </div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-widest text-right">
                    {new Date(match.date).toLocaleDateString()} at {new Date(match.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-500 font-bold uppercase tracking-widest">No match history available. Play a round!</div>
          )}
       </div>
    </div>
  );
}