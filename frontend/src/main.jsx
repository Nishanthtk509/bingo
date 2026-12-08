import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ChevronRight, CircleHelp, Copy, Crown, Gamepad2, MessageCircle, RotateCcw, Send, ShieldCheck, Sparkles, Swords, Users, Wifi, X } from 'lucide-react'
import './styles.css'

const api = async (path, options = {}) => {
  const response = await fetch(path, { headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.detail || 'Something went wrong. Please try again.')
  return data
}

function Brand() {
  return <Link to="/" className="brand"><span className="brand-mark"><Gamepad2 size={19}/></span><span>BINGO<span className="brand-accent">ARENA</span></span></Link>
}

function Home() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('create')

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try {
      const payload = mode === 'create'
        ? await api('/api/rooms/create/', { method: 'POST', body: JSON.stringify({ player_name: name || 'Player 1' }) })
        : await api('/api/rooms/join/', { method: 'POST', body: JSON.stringify({ room_code: code, player_name: name || 'Player 2' }) })
      sessionStorage.setItem(`bingo:${payload.room.code}`, JSON.stringify({ player: payload.player, name: name || (payload.player === 'player1' ? 'Player 1' : 'Player 2') }))
      navigate(`/room/${payload.room.code}`)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  return <div className="app-shell home-shell">
    <header className="topbar"><Brand/><nav><a href="#how">How to play</a><a href="#features">Features</a></nav><span className="online-pill"><i/> LIVE MULTIPLAYER</span></header>
    <main>
      <section className="hero wrap">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14}/> THE CLASSIC, REIMAGINED</div>
          <h1>One board.<br/><span>Two players.</span><br/>Infinite fun.</h1>
          <p className="hero-description">Challenge a friend, take your turn, and be the first to shout BINGO. Your next game night starts here.</p>
          <div className="hero-actions"><a className="button button-primary" href="#play">Play a match <ArrowRight size={17}/></a><a className="text-link" href="#how">Learn how to play <ChevronRight size={16}/></a></div>
          <div className="social-proof"><div className="avatar-stack"><span>J</span><span>M</span><span>A</span><span>+</span></div><div><strong>Better with friends</strong><small>Invite someone and play live</small></div></div>
        </div>
        <div className="hero-art" aria-label="Bingo board preview">
          <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
          <div className="floating-chip chip-top"><span className="chip-dot"/> YOUR TURN</div>
          <div className="bingo-preview"><div className="preview-head"><span>B</span><span>I</span><span>N</span><span>G</span><span>O</span></div><div className="preview-grid">{[4,17,8,22,11,19,2,14,6,24,9,21,13,1,18,15,5,23,10,3,20,7,16,12,25].map((n,i)=><span key={n} className={(i===2||i===6||i===12||i===18||i===22)?'selected':''}>{n}</span>)}</div><div className="preview-foot"><span><i/> MATCH IN PROGRESS</span><strong>01 : 24</strong></div></div>
          <div className="floating-chip chip-bottom"><Crown size={15}/> FIRST TO FIVE LINES</div>
          <div className="sparkle sparkle-a">✦</div><div className="sparkle sparkle-b">✧</div>
        </div>
      </section>
      <section className="play-section wrap" id="play">
        <div className="section-heading"><div><div className="eyebrow">JUMP RIGHT IN</div><h2>Ready when you are.</h2><p>Start a new room or enter a friend's invite code.</p></div><div className="secure-note"><ShieldCheck size={16}/> No downloads. Just play.</div></div>
        <div className="play-card">
          <div className="play-tabs"><button className={mode==='create'?'active':''} onClick={()=>{setMode('create');setError('')}}><Sparkles size={16}/> Create a room</button><button className={mode==='join'?'active':''} onClick={()=>{setMode('join');setError('')}}><Users size={16}/> Join a room</button></div>
          <form onSubmit={submit} className="play-form">
            <label>Your player name<input value={name} onChange={e=>setName(e.target.value)} maxLength="30" placeholder="e.g. Alex" /></label>
            {mode==='join' && <label>Room code<input className="code-input" value={code} onChange={e=>setCode(e.target.value.toUpperCase().slice(0,6))} maxLength="6" placeholder="ENTER 6-DIGIT CODE" required /></label>}
            {error && <div className="error-message">{error}</div>}
            <button className="button button-primary submit-button" disabled={busy}>{busy?'Please wait…':mode==='create'?'Create game room':'Join game room'} <ArrowRight size={17}/></button>
          </form>
          <div className="play-card-bottom"><span><Wifi size={14}/> Real-time gameplay</span><span><Users size={14}/> 2 players per match</span><span><ShieldCheck size={14}/> Free to play</span></div>
        </div>
      </section>
      <section className="how-section wrap" id="how"><div className="eyebrow">SIMPLE TO START</div><h2>Three steps to <span>victory.</span></h2><div className="steps-grid"><article><b>01</b><div className="step-icon"><Users/></div><h3>Create or join</h3><p>Make a room and share its unique code with a friend.</p></article><article><b>02</b><div className="step-icon"><Gamepad2/></div><h3>Take your turns</h3><p>Pick numbers from your board. Every move updates live.</p></article><article><b>03</b><div className="step-icon"><Crown/></div><h3>Call BINGO</h3><p>Complete five lines and claim your win.</p></article></div></section>
      <section className="feature-strip wrap" id="features"><div><Swords/><strong>Friendly competition</strong><span>One-on-one matches</span></div><div><Wifi/><strong>Instant updates</strong><span>Powered by live connections</span></div><div><MessageCircle/><strong>Play and chat</strong><span>Talk while you play</span></div><div><ShieldCheck/><strong>Fair turns</strong><span>Server-checked moves</span></div></section>
    </main>
    <footer className="footer wrap"><Brand/><span>Made for good game nights. © 2026 Bingo Arena</span><a href="#play">Back to top ↑</a></footer>
  </div>
}

