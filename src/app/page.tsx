import ChatWidget from '../components/ChatWidget';

export default function Page() {
  return (
    <main className="shell">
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
