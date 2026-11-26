import { useState, useRef, useEffect } from "react";

function App() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [docFile, setDocFile] = useState("");
  const bottomRef = useRef(null);

  const sessionId = useState(() => {
    const existing = sessionStorage.getItem("sessionId");
    if (existing) return existing;
    const id = crypto.randomUUID();
    sessionStorage.setItem("sessionId", id);
    return id;
  })[0];

  const API_URL = import.meta.env.VITE_API_URL; // ✅ FIX: define once

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    const userMessage = message;

    setMessages((prev) => [...prev, { role: "user", text: userMessage }]);
    setMessage("");
    setLoading(true);
    setDocFile("");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(`${API_URL}/response`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          session_id: sessionId,
          chat_history: messages.slice(-10).map((msg) => ({
            role: msg.role === "ai" ? "assistant" : "user",
            content: msg.text,
          })),
        }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error("Server error");

      const data = await response.json();
      setMessages((prev) => [...prev, { role: "ai", text: data.plan_text }]);
      setDocFile(data.doc_file);

    } catch (error) {
      if (error.name !== "AbortError") {
        setMessages((prev) => [
          ...prev,
          { role: "ai", text: "Something went wrong. Please try again." },
        ]);
      }
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-2xl mx-auto p-12">
      <header className="text-center py-6">
        <h1 className="text-4xl text-blue-400">NextStep AI</h1>
        <p className="text-lg font-bold">Schedule your life with us</p>
      </header>

      <main className="flex-1 overflow-y-auto px-4 flex flex-col gap-3">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`p-4 rounded-3xl whitespace-pre-wrap max-w-[80%] ${
              msg.role === "user"
                ? "bg-blue-400 text-white self-end"
                : "bg-gray-200 self-start"
            }`}
          >
            {msg.text}
          </div>
        ))}

        {loading && (
          <p className="bg-gray-200 p-4 rounded-3xl self-start max-w-[80%]">
            AI is thinking...
          </p>
        )}

        {docFile && (
          <a
            href={`${API_URL}/downloads?doc_file=${encodeURIComponent(docFile)}`}
            className="bg-green-400 hover:bg-green-500 text-white px-6 py-3 rounded-2xl self-start"
            download
          >
            Download DOCX
          </a>
        )}

        <div ref={bottomRef} />
      </main>

      <footer className="px-4 py-4">
        <form
          onSubmit={handleSubmit}
          className="flex items-center border-4 rounded-3xl p-2 gap-3"
        >
          <input
            type="text"
            className="flex-1 h-12 rounded-3xl px-3 outline-none"
            placeholder="Write something"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-400 hover:bg-blue-500 disabled:opacity-50 w-12 h-12 rounded-full shrink-0"
          >
            ⌯⌲
          </button>
        </form>
      </footer>
    </div>
  );
}

export default App;
