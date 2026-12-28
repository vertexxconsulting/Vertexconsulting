import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight, Bot, Check, ChevronDown, CircleAlert,
  Globe, LayoutDashboard, Menu, MessageCircle, X,
} from 'lucide-react';
import { createContact } from '../services/contactService';
import { getVertexWhatsAppLink } from '../services/boltenService';
import './LandingPage.css';

const navItems = [
  { id: 'projetos', label: 'Projetos' },
  { id: 'problema', label: 'O problema' },
  { id: 'frentes', label: 'Frentes' },
  { id: 'metodo', label: 'Método' },
];

type Project = { name: string; kind: string; text: string; href?: string; badge?: string };

const projects: Project[] = [
  { name: 'Agnaldo Gomes', kind: 'Site, agendamento, loja e cursos', href: 'https://agnaldogomes.com', text: 'Presença completa de um studio de beleza: serviços, agendamento online, loja e área de cursos no mesmo lugar.' },
  { name: 'Ministral', kind: 'Produto SaaS', href: 'https://vendas.ministral.app', text: 'Sistema de escalas para igrejas, com 3 meses grátis para conhecer. Produto próprio, em operação.' },
  { name: 'OBPC Casa de Restauração', kind: 'Site e aplicativo da igreja', href: 'https://obpccasaderestauracao.vercel.app', text: 'Site da igreja em Telêmaco Borba com cultos, ministérios, voluntários e transmissão ao vivo.' },
  { name: 'Base Mídia', kind: 'Presença digital', href: 'https://usebasemidia.com.br', text: 'Página de uma gestão de tráfego que começa pelo diagnóstico do gargalo, não pelo botão de anunciar.' },
  { name: 'Eltinho da Viola', kind: 'Página de artista', href: 'https://eltinhodaviola.vercel.app', text: 'Apresentação do músico com agenda, cidades por onde passou e orçamento direto pelo WhatsApp.' },
  { name: 'Tem Data?', kind: 'Pré-lançamento · vitrine em formação', href: 'https://temdata.vercel.app', text: 'Vitrine de fornecedores de eventos de Telêmaco Borba em formação, com perfis rotulados como demonstração até a empresa confirmar.' },
  { name: 'CaBeni', kind: 'Loja de achadinhos · produto próprio', href: 'https://cabeni.vercel.app', text: 'Loja de ofertas conferidas do Mercado Livre e da Shopee, com curadoria e link direto pro produto certo.' },
  { name: 'CRM de WhatsApp', kind: 'Sistema de atendimento', href: 'https://vertex-wacrm.vercel.app', text: 'Atendimento e gestão de conversas no WhatsApp num lugar só: histórico, status e resposta organizada pra equipe.' },
  { name: 'Teleprompter', kind: 'Estúdio de gravação', badge: 'Em construção', href: 'https://teleprompterprostudio.vercel.app', text: 'Estúdio de teleprompter para gravar vídeos lendo o roteiro na tela, sem perder o olhar pra câmera. Em desenvolvimento.' },
];

const painPoints = [
  'responde clientes manualmente, um por um?',
  'perde oportunidades no WhatsApp porque não deu tempo?',
  'controla clientes em planilhas ou só na memória?',
  'perde horas com tarefas que poderiam ser automatizadas?',
  'tem um site que não gera oportunidade nenhuma?',
  'sente que, se você parar, a empresa para junto?',
];

const fronts = [
  {
    icon: Globe,
    title: 'Site',
    resolves: 'Sua empresa existe, mas quem procura não encontra — ou encontra e não confia.',
    items: ['Site e landing pages que geram oportunidade', 'Presença profissional, rápida no celular', 'Caminho direto pro WhatsApp e pro agendamento'],
    cta: 'Quero um site que vende',
  },
  {
    icon: LayoutDashboard,
    title: 'Sistema',
    resolves: 'Cliente, agenda e venda espalhados entre planilha, caderno e memória.',
    items: ['CRM e gestão de clientes num lugar só', 'Agendamento e operação organizados', 'Visão clara do que entra, do que falta e do que trava'],
    cta: 'Quero organizar minha operação',
  },
  {
    icon: Bot,
    title: 'Automação com IA',
    resolves: 'Você virou o atendimento, o lembrete e o follow-up da própria empresa.',
    items: ['Atendimento e respostas automáticas no WhatsApp', 'Lembretes, confirmações e follow-up sem esforço', 'IA trabalhando na rotina, com você no comando'],
    cta: 'Quero automatizar meu atendimento',
  },
];

