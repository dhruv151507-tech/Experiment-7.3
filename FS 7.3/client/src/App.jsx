import React, { useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000'

function useSocket() {
  const socketRef = useRef(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const s = io(SERVER_URL, { transports: ['websocket'] })
    socketRef.current = s
    function onConnect(){ setConnected(true) }
    function onDisconnect(){ setConnected(false) }
    s.on('connect', onConnect)
    s.on('disconnect', onDisconnect)
    return () => {
      s.off('connect', onConnect)
      s.off('disconnect', onDisconnect)
      s.disconnect()
    }
  }, [])

  return { socket: socketRef, connected }
}

export default function App() {
  const { socket, connected } = useSocket()
  const [username, setUsername] = useState('Guest')
  const [room, setRoom] = useState('lobby')
  const [joined, setJoined] = useState(false)

  const [messages, setMessages] = useState([])
  const [users, setUsers] = useState([])
  const [typingUsers, setTypingUsers] = useState(new Set())

  useEffect(() => {
    if (!socket.current) return

    const onSystem = (payload) => setMessages((m) => [...m, { ...payload, system: true }])
    const onMsg = (payload) => setMessages((m) => [...m, payload])
    const onUsers = (list) => setUsers(list)
    const onTyping = ({ username, isTyping }) => {
      setTypingUsers(prev => {
        const next = new Set(prev)
        if (isTyping) next.add(username); else next.delete(username)
        return next
      })
    }

    socket.current.on('system', onSystem)
    socket.current.on('chat:message', onMsg)
    socket.current.on('room:users', onUsers)
    socket.current.on('chat:typing', onTyping)

    return () => {
      socket.current?.off('system', onSystem)
      socket.current?.off('chat:message', onMsg)
      socket.current?.off('room:users', onUsers)
      socket.current?.off('chat:typing', onTyping)
    }
  }, [socket])

  const join = (e) => {
    e.preventDefault()
    socket.current.emit('join', { username, room })
    setJoined(true)
  }

  return (
    <div className="container">
      <div className="card">
        <h1>Socket.io Chat {connected ? '🟢' : '🔴'}</h1>
        {!joined ? (
          <form onSubmit={join} className="row" style={{gap:12}}>
            <div>
              <label>Username</label><br/>
              <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Your name" />
            </div>
            <div>
              <label>Room</label><br/>
              <input value={room} onChange={e => setRoom(e.target.value)} placeholder="lobby" />
            </div>
            <button className="primary" type="submit" disabled={!connected}>Join</button>
          </form>
        ) : (
          <Chat socket={socket} username={username} room={room} messages={messages} users={users} typingUsers={typingUsers} />
        )}
      </div>
    </div>
  )
}

function Chat({ socket, username, room, messages, users, typingUsers }) {
  const [text, setText] = useState('')
  const listRef = useRef(null)
  const me = username

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  // typing indicator (debounced)
  useEffect(() => {
    const t = setTimeout(() => socket.current.emit('chat:typing', !!text), 0)
    const d = setTimeout(() => socket.current.emit('chat:typing', false), 900)
    return () => { clearTimeout(t); clearTimeout(d) }
  }, [text, socket])

  const send = (e) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    socket.current.emit('chat:message', trimmed)
    setText('')
  }

  return (
    <div>
      <div className="row" style={{justifyContent:'space-between', marginBottom:8}}>
        <div>Room: <strong>#{room}</strong></div>
        <div className="users">
          {users.map(u => <span key={u.id} className="user">{u.username}</span>)}
        </div>
      </div>

      <div className="messages" ref={listRef}>
        {messages.map((m, idx) => (
          <div key={idx} className={`msg ${m.system ? 'system' : (m.username === me ? 'me' : 'other')}`}>
            {!m.system && <div className="meta">{m.username} • {new Date(m.ts).toLocaleTimeString()}</div>}
            {m.system ? <em>{m.text}</em> : <div>{m.text}</div>}
          </div>
        ))}
      </div>

      {typingUsers.size > 0 && (
        <div className="typing">{Array.from(typingUsers).filter(u => u !== me).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing…</div>
      )}

      <form onSubmit={send} className="footer">
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Type a message and press Enter"
        />
        <button className="primary" type="submit">Send</button>
      </form>
    </div>
  )
}
