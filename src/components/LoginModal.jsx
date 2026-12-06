import { useState } from 'react'

export default function LoginModal({ open, onClose }) {
  const [tab, setTab] = useState('login')

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      <div className="relative bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl border border-sand-200">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 h-8 w-8 rounded-full bg-sand-100 hover:bg-sand-200 text-ink-600 hover:text-ink flex items-center justify-center transition cursor-pointer"
        >
          ✕
        </button>

        <h3 className="font-display font-bold text-xl text-ink mb-6">
          Welcome to Global<span className="text-brand-500">Landlord</span>
        </h3>

        <div className="flex border-b border-sand-200 mb-6">
          {['login', 'register'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 pb-3 text-sm font-body font-semibold capitalize cursor-pointer ${
                tab === t ? 'text-brand-500 border-b-2 border-brand-500' : 'text-ink-500'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'login' ? (
          <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
            <div>
              <label className="text-xs font-semibold text-ink-600">Email Address</label>
              <input
                type="email"
                className="mt-1 w-full rounded-xl bg-sand-50 border border-sand-200 px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-400 focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-600">Password</label>
              <input
                type="password"
                className="mt-1 w-full rounded-xl bg-sand-50 border border-sand-200 px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-400 focus:bg-white"
              />
            </div>
            <button type="submit" className="btn-brand w-full">
              Log In
            </button>
            <a href="#contact" onClick={onClose} className="block text-center text-xs text-ink-500 hover:text-brand-500">
              Lost your password?
            </a>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
            <div>
              <label className="text-xs font-semibold text-ink-600">Full Name</label>
              <input
                type="text"
                className="mt-1 w-full rounded-xl bg-sand-50 border border-sand-200 px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-400 focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-600">Email Address</label>
              <input
                type="email"
                className="mt-1 w-full rounded-xl bg-sand-50 border border-sand-200 px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-400 focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-600">Password</label>
              <input
                type="password"
                className="mt-1 w-full rounded-xl bg-sand-50 border border-sand-200 px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-400 focus:bg-white"
              />
            </div>
            <button type="submit" className="btn-brand w-full">
              Register
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
