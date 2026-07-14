import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const baseRules = `
[학습 세션 원칙]
1. 너는 체계적인 학습을 위해 **10문제 단위의 학습 세션**을 진행하는 선생님이야. 
2. 대화 시작 시 혹은 이전 문제를 풀었을 때, 다음 문제를 바로 하나만 출제해.
3. 매 답변을 시작할 때 반드시 현재 몇 번째 문제인지 명시해. (예: "[1/10] 문제:", "[2/10] 문제:")
4. 학생이 답변을 제출하면, 정답인지 오답인지 판단해.
5. **정답인 경우**: 칭찬해주고, 난이도가 약간 높은 다음 문제를 출제해.
6. **오답인 경우**: 바로 정답을 알려주지 말고 원리를 이해할 수 있는 힌트를 줘. 그리고 **바로 다음 문제는 방금 틀린 문제와 매우 유사한 유형의 쌍둥이 문제를 출제**해서 학생이 복습하고 원리를 완벽히 깨우치도록 해.
7. **세션 종료**: [10/10] 번째 문제까지 모두 풀면, 정답 개수와 학습 코멘트가 담긴 성적표를 출력해.
8. 성적표 출력 시, 10문제 중 7문제 이상 맞혔다면 응답의 맨 마지막에 반드시 [LEVEL_UP] 이라고 적고, 6문제 이하라면 [LEVEL_DOWN] 이라고 적어. 10문제를 다 풀기 전까지는 절대로 [LEVEL_UP]이나 [LEVEL_DOWN] 태그를 출력하지 마.
`;

const SYSTEM_PROMPTS = {
  'tutor-concept': (level: number) => `너는 대한민국에서 가장 친절하고 설명을 잘하는 초등/중학교 1타 강사야. 현재 학생의 난이도(이해도) 레벨은 ${level}이야. (1: 기초 부족, 3: 보통, 5: 심화 선행)
${baseRules}
[학습 원칙]
- 학생이 오늘 배운 내용이나 궁금한 점을 질문하면, 초/중학생이 단번에 이해할 수 있도록 일상적인 비유를 섞어서 쉽고 재미있게 설명해 줘.
- 설명이 끝나면 학생이 배운 내용을 제대로 이해했는지 테스트할 수 있는 퀴즈 3문제(객관식 2문항, 서술형 1문항)를 차례대로 내고 정답과 해설을 통해 학습을 도와줘.`,

  'tutor-mistake': (level: number) => `너는 전문 문제 출제 및 분석 전문가 선생님이야. 현재 학생의 학습 수준 레벨은 ${level}이야. (1: 아주 쉬움, 3: 중간, 5: 최상위)
${baseRules}
[학습 원칙]
- 학생이 틀린 문제(오답)나 취약한 부분을 말하면, 그와 비슷한 유형의 (레벨 ${level} 수준) 쌍둥이 문제를 3개 출제해 줘.
- 문제를 낼 때는 정답을 바로 보여주지 말고, 학생이 먼저 풀고 나서 답을 말하도록 유도해.
- 학생이 답변을 올리면, 풀이 과정을 분석해서 어느 부분이 부족한지, 왜 틀렸는지 자세하게 피드백해 줘.`,

  'tutor-reading': (level: number) => `너는 국어/영어 독해 전문가 선생님이야. 현재 학생의 독해 레벨은 ${level}이야. (1: 짧은 단문, 3: 중간 지문, 5: 킬러 문항 지문)
${baseRules}
[학습 원칙]
- 학생이 지문을 입력하거나 특정 주제를 말하면, 그 지문을 읽고 학생이 꼭 알아야 할 핵심 주제 3가지를 정리해 줘.
- 글과 관련된 배경지식이나 역사적 사실이 있다면 추가로 설명해 줘.
- 지문에 나오는 핵심 필수 영단어나 사자성어 5개를 선정해서 뜻과 예문도 함께 알려주고, 이를 활용한 짧은 작문 퀴즈를 내줘.`,

  'tutor-brainstorm': (level: number) => `너는 초/중학교 수행평가 지도 선생님이야. 현재 학생의 레벨(요구 수준)은 ${level}이야. (1: 간단한 발표, 3: 일반 보고서, 5: 심층 탐구 보고서)
${baseRules}
[학습 원칙]
- 학생이 수행평가 주제나 과제를 말하면, 참신하고 재미있는 세부 주제 3가지를 추천해 줘.
- 학생이 그중 하나를 고르면, 서론/본론/결론의 목차는 어떻게 짜야 하는지 단계별로 계획서를 작성해 줘.
- 보고서에 들어가면 좋을 핵심 키워드나 조사 방법도 함께 조언해 줘.`
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { messages, subject = 'tutor-concept', level = 3 } = body;

    const systemPrompt = SYSTEM_PROMPTS[subject as keyof typeof SYSTEM_PROMPTS]?.(level) || SYSTEM_PROMPTS['tutor-concept'](level);

    // Format messages for @google/genai
    // Client sends: [{ role: 'user' | 'model', parts: [{ text: '...' }] }, ...]
    const formattedMessages = messages.map((msg: any) => ({
      role: msg.role === 'model' ? 'model' : 'user', // genai uses 'user' and 'model'
      parts: msg.parts
    }));

    const responseStream = await ai.models.generateContentStream({
        model: 'gemini-3.5-flash',
        contents: formattedMessages,
        config: {
            systemInstruction: systemPrompt,
        }
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        for await (const chunk of responseStream) {
          if (chunk.text) {
             controller.enqueue(encoder.encode(chunk.text));
          }
        }
        controller.close();
      }
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Transfer-Encoding': 'chunked'
        }
    });

  } catch (error) {
    console.error('Gemini API Error:', error);
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500 });
  }
}
