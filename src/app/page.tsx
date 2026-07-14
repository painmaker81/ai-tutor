'use client';

import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import 'katex/dist/katex.min.css';
import { Send, Book, Calculator, Globe, Edit3, ArrowLeft, ArrowUp, ArrowDown } from 'lucide-react';

const SUBJECTS = [
  { id: 'tutor-concept', name: '1타 강사 (개념)', icon: Book, color: 'bg-blue-500', topics: ['오늘 배운 내용 비유로 설명해줘', '개념 확인 퀴즈 3문제 내줘'] },
  { id: 'tutor-mistake', name: '오답노트 선생님', icon: Edit3, color: 'bg-red-500', topics: ['틀린 문제랑 비슷한 문제 내줘', '내 풀이 과정 피드백 해줘'] },
  { id: 'tutor-reading', name: '독해 전문가 (지문분석)', icon: Globe, color: 'bg-green-500', topics: ['이 지문의 핵심 주제 3가지 찾아줘', '배경지식과 필수 어휘 알려줘'] },
  { id: 'tutor-brainstorm', name: '수행평가 지도사', icon: Calculator, color: 'bg-purple-500', topics: ['참신한 세부 주제 3가지 추천해줘', '서론/본론/결론 목차 짜줘'] }
];

export default function Home() {
  const [subject, setSubject] = useState<string | null>(null);
  const [messages, setMessages] = useState<{role: 'user'|'model', parts: [{text: string}]}[]>([]);
  const [input, setInput] = useState('');
  const [level, setLevel] = useState(3);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeSubject = SUBJECTS.find(s => s.id === subject);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (overrideText?: string | React.MouseEvent | React.KeyboardEvent) => {
    const textToSend = typeof overrideText === 'string' ? overrideText : input;
    if (!textToSend.trim() || !subject || isLoading) return;

    const userMessage: { role: 'user' | 'model', parts: [{ text: string }] } = { 
      role: 'user', 
      parts: [{ text: textToSend }] 
    };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    if (typeof overrideText !== 'string') setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages, subject, level })
      });

      if (!response.ok) throw new Error('API request failed');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let aiText = '';

      setMessages(prev => [...prev, { role: 'model', parts: [{ text: '' }] }]);

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          aiText += chunk;

          // Process text for display, stripping out tags
          let displayText = aiText.replace(/\[LEVEL_UP\]/g, '').replace(/\[LEVEL_DOWN\]/g, '').replace(/\[LEVEL_KEEP\]/g, '').trim();

          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1].parts[0].text = displayText;
            return updated;
          });
        }

        // Process level changes at the end
        if (aiText.includes('[LEVEL_UP]') && level < 5) {
          setLevel(prev => Math.min(prev + 1, 5));
        } else if (aiText.includes('[LEVEL_DOWN]') && level > 1) {
          setLevel(prev => Math.max(prev - 1, 1));
        }
      }

    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!subject) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <h1 className="text-3xl md:text-5xl font-bold text-gray-800 mb-4 tracking-tight">안티그래비티 AI 튜터</h1>
        <p className="text-gray-500 mb-12 text-lg">어떤 선생님과 공부할까요?</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 w-full max-w-4xl">
          {SUBJECTS.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSubject(s.id);
                setMessages([{ role: 'model', parts: [{ text: `안녕! 나는 너의 맞춤형 ${s.name}야. 오늘 어떤 내용을 공부하고 싶니?` }] }]);
                setLevel(3); // Reset level
              }}
              className="group flex flex-col items-center justify-center bg-white p-6 md:p-8 rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 hover:-translate-y-2"
            >
              <div className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center text-white mb-4 ${s.color} shadow-lg group-hover:scale-110 transition-transform`}>
                <s.icon size={36} />
              </div>
              <span className="text-lg md:text-xl font-semibold text-gray-700">{s.name}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] bg-gray-50 overflow-hidden">
      <header className="bg-white px-4 py-3 md:px-6 md:py-4 border-b flex items-center justify-between shadow-sm shrink-0 z-10">
        <div className="flex items-center gap-3 md:gap-4">
          <button onClick={() => setSubject(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
            <ArrowLeft size={24} />
          </button>
          <div className={`w-8 h-8 md:w-10 md:h-10 rounded-xl flex items-center justify-center text-white ${activeSubject?.color}`}>
            {activeSubject && <activeSubject.icon size={20} />}
          </div>
          <div>
            <h2 className="font-bold text-gray-800 text-base md:text-lg">{activeSubject?.name}</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-medium">난이도: 레벨 {level}</span>
              <div className="flex gap-1 bg-gray-100 rounded-full px-1">
                <button onClick={() => setLevel(Math.min(5, level + 1))} className="text-gray-400 hover:text-green-500 p-1" title="난이도 올리기"><ArrowUp size={12}/></button>
                <button onClick={() => setLevel(Math.max(1, level - 1))} className="text-gray-400 hover:text-red-500 p-1" title="난이도 낮추기"><ArrowDown size={12}/></button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 md:p-6 relative">
        <div className="max-w-3xl mx-auto space-y-6 pb-6">
          {messages.length === 1 && !messages[0].parts[0].text.includes('[') && (
            <div className="flex justify-start">
              <div className="bg-white border border-blue-100 rounded-3xl rounded-bl-none p-5 shadow-sm w-full md:max-w-[85%]">
                <p className="text-gray-700 font-medium mb-4">어떤 과정을 공부할까요?</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3">
                  {activeSubject?.topics?.map((topic) => (
                    <button
                      key={topic}
                      onClick={() => handleSend(`${topic}`)}
                      className="text-left px-4 py-3 md:py-4 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 hover:shadow-sm transition-all border border-blue-200 text-sm md:text-base font-semibold"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-3xl p-4 md:p-5 shadow-sm ${msg.role === 'user' ? 'bg-gray-800 text-white rounded-br-none' : 'bg-white border border-gray-100 rounded-bl-none text-gray-800'}`}>
                <div className={`prose prose-sm md:prose-base max-w-none ${msg.role === 'user' ? 'prose-invert' : ''}`}>
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm, remarkMath]} 
                    rehypePlugins={[rehypeKatex]}
                  >
                    {msg.parts[0].text}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-100 rounded-3xl rounded-bl-none p-5 shadow-sm text-gray-400 flex gap-2">
                <span className="animate-bounce">●</span><span className="animate-bounce delay-100">●</span><span className="animate-bounce delay-200">●</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      <footer className="bg-white border-t p-3 md:p-4 shrink-0 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-10">
        <div className="max-w-3xl mx-auto flex gap-2 md:gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="선생님에게 메시지 보내기..."
            className="flex-1 rounded-2xl bg-gray-100 border-transparent px-4 py-3 md:px-6 md:py-4 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-700 text-sm md:text-base"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={`p-3 md:p-4 rounded-2xl flex items-center justify-center transition-all ${!input.trim() || isLoading ? 'bg-gray-200 text-gray-400' : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg'}`}
          >
            <Send size={20} className="md:w-6 md:h-6" />
          </button>
        </div>
      </footer>
    </div>
  );
}
