import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'

export default function Messages() {
  const [messages, setMessages] = useState([]),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    api('/messages')
      .then((data) => {
        if (active) setMessages(data)
      })
      .catch((error) => {
        if (active) setError(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])
  return (
    <div>
      <h1 className="pageTitle">Messages</h1>
      <p className="pageSubtitle">Messages sent to sellers and received on your listings.</p>
      {loading && <p role="status">Loading messages…</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!loading && !error && messages.length === 0 && <p>No messages yet.</p>}
      {messages.map((message) => (
        <article className="card" key={message.id}>
          <div className="cardInner">
            <h2>
              {message.productId ? (
                <Link to={'/products/' + message.productId}>{message.productTitle}</Link>
              ) : (
                'Removed listing'
              )}
            </h2>
            <p className="muted">
              {message.from?.name || 'Deleted account'} → {message.to?.name || 'Deleted account'}
            </p>
            <p>{message.body}</p>
            <time>{new Date(message.createdAt).toLocaleString()}</time>
          </div>
        </article>
      ))}
    </div>
  )
}
