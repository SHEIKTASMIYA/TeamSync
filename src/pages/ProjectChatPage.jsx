import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import { InitialsAvatar } from '../components/index'
import toast from 'react-hot-toast'

export default function ProjectChatPage() {
  const { id: projectId } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (!profile) return
    fetchProjectAndMessages()

    const channel = supabase
      .channel(`project_chat_${projectId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'project_chats',
        filter: `project_id=eq.${projectId}`
      }, (payload) => {
        // Fetch sender details to attach to the new message inline
        supabase.from('profiles').select('*').eq('id', payload.new.sender_id).single()
          .then(({ data: sender }) => {
            setMessages(prev => [...prev, { ...payload.new, sender }])
          })
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [profile, projectId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function fetchProjectAndMessages() {
    setLoading(true)
    try {
      // 1. Check access / get project info
      const { data: proj, error: projError } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single()
      
      if (projError) throw new Error('Project not found or access denied')
      setProject(proj)

      // 2. Fetch Chat History
      const { data: chatData, error: chatError } = await supabase
        .from('project_chats')
        .select('*, sender:profiles!project_chats_sender_id_fkey(*)')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true })

      if (chatError) throw chatError
      setMessages(chatData || [])
    } catch (err) {
      toast.error('Could not load team chat. You may not have access.')
      navigate('/dashboard')
    } finally {
      setLoading(false)
    }
  }

  async function sendMessage(e) {
    e.preventDefault()
    if (!newMessage.trim()) return

    const msg = newMessage.trim()
    setNewMessage('') // optimistic clear

    const { error } = await supabase
      .from('project_chats')
      .insert({ project_id: projectId, sender_id: profile.id, message: msg })

    if (error) {
      toast.error('Failed to send message')
      setNewMessage(msg) // restore if failed
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto flex items-center justify-center min-h-[60vh]">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center gap-4 flex-shrink-0">
          <Link to="/my-projects" className="w-8 h-8 flex items-center justify-center rounded-xl bg-white text-slate-500 hover:bg-slate-200 shadow-sm transition-all text-sm font-bold">
            ←
          </Link>
          <div>
            <h1 className="font-bold text-slate-800 text-lg flex items-center gap-2">
              {project?.title}
              <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-lg">Team Chat</span>
            </h1>
            <p className="text-xs text-slate-500 line-clamp-1">{project?.description}</p>
          </div>
        </div>

        {/* Message Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <div className="text-5xl mb-4">💬</div>
              <p className="text-slate-600 font-medium">No messages yet!</p>
              <p className="text-sm">Say hello to your team.</p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isMe = msg.sender_id === profile.id
              const showAvatar = idx === 0 || messages[idx - 1].sender_id !== msg.sender_id
              const dateObj = new Date(msg.created_at)
              const timeString = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

              return (
                <div key={msg.id} className={`flex gap-3 ${isMe ? 'justify-end' : 'justify-start'}`}>
                  {!isMe && showAvatar ? (
                    <InitialsAvatar name={msg.sender?.full_name} photoUrl={msg.sender?.profile_photo_url} size={36} />
                  ) : (
                    !isMe && <div className="w-[36px]" />
                  )}
                  
                  <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                    {!isMe && showAvatar && (
                      <span className="text-xs font-semibold text-slate-500 ml-1 mb-1">{msg.sender?.full_name}</span>
                    )}
                    <div className={`px-4 py-2.5 rounded-2xl ${isMe ? 'bg-primary text-white rounded-br-sm shadow-sm' : 'bg-white text-slate-800 border border-slate-100 shadow-sm rounded-bl-sm'}`}>
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 mx-1">{timeString}</span>
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-100 flex-shrink-0">
          <form onSubmit={sendMessage} className="flex gap-3 items-end">
            <textarea
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              rows={1}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage(e)
                }
              }}
              className="flex-1 bg-slate-100 border-0 rounded-2xl px-5 py-3.5 text-sm focus:ring-2 focus:ring-primary/40 resize-none max-h-32"
            />
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="h-12 w-12 flex-shrink-0 bg-primary text-white rounded-full flex items-center justify-center hover:bg-blue-700 disabled:opacity-50 transition-all shadow-sm"
            >
              🚀
            </button>
          </form>
          <div className="text-center mt-2.5">
            <span className="text-[10px] text-slate-400">Press <kbd className="font-mono bg-slate-100 px-1 rounded">Enter</kbd> to send, <kbd className="font-mono bg-slate-100 px-1 rounded">Shift+Enter</kbd> for new line.</span>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