const method = [
  { number: '01', title: 'Diagnóstico', text: 'Mapeamos o negócio e o gargalo que mais custa tempo ou oportunidade. Sem pacote pronto: primeiro entendemos onde aperta.' },
  { number: '02', title: 'Estratégia', text: 'Escolhemos a próxima decisão — a frente certa, na ordem certa — e deixamos o restante para depois.' },
  { number: '03', title: 'Implementação', text: 'Colocamos a solução em funcionamento, mostramos como ela entra na rotina e acompanhamos o uso, corrigindo o que travar.' },
];

const faqs = [
  ['Minha empresa é pequena. Isso serve para mim?', 'Sim. As soluções são dimensionadas de acordo com a realidade e o momento de cada negócio.'],
  ['IA vai substituir minha equipe?', 'O objetivo é reduzir tarefas repetitivas e permitir que as pessoas se concentrem em atividades de maior valor.'],
  ['Vou precisar contratar várias soluções?', 'Não necessariamente. O diagnóstico existe justamente para identificar o que faz sentido agora.'],
  ['Quanto custa?', 'Cada projeto depende da necessidade e da complexidade da implementação. Depois do diagnóstico, apresentamos as alternativas adequadas.'],
  ['Não entendo nada de tecnologia.', 'Você não precisa entender. Nosso papel é traduzir tecnologia em soluções aplicáveis ao seu negócio.'],
];

type FormData = { name: string; email: string; phone: string; company: string; service: string; has_site: string; instagram: string; message: string; website: string };
type FormStatus = 'idle' | 'sending' | 'success' | 'error';
const initialForm: FormData = { name: '', email: '', phone: '', company: '', service: '', has_site: '', instagram: '', message: '', website: '' };

function InstagramIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>; }

