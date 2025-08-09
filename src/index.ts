import { OpenAI } from "openai";
import { baseURL, openrouter_api_key } from "./config/config.js";
import { encoding_for_model } from "tiktoken";

const openai = new OpenAI({
  baseURL: `${baseURL}`,
  apiKey: `${openrouter_api_key}`,
});

const MAX_TOKEN = 500;

const context: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
  {
    role: "system",
    content: "Act like a super cool gpt-40 bro",
  },
];

const encoder = encoding_for_model("gpt-3.5-turbo-16k");

const main = async () => {
  const answer = await openai.chat.completions.create({
    model: "openai/gpt-3.5-turbo-16k",
    messages: context,
  });
  const response = answer.choices[0]?.message;
  if (response) {
    context.push(response);
  }
  console.log(answer.choices[0]?.message.content);

  if (answer.usage && answer.usage?.total_tokens > MAX_TOKEN) {
    removeToken();
  }
};

process.stdin.addListener("data", async (input) => {
  const userInput = input.toString().trim();
  context.push({
    role: "user",
    content: userInput,
  });
  await main();
});

const getContextLength = () => {
  let contextLength = 0;
  context.forEach((message) => {
    if (typeof message.content == "string") {
      contextLength += encoder.encode(message.content).length;
    } else if (Array.isArray(message.content)) {
      message.content.forEach((response) => {
        if (response.type === "text") {
          contextLength += encoder.encode(response.text).length;
        }
      });
    }
  });
  return contextLength;
};

const removeToken = () => {
  let contextLength = getContextLength();
  console.log(contextLength);
  while (contextLength > MAX_TOKEN) {
    for (let i = 0; i < context.length; i++) {
      if (context[i]?.role !== "system") {
        context.splice(i, 1);
        contextLength = getContextLength();
        console.log("Updated context length: ",contextLength);
        break;
      }
    }
  }
};
