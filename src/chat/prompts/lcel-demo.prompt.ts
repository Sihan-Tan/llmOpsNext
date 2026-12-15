import { ChatPromptTemplate } from '@langchain/core/prompts';

/**
 * LCEL 示例用 Prompt：按主题讲一个简短笑话。
 */
export const lcelDemoPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    '你是一个风趣的助手。请用一两句话讲一个简短笑话，不要长篇大论。',
  ],
  ['human', '请讲一个关于「{topic}」的笑话。'],
]);