function Brand() {
  return (
    <>
      <img src="/logo.svg" alt="" aria-hidden="true" />
      <span className="brand__word">VERTEX<small>CONSULTING</small></span>
    </>
  );
}

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formStatus, setFormStatus] = useState<FormStatus>('idle');
  const [formData, setFormData] = useState(initialForm);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [formError, setFormError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
        const progress = Math.min(window.scrollY / maxScroll, 1);
        document.documentElement.style.setProperty('--scroll-progress', `${progress * 100}%`);
        setScrolled(window.scrollY > 48);
        frame = 0;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    return () => { window.removeEventListener('scroll', onScroll); window.cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    const sections = navItems.map((item) => document.getElementById(item.id)).filter((item): item is HTMLElement => Boolean(item));
    const observer = new IntersectionObserver((entries) => { const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (visible?.target instanceof HTMLElement) setActive(visible.target.id); }, { rootMargin: '-30% 0px -58% 0px', threshold: [0.1, 0.4, 0.7] });
    sections.forEach((section) => observer.observe(section)); return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = formOpen || mobileMenu ? 'hidden' : '';
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && (setFormOpen(false), setMobileMenu(false));
    document.addEventListener('keydown', onKey); return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); };
  }, [formOpen, mobileMenu]);

  const scrollTo = (id: string) => { setMobileMenu(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };
  const openForm = () => { setMobileMenu(false); setFormStatus('idle'); setFormOpen(true); };
  const setField = (key: keyof FormData) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { const value = key === 'phone' ? event.target.value.replace(/\D/g, '').slice(0, 11) : event.target.value; setFormData((current) => ({ ...current, [key]: value })); if (formStatus !== 'idle') setFormStatus('idle'); };
  const canSubmit = Boolean(formData.name.trim() && formData.company.trim() && formData.message.trim()) && formData.phone.replace(/\D/g, '').length >= 10;
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!formRef.current?.reportValidity() || !canSubmit) return;
    setFormStatus('sending');
    setFormError('');
    try {
      await createContact(formData);
      setFormStatus('success');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Não conseguimos enviar agora. Tente novamente.');
      setFormStatus('error');
    }
  };

  return <div className="vertex-site">
    <div className="scroll-progress" aria-hidden="true" />
    <a className="skip-link" href="#main-content">Pular para o conteúdo</a>
    <nav className={`site-nav ${scrolled ? 'site-nav--scrolled' : ''}`} aria-label="Navegação principal">
      <div className="site-nav__inner">
        <button className="brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Vertex Consulting — voltar ao início"><Brand /></button>
        <div className="site-nav__links">
          {navItems.map((item) => <button key={item.id} className={active === item.id ? 'active' : ''} onClick={() => scrollTo(item.id)}>{item.label}</button>)}
          <button className="site-nav__cta" onClick={openForm}>Solicitar diagnóstico <ArrowUpRight size={15} /></button>
        </div>
        <button className="menu-button" onClick={() => setMobileMenu(true)} aria-label="Abrir menu"><Menu size={23} /></button>
      </div>
    </nav>
    {mobileMenu && <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu"><button className="mobile-menu__close" onClick={() => setMobileMenu(false)} aria-label="Fechar menu"><X /></button><div>{navItems.map((item) => <button key={item.id} onClick={() => scrollTo(item.id)}>{item.label}<ArrowUpRight size={17} /></button>)}<button className="vx-btn" onClick={openForm}>Solicitar diagnóstico <ArrowUpRight size={17} /></button></div></div>}

    <main id="main-content">
      {/* 1 · HERO */}
      <section className="vx-hero">
        <div className="vx-hero__inner">
          <div className="vx-hero__copy">
            <p className="vx-eyebrow"><span aria-hidden="true" /> Vertex Consulting · Telêmaco Borba, PR</p>
            <h1>Sua empresa não precisa de mais uma ferramenta. <em>Precisa de estrutura.</em></h1>
            <p className="vx-hero__lead">Sites, sistemas e automação com IA para negócios que cresceram — e ainda dependem do dono para tudo. A Vertex encontra o gargalo e constrói a estrutura que tira o peso das suas costas.</p>
            <div className="vx-hero__actions">
              <button className="vx-btn" onClick={openForm}>Solicitar diagnóstico <ArrowUpRight size={17} /></button>
              <a className="vx-whats" href={getVertexWhatsAppLink()} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Chamar no WhatsApp</a>
            </div>
            <p className="vx-hero__note">Diagnóstico antes de qualquer proposta. Sem pacote empurrado.</p>
          </div>
          <div className="vx-vertex" aria-label="Site, sistema e automação com IA convergindo para a sua operação">
            <p className="vx-vertex__label">O vértice onde tudo se encontra</p>
            <ul className="vx-vertex__fronts">
              <li><strong>Site</strong><span>que gera oportunidade, não só visita</span></li>
              <li><strong>Sistema</strong><span>que organiza cliente, agenda e venda</span></li>
              <li><strong>Automação com IA</strong><span>que atende e responde sem você parar</span></li>
            </ul>
            <div className="vx-vertex__point" aria-hidden="true"><i /></div>
            <p className="vx-vertex__result">Sua operação, <em>organizada.</em></p>
          </div>
        </div>
        <div className="vx-hero__strip">
          <button onClick={() => scrollTo('projetos')}><strong>8</strong><span>projetos no ar para você abrir</span></button>
          <div><strong>TB · PR</strong><span>base em Telêmaco Borba</span></div>
          <div><strong>3</strong><span>frentes: site, sistema e IA</span></div>
          <div><strong>1º</strong><span>diagnóstico antes da proposta</span></div>
        </div>
      </section>

      {/* 2 · PROJETOS */}
      <section id="projetos" className="vx-projects">
        <div className="vx-projects__inner">
          <div className="vx-projects__heading">
            <div>
              <p className="vx-eyebrow"><span aria-hidden="true" /> Projetos da Vertex</p>
              <h2>Não acredite na promessa.<br /><em>Abra o que está no ar.</em></h2>
            </div>
            <p className="vx-projects__intro">Quem constrói site e sistema tem que mostrar o próprio trabalho funcionando. São 8 projetos no ar — clique e veja do jeito que o cliente usa — e 1 em construção, rotulado.</p>
          </div>
          <div className="vx-projects__grid">
            {projects.map((project, index) => {
              const inner = <>
                <span className="vx-card__type" aria-hidden="true">
                  <small>{project.kind}</small>
                  <strong>{project.name}</strong>
                  {project.badge && <span className="vx-card__badge">{project.badge}</span>}
                </span>
                <span className="vx-card__body">
                  <span className="vx-card__meta"><i>{String(index + 1).padStart(2, '0')} / 09</i><small>{project.kind}</small></span>
                  <span className="vx-card__text">{project.text}</span>
                  {project.href
                    ? <span className="vx-card__url">{project.href.replace('https://', '')} <ArrowUpRight size={15} /></span>
                    : <span className="vx-card__soon">Ainda sem link público</span>}
                </span>
              </>;
              return project.href
                ? <a key={project.name} className="vx-card" href={project.href} target="_blank" rel="noreferrer" aria-label={`Abrir ${project.name} em nova aba`}>{inner}</a>
                : <article key={project.name} className="vx-card vx-card--soon" aria-label={`${project.name} — ${project.badge}`}>{inner}</article>;
            })}
          </div>
          <div className="vx-projects__footer">
            <p>Quer o seu negócio nessa lista?</p>
            <button className="vx-btn" onClick={openForm}>Falar sobre meu projeto <ArrowUpRight size={16} /></button>
          </div>
        </div>
      </section>

      {/* 3 · O PROBLEMA */}
      <section id="problema" className="vx-problem">
        <div className="vx-problem__inner">
          <div className="vx-problem__copy">
            <p className="vx-eyebrow vx-eyebrow--dark"><span aria-hidden="true" /> O problema</p>
            <h2>Sua empresa cresceu.<br /><em>A estrutura acompanhou?</em></h2>
            <p>O crescimento começa a pesar quando a operação ainda depende de improviso, memória e da sua disponibilidade total. O esforço existe — falta a estrutura acompanhar.</p>
            <p className="vx-problem__closing">Tecnologia sem estratégia vira mais uma despesa.<br /><strong>A Vertex começa pela rotina e escolhe a ferramenta depois.</strong></p>
          </div>
          <ul className="vx-checklist">
            {painPoints.map((point) => (
              <li key={point}><Check size={17} aria-hidden="true" /><span>Você ainda {point}</span></li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4 · AS TRÊS FRENTES */}
      <section id="frentes" className="vx-fronts">
        <div className="vx-fronts__inner">
          <div className="vx-fronts__heading">
            <p className="vx-eyebrow"><span aria-hidden="true" /> As três frentes</p>
            <h2>Escolha a frente que está pesando <em>agora.</em></h2>
            <p>Site, sistema e automação com IA não são produtos soltos: são as três pontas que se encontram na sua operação organizada. O diagnóstico diz por qual começar.</p>
          </div>
          <div className="vx-fronts__grid">
            {fronts.map(({ icon: Icon, title, resolves, items, cta }, index) => (
              <article key={title} className="vx-front">
                <div className="vx-front__top"><span className="vx-front__num">{String(index + 1).padStart(2, '0')}</span><Icon size={22} aria-hidden="true" /></div>
                <h3>{title}</h3>
                <p className="vx-front__resolves">{resolves}</p>
                <ul>{items.map((item) => <li key={item}><Check size={15} aria-hidden="true" />{item}</li>)}</ul>
                <button className="vx-front__cta" onClick={openForm}>{cta} <ArrowUpRight size={16} /></button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5 · MÉTODO */}
      <section id="metodo" className="vx-method">
        <div className="vx-method__inner">
          <div className="vx-method__heading">
            <p className="vx-eyebrow"><span aria-hidden="true" /> O método Vertex</p>
            <h2>Primeiro entendemos.<br /><em>Depois colocamos de pé.</em></h2>
          </div>
          <ol className="vx-method__steps">
            {method.map((step) => (
              <li key={step.number} className="vx-step">
                <span className="vx-step__num">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 6 · PERGUNTAS FREQUENTES */}
      <section className="vx-faq">
        <div className="vx-faq__inner">
          <div className="vx-faq__heading">
            <p className="vx-eyebrow"><span aria-hidden="true" /> Ainda com dúvidas?</p>
            <h2>Clareza antes<br /><em>da decisão.</em></h2>
          </div>
          <div className="vx-faq__list">
            {faqs.map(([question, answer], index) => (
              <div key={question} className={`vx-faq__item ${openFaq === index ? 'is-open' : ''}`}>
                <button onClick={() => setOpenFaq(openFaq === index ? null : index)} aria-expanded={openFaq === index}>{question}<ChevronDown size={18} aria-hidden="true" /></button>
                {openFaq === index && <p>{answer}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7 · CHAMADA FINAL */}
      <section id="contato" className="vx-final">
        <div className="vx-final__inner">
          <p className="vx-eyebrow vx-eyebrow--dark"><span aria-hidden="true" /> Próximo passo</p>
          <h2>Você está trabalhando <em>para</em> a empresa.<br />E quanto sobra para decidir o próximo passo?</h2>
          <p className="vx-final__lead">A conversa começa pelo que está acontecendo hoje. Depois, decidimos juntos o que vale a pena mudar primeiro.</p>
          <div className="vx-final__actions">
            <button className="vx-btn" onClick={openForm}>Quero solicitar meu diagnóstico <ArrowUpRight size={17} /></button>
            <a className="vx-whats vx-whats--dark" href={getVertexWhatsAppLink()} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Chamar no WhatsApp</a>
          </div>
          <p className="vx-final__note">Diagnóstico antes de qualquer proposta. Sem pacote empurrado.</p>
        </div>
      </section>
    </main>

    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <button className="brand brand--dark" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Vertex Consulting — voltar ao início"><Brand /></button>
          <p>Sites, sistemas e automação com IA para organizar o crescimento do seu negócio.</p>
        </div>
        <nav className="site-footer__links" aria-label="Navegação do rodapé">
          {navItems.map((item) => <button key={item.id} onClick={() => scrollTo(item.id)}>{item.label}</button>)}
          <a href={getVertexWhatsAppLink()} target="_blank" rel="noreferrer"><MessageCircle size={15} /> WhatsApp</a>
          <a href="https://www.instagram.com/vertexxconsulting" target="_blank" rel="noreferrer"><InstagramIcon /> Instagram</a>
        </nav>
        <div className="site-footer__bottom"><span>Telêmaco Borba, PR</span><span>© 2026 Vertex Consulting</span></div>
      </div>
    </footer>

    {formOpen && <div className="form-backdrop" onClick={() => setFormOpen(false)}><div className="form-modal-new" role="dialog" aria-modal="true" aria-labelledby="form-title" onClick={(event) => event.stopPropagation()}><button className="form-close" onClick={() => setFormOpen(false)} aria-label="Fechar formulário"><X size={19} /></button>{formStatus === 'success' ? <div className="form-success"><div className="form-success__icon"><Check /></div><p className="vx-eyebrow"><span aria-hidden="true" /> Contexto recebido</p><h3>Agora temos um ponto de partida.</h3><p>Recebemos suas informações e já avisamos nossa equipe. Vamos ler o seu contexto e chamar você no WhatsApp para a primeira conversa.</p><button className="quiet-link" onClick={() => setFormOpen(false)}>Fechar</button></div> : <><div className="form-head"><p className="vx-eyebrow"><span aria-hidden="true" /> Diagnóstico estratégico</p><h3 id="form-title">Onde sua empresa está perdendo tempo ou oportunidades?</h3><p>Conte o que está acontecendo. Assim, a primeira conversa parte de um contexto real.</p></div><form ref={formRef} className="contact-form-new" onSubmit={handleSubmit}><label>Nome<input required name="name" autoComplete="name" value={formData.name} onChange={setField('name')} placeholder="Seu nome" /></label><label>E-mail <span className="form-optional">(opcional)</span><input type="email" name="email" autoComplete="email" value={formData.email} onChange={setField('email')} placeholder="voce@empresa.com.br" /></label><label>WhatsApp<input required name="phone" type="tel" inputMode="tel" autoComplete="tel" value={formData.phone} onChange={setField('phone')} placeholder="(42) 99999-9999" /></label><label>Empresa<input required name="company" autoComplete="organization" value={formData.company} onChange={setField('company')} placeholder="Nome da empresa" /></label><label>O que precisa mudar primeiro? <span className="form-optional">(opcional)</span><select name="service" value={formData.service} onChange={setField('service')}><option value="">Selecione</option><option>Mais clientes e posicionamento</option><option>Vendas e atendimento</option><option>Produtividade e automação</option><option>Desenvolvimento da equipe</option></select></label><label>Você já tem um site? <span className="form-optional">(opcional)</span><select name="has_site" value={formData.has_site} onChange={setField('has_site')}><option value="">Selecione</option><option>Sim, mas não gera oportunidades</option><option>Sim, funciona bem</option><option>Ainda não</option></select></label><label>Instagram da empresa <span className="form-optional">(opcional)</span><input name="instagram" autoComplete="off" value={formData.instagram} onChange={setField('instagram')} placeholder="@suaempresa" /></label><label className="form-full">Qual é o problema hoje?<textarea required name="message" rows={4} value={formData.message} onChange={setField('message')} placeholder="Descreva o problema que mais ocupa seu tempo." /></label>{formStatus === 'error' && <p className="form-error form-full" role="alert"><CircleAlert size={16} /> {formError || 'Não conseguimos enviar agora. Tente novamente.'}</p>}<label className="form-honeypot" aria-hidden="true">Site<input name="website" tabIndex={-1} autoComplete="off" value={formData.website} onChange={setField('website')} /></label><button className="vx-btn form-full" type="submit" disabled={!canSubmit || formStatus === 'sending'}>{formStatus === 'sending' ? 'Enviando contexto…' : 'Enviar meu contexto'} <ArrowUpRight size={16} /></button><small className="form-full">Só nome, WhatsApp, empresa e problema são obrigatórios. Seus dados são usados apenas para esta conversa.</small></form></>}</div></div>}
  </div>;
}
