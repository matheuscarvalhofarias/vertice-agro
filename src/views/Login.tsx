import { useState } from 'react'
import { IconeLua, IconeSol } from '../components/Icones'

export function Login({ entrar, alternarTema }: { entrar: () => void; alternarTema: () => void }) {
  const [mostrarSenha, setMostrarSenha] = useState(false)
  return (
    <div className="login-screen">
      <button className="login-theme-toggle-btn" onClick={alternarTema} title="Alternar tema claro/escuro" aria-label="Alternar modo escuro ou claro">
        <IconeSol />
        <IconeLua />
      </button>
      <div className="login-left-panel">
        <div className="login-form-box">
          <div className="login-logo-container">
            <img src="/assets/tx-logo-assinatura.svg" alt="TecnologyX" className="login-brand-img" />
          </div>
          <form
            className="login-form"
            onSubmit={(evento) => {
              evento.preventDefault()
              entrar()
            }}
          >
            <div className="login-field">
              <label htmlFor="login-email">Email ou usuário</label>
              <input type="text" id="login-email" className="login-input" placeholder="Coloque seu email ou usuário" defaultValue="analista@verticeagro.com" required />
            </div>
            <div className="login-field">
              <label htmlFor="login-password">Senha</label>
              <div className="password-wrapper">
                <input type={mostrarSenha ? 'text' : 'password'} id="login-password" className="login-input" placeholder="Digite sua senha" defaultValue="••••••••" required />
                <button type="button" className="btn-eye-toggle" onClick={() => setMostrarSenha(!mostrarSenha)} aria-label="Mostrar ou ocultar senha">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                </button>
              </div>
            </div>
            <div className="forgot-password-row">
              <a href="#login" className="forgot-link" onClick={(evento) => evento.preventDefault()}>
                Esqueceu a senha?
              </a>
            </div>
            <button type="submit" className="btn-login-submit">Login</button>
          </form>
        </div>
      </div>
      <div className="login-right-panel" role="img" aria-label="Painel ilustrativo de paisagens agrícolas e HEX 360" />
    </div>
  )
}
