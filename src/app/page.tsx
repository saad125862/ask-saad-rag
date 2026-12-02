import ChatWidget from '../components/ChatWidget';

const PORTFOLIO_URL = process.env.NEXT_PUBLIC_PORTFOLIO_URL ?? 'https://saad-portfolio-six-woad.vercel.app';

export default function Page() {
  return (
    <main className="shell">
      <a className="back" href={PORTFOLIO_URL}>
        <span aria-hidden="true">←</span> Back to portfolio
      </a>
      <header>
        <h1>Ask Saad</h1>
        <p>
          A RAG chat over Saad’s CV and project notes. It retrieves the most relevant passages, answers only from them,
          and says so when it doesn’t know.
        </p>
      </header>
      <ChatWidget />
      <footer>
        <a href="https://github.com/saad125862/ask-saad-rag" target="_blank" rel="noopener noreferrer">
          Source code
        </a>
        {' · '}
        <a href="mailto:saad125862@gmail.com">saad125862@gmail.com</a>
      </footer>
    </main>
  );
}