function getLineCount(grid, marked) {
  const has = n => marked.has(n)
  let count = 0
  for (let r=0;r<5;r++) if (grid[r].every(has)) count++
  for (let c=0;c<5;c++) if (grid.every(row=>has(row[c]))) count++
  if (grid.every((row,i)=>has(row[i]))) count++
  if (grid.every((row,i)=>has(row[4-i]))) count++
  return count
}

function GameRoom() {
  const { code } = useParams()
  const navigate = useNavigate()
  const session = useMemo(()=>{ try{return JSON.parse(sessionStorage.getItem(`bingo:${code}`)||'null')}catch{return null} },[code])
  const [room,setRoom] = useState(null)
  const [marked,setMarked] = useState(new Set())
  const [playersCount,setPlayersCount] = useState(0)
  const [connected,setConnected] = useState(false)
  const [error,setError] = useState('')
  const [messages,setMessages] = useState([])
  const [message,setMessage] = useState('')
  const [toast,setToast] = useState('')
  const socketRef = useRef(null)
  const chatEndRef = useRef(null)
  const player = session?.player
  const ownGrid = player==='player1' ? room?.player1_grid : room?.player2_grid
  const myName = player==='player1' ? room?.player1 : room?.player2
  const opponentName = player==='player1' ? room?.player2 : room?.player1
  const lineCount = ownGrid ? getLineCount(ownGrid,marked) : 0
  const myTurn = room?.current_turn === player

  useEffect(()=>{
    if (!session) { navigate('/'); return }
    let alive = true
    api(`/api/rooms/${code}/`).then(data=>{if(alive){setRoom(data);setMarked(new Set(data.marked_numbers||[]));setPlayersCount(data.players_count)}}).catch(err=>setError(err.message))
    const protocol = location.protocol==='https:'?'wss':'ws'
    const socket = new WebSocket(`${protocol}://${location.host}/ws/bingo/${code}/?player=${player}`)
    socketRef.current=socket
    socket.onopen=()=>setConnected(true)
    socket.onclose=()=>setConnected(false)
    socket.onerror=()=>setConnected(false)
    socket.onmessage=(event)=>{
      const data=JSON.parse(event.data)
      if(data.action==='room_state'){
        setPlayersCount(data.players_count)
        setMarked(new Set(data.marked_numbers||[]))
        setRoom(prev=>prev?{...prev,status:data.status,current_turn:data.current_turn,winner:data.winner}:prev)
      }
      if(data.action==='players_count'){setPlayersCount(data.count);api(`/api/rooms/${code}/`).then(next=>{setRoom(next);setMarked(new Set(next.marked_numbers||[]))}).catch(()=>{})}
      if(data.action==='mark_number'){
        setMarked(new Set(data.marked_numbers||[]))
        setRoom(prev=>prev?{...prev,current_turn:data.current_turn}:prev)
      }
      if(data.action==='bingo_result') setRoom(prev=>prev?{...prev,status:'finished',winner:data.winner}:prev)
      if(data.action==='reset_game') api(`/api/rooms/${code}/`).then(next=>{setRoom(next);setMarked(new Set(next.marked_numbers||[]))})
      if(data.action==='chat') setMessages(prev=>[...prev,data])
      if(data.action==='error') setToast(data.message)
    }
    return ()=>{alive=false;socket.close()}
  },[code,player,navigate])

  useEffect(()=>{chatEndRef.current?.scrollIntoView({behavior:'smooth'})},[messages])
  useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(''),2600);return()=>clearTimeout(id)},[toast])

  function send(payload){if(socketRef.current?.readyState===WebSocket.OPEN)socketRef.current.send(JSON.stringify(payload));else setToast('Reconnecting…')}
  function pickNumber(number){if(!myTurn||marked.has(number)||room?.status!=='playing')return;send({action:'mark_number',number})}
  function sendChat(e){e.preventDefault();if(!message.trim())return;send({action:'chat',message:message.trim()});setMessage('')}
  async function copyCode(){try{await navigator.clipboard.writeText(code);setToast('Room code copied!')}catch{setToast(`Room code: ${code}`)}}
  async function playAgain(){try{const data=await api(`/api/rooms/${code}/rematch/`,{method:'POST'});setRoom(data);setMarked(new Set());setToast('New round started!')}catch(err){setToast(err.message)}}

  if(!session)return null
  if(error)return <div className="center-state"><p>{error}</p><button className="button button-primary" onClick={()=>navigate('/')}>Back home</button></div>
  if(!room)return <div className="center-state"><div className="loader"/><p>Loading your game…</p></div>

  return <div className="game-shell">
    <header className="game-topbar"><Brand/><div className="room-meta"><span className="live-dot"/> ROOM <strong>{code}</strong><button className="icon-button" onClick={copyCode} title="Copy room code"><Copy size={15}/></button></div><Link to="/" className="leave-link"><ArrowLeft size={15}/> Leave game</Link></header>
    <main className="game-layout">
      <div className="game-main">
        <div className="match-heading"><div><div className="eyebrow">FRIENDLY MATCH · CLASSIC BINGO</div><h1>Game <span>on.</span></h1></div><div className={`connection ${connected?'connected':''}`}><i/>{connected?'Connected':'Connecting'}</div></div>
        <div className="players-bar">
          <div className={`player-card ${myTurn?'is-turn':''}`}><div className="player-avatar you">{(myName||session.name||'Y').charAt(0).toUpperCase()}</div><div><small>YOU</small><strong>{myName||session.name}</strong></div>{myTurn&&<span className="turn-tag">YOUR TURN</span>}</div>
          <div className="versus">VS</div>
          <div className={`player-card opponent ${room.current_turn && !myTurn?'is-turn':''}`}><div className="player-avatar rival">{(opponentName||'…').charAt(0).toUpperCase()}</div><div><small>OPPONENT</small><strong>{opponentName||'Waiting for player'}</strong></div>{room.current_turn&&!myTurn&&<span className="turn-tag rival-tag">THEIR TURN</span>}</div>
        </div>
        {room.status==='waiting' ? <div className="waiting-card"><div className="waiting-orbit"><Users size={28}/></div><h2>Room is ready!</h2><p>Share this code with a friend. Your match begins as soon as they join.</p><div className="share-code"><strong>{code}</strong><button onClick={copyCode}><Copy size={15}/> Copy code</button></div><div className="waiting-pulse"><i/> Waiting for opponent…</div></div> : <>
          <div className="board-panel">
            <div className="board-topline"><div><h2>Your bingo card</h2><p>Choose a number when it's your turn.</p></div><div className="line-progress"><span>LINES</span><strong>{Math.min(lineCount,5)}<small>/5</small></strong><div className="progress-track"><i style={{width:`${Math.min(lineCount,5)*20}%`}}/></div></div></div>
            <div className="bingo-letters">{'BINGO'.split('').map((letter,i)=><span key={letter} className={i<Math.min(lineCount,5)?'earned':''}>{letter}</span>)}</div>
            <div className="bingo-board">{ownGrid?.flat().map((number,i)=><button key={`${number}-${i}`} onClick={()=>pickNumber(number)} disabled={!myTurn||marked.has(number)||room.status!=='playing'} className={`${marked.has(number)?'marked':''} ${marked.has(number)&&room.status==='playing'?'':' '}`}>{number}{marked.has(number)&&<Check size={13}/>}</button>)}</div>
            <div className="board-hint">{room.status==='finished'?<><Crown size={15}/> Match complete</>:myTurn?<><span className="hint-dot"/> It's your move — pick any unmarked number</>:<>Opponent is choosing. Hang tight…</>}</div>
            {room.status==='finished'&&<div className="winner-banner"><Crown size={18}/><div><strong>{room.winner===player?'You won the match!':'Your opponent won this round.'}</strong><span>{room.winner===player?'Beautifully played.':'Ready for a rematch?'}</span></div><button onClick={playAgain}><RotateCcw size={15}/> Play again</button></div>}
            {room.status==='playing'&&lineCount>=5&&<button className="button button-primary bingo-call" onClick={()=>send({action:'call_bingo'})}>Call BINGO! <Crown size={17}/></button>}
          </div>
          <div className="game-tip"><CircleHelp size={16}/><span>Mark numbers to complete rows, columns, or diagonals. First player to complete five lines wins.</span></div>
        </>}
      </div>
      <aside className="chat-panel"><div className="chat-header"><div className="chat-icon"><MessageCircle size={17}/></div><div><strong>Match chat</strong><small>{playersCount}/2 players in room</small></div><span className="chat-online"><i/></span></div><div className="chat-body">{messages.length===0?<div className="chat-empty"><div><MessageCircle size={22}/></div><strong>Break the ice</strong><p>Say hello to your opponent while you play.</p><span>👋  Good luck!</span></div>:messages.map((m,i)=><div key={i} className={`chat-message ${m.player===player?'mine':''}`}><small>{m.player===player?'You':m.player_name}</small><p>{m.message}</p></div>)}<div ref={chatEndRef}/></div><form className="chat-form" onSubmit={sendChat}><input value={message} onChange={e=>setMessage(e.target.value)} placeholder="Type a message…" maxLength="240"/><button type="submit" aria-label="Send message"><Send size={16}/></button></form><div className="chat-foot">Keep it friendly. Have fun!</div></aside>
    </main>
    {toast&&<div className="toast"><span>{toast}</span><button onClick={()=>setToast('')}><X size={14}/></button></div>}
  </div>
}

function App(){return <BrowserRouter><Routes><Route path="/" element={<Home/>}/><Route path="/room/:code" element={<GameRoom/>}/></Routes></BrowserRouter>}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>)
