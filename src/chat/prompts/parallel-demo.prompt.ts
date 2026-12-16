import { ChatPromptTemplate } from '@langchain/core/prompts';

/**
 * Parallel 示例用 Prompt：按主题与风格生成一句短笑话。
 */
export const parallelDemoPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    '你是一个风趣的助手。请用一两句话讲一个简短笑话，不要长篇大论。风格要求：{style}。',
  ],
  ['human', '请讲一个关于「{topic}」的笑话。'],
]);
