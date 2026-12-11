/*
 * @Author: xtan tanxuan@163.com
 * @Date: 2026-12-10 16:24:22
 * @LastEditors: xtan
 * @LastEditTime: 2026-12-10 17:27:19
 * @Description: file content
 */
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
  PipelinePromptTemplate,
  PromptTemplate,
} from '@langchain/core/prompts';

const prompt = ChatPromptTemplate.fromMessages([
  ['ai', '我是AI助手，现在时间时{time},很高兴为你服务。'],
  new MessagesPlaceholder('history'),
  ['user', '请讲一个关于{subject}的笑话。'],
]);

const result = await prompt.invoke({
  time: new Date().toISOString(),
  history: [
    ['user', '你好，我是小明。'],
    ['ai', '我是ChatGPT，很高兴认识你。'],
  ],
  subject: '狗',
});

// console.log(result.toString());

const fullTemplate = PromptTemplate.fromTemplate(`
  {instruction}
  {example}
  {start}
`);

/**
 * 描述模板
 */
const instructionPrompt = PromptTemplate.fromTemplate('你正在模拟{person}');
/**
 * 示例模板
 */
const examplePrompt = PromptTemplate.fromTemplate(`下面是一个交互例子：
Q: {example_q}
A: {example_a}
`);

/**
 * 开始模板
 */
const startPrompt =
  PromptTemplate.fromTemplate(`现在，你是一个真实的人，请回答用户的问题:

Q: {input}
A:
`);

const pipelinePrompts = new PipelinePromptTemplate({
  pipelinePrompts: [
    { name: 'instruction', prompt: instructionPrompt },
    { name: 'example', prompt: examplePrompt },
    { name: 'start', prompt: startPrompt },
  ],
  finalPrompt: fullTemplate,
});

const result1 = await pipelinePrompts.format({
  person: '雷军',
  example_q: '你最喜欢的汽车是什么?',
  example_a: '我最喜欢的是特斯拉。',
  input: '你最喜欢的手机是什么?',
});

console.log(result1.toString());
