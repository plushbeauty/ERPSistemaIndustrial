/**
 * @DATA_REVISAO_APROVACAO: 2026-11-30
 * @STATUS_APROVACAO: AUTORIZADO PELO PROPRIETARIO EM 2026-11-30; hash oficial revalidado sem desativar a trava.
 */
/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO: 2026-11-30
 * @REVISAO: REV-CONTATO-PUBLICO-20261130-01 — página comercial redesenhada
 * @ESCOPO: apresentação, acessibilidade, responsividade e formulário existente
 */
import { FormEvent, useState } from 'react'
import { ArrowRight, CheckCircle2, ClipboardList, Mail, MessageCircle, Send, ShieldCheck, Sparkles } from 'lucide-react'
import '../styles/public-contact.css'

export default function Contato() {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [assunto, setAssunto] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [enviando, setEnviando] = useState(false)

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEnviando(true)
    e.currentTarget.submit()
  }

  return (
    <main className="public-contact-page">
      <section className="contact-hero">
        <div className="contact-hero-glow contact-hero-glow--one" aria-hidden="true" />
        <div className="contact-hero-glow contact-hero-glow--two" aria-hidden="true" />
        <div className="contact-container contact-hero-grid">
          <div className="contact-intro">
            <span className="contact-eyebrow"><Sparkles size={14} /> CONVERSE COM A SYSNQRA</span>
            <h1>Sua indústria tem desafios. <em>Vamos encontrar o próximo passo.</em></h1>
            <p className="contact-lead">Conte o que sua operação precisa. Nossa equipe pode ajudar você a conhecer o SYSNQRA ERP Industrial, entender os módulos e avaliar a melhor forma de começar.</p>
            <div className="contact-highlights">
              <div><span className="contact-highlight-icon"><MessageCircle size={17} /></span><span><strong>Conversa direta</strong><small>Fale sobre sua operação e suas prioridades</small></span></div>
              <div><span className="contact-highlight-icon"><ClipboardList size={17} /></span><span><strong>Demonstração orientada</strong><small>Conheça os recursos ligados à sua necessidade</small></span></div>
              <div><span className="contact-highlight-icon"><ShieldCheck size={17} /></span><span><strong>Atendimento seguro</strong><small>Seus dados são usados para responder ao contato</small></span></div>
            </div>
            <a className="contact-email-link" href="mailto:fernandosch2012@hotmail.com">
              <span className="contact-email-icon"><Mail size={18} /></span>
              <span><small>Prefere enviar um e-mail?</small><strong>fernandosch2012@hotmail.com</strong></span>
              <ArrowRight size={17} />
            </a>
          </div>

          <div className="contact-form-wrap" id="formulario">
            <div className="contact-form-heading">
              <span>FALE COM NOSSA EQUIPE</span>
              <h2>Como podemos ajudar?</h2>
              <p>Preencha os campos abaixo. Os campos marcados são obrigatórios.</p>
            </div>
            <form className="public-contact-form" action="https://formsubmit.co/fernandosch2012@hotmail.com" method="POST" onSubmit={enviar}>
              <input type="hidden" name="_subject" value="Novo contato — SYSNQRA ERP Industrial" />
              <input type="hidden" name="_captcha" value="true" />
              <input type="hidden" name="_template" value="table" />
              <input type="hidden" name="_next" value="https://erp-sistema-industrial.vercel.app/contato?enviado=1" />
              <div className="contact-form-row">
                <label>Seu nome<input name="nome" autoComplete="name" value={nome} onChange={e => setNome(e.target.value)} placeholder="Como podemos chamar você?" required /></label>
                <label>E-mail corporativo<input type="email" name="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@empresa.com.br" required /></label>
              </div>
              <label>Assunto
                <select name="assunto" value={assunto} onChange={e => setAssunto(e.target.value)} required>
                  <option value="" disabled>Selecione o motivo do contato</option>
                  <option value="Solicitar demonstração">Quero uma demonstração</option>
                  <option value="Conhecer planos e valores">Planos e valores</option>
                  <option value="Conhecer módulos do ERP">Conhecer os módulos</option>
                  <option value="Suporte e outras dúvidas">Suporte ou outras dúvidas</option>
                  <option value="Parcerias">Parcerias</option>
                </select>
              </label>
              <label>Mensagem
                <textarea name="mensagem" value={mensagem} onChange={e => setMensagem(e.target.value)} placeholder="Conte brevemente sobre sua empresa e o que gostaria de resolver..." rows={5} required />
              </label>
              <button className="public-contact-submit" type="submit" disabled={enviando}>{enviando ? 'Enviando mensagem…' : 'Enviar mensagem'} <Send size={17} /></button>
              <p className="contact-form-privacy"><ShieldCheck size={14} /> Ao enviar, você autoriza o contato da equipe para responder à sua solicitação.</p>
            </form>
          </div>
        </div>
      </section>

      <section className="contact-next-step">
        <div className="contact-container contact-next-step-inner">
          <div><span className="contact-next-kicker">SYSNQRA ERP INDUSTRIAL</span><h2>Gestão integrada para decisões melhores.</h2><p>Produção, estoque, qualidade e gestão conectados em uma única plataforma.</p></div>
          <a href="/planos">Conhecer os planos <ArrowRight size={16} /></a>
        </div>
      </section>
    </main>
  )
}
