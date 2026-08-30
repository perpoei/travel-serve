import { BaseMessage } from "@langchain/core/messages";
const { ChatOpenAI } = require('@langchain/openai');
const { HumanMessage, SystemMessage, AIMessage } = require('@langchain/core/messages');
require('dotenv/config');

type ChatcompleteRes = 
  | { success: true; reply: string; error?: never }
  | { success: false; error: string; reply?: never };

class TravelService {
    llm: any;
    private sessionHistories: Map<string, BaseMessage[]> = new Map();
    constructor() {
        this.llm = null;
        // 初始化服务，例如连接数据库、加载模型等
        this.initLLM();
    }

    initLLM() {
        const provider = process.env.MODEL_PROVIDER;

        let apikey, baseURL, model;
        if (provider === 'LONGCAT') {
            apikey = process.env.LONGCAT_API_KEY;
            baseURL = process.env.LONGCAT_BASE_URL;
            model = process.env.LONGCAT_MODEL;
        } else {
            throw new Error('Unsupported MODEL_PROVIDER: ' + provider);
        }
        this.llm = new ChatOpenAI({
            configuration: {
                baseURL: baseURL,
            },
            apiKey: apikey,
            model, /* 模型名称，需与环境变量中配置一致 */
            temperature: 0.9, /** 输出间隔 */
            streaming: true, /** 开启流式输出 */
        });
    }


    /** 推荐旅行 */
    async recommend(city: string, budget: number, days: number) {
        if (budget < 100 || days < 1 || days > 30) {
            throw new Error('预算不能低于100，旅行天数必须在1到30之间');
        }

        /** 提示词数据 */
        const prompts = this.getTravelPrompt(city, budget, days);
        try {
            /** 调用llm，获取旅行推荐结果 */
            const response = await this.llm?.invoke(prompts);

            /** 解析大模型返回的结果 */
            const fullResponse = response?.content || ""

            if (typeof fullResponse === 'string') {
                try {
                    const jsonMatch = fullResponse.match(/```json\n([\s\S]*?)\n```/) ||
                        fullResponse.match(/```\n([\s\S]*?)\n```/) ||
                        fullResponse.match(/\{[\s\S]*\}/);

                    /** 解析JSON数据 */
                    const resData = JSON.parse(jsonMatch ? jsonMatch[1] : fullResponse);
                    return resData;
                } catch (err) {
                    return {
                        success: false,
                        error: 'JSON解析失败，可能是模型输出格式不正确: ',
                        rowResponse: err instanceof Error ? err.message : '未知错误',
                    }
                }
            }

        } catch (err) {
            return {
                success: false,
                error: err instanceof Error ? err.message : '未知错误'
            }
        }

    }

    /** 提示词 */
    getTravelPrompt(city: string, budget: number, days: number): any[] {
        return [
            new HumanMessage(`你是一个专业的旅游规划师，擅长根据用户的需求生成详细的旅行行程。
请根据以下信息为用户生成一份详细的旅游规划：
- 目的地城市：${city}
- 预算：${budget}元
- 旅行天数：${days}天

要求：
1. 每天的行程安排（上午、下午、晚上）
2. 每个景点的详细介绍
3. 交通建议
4. 预算分配明细
5. 注意事项

请以JSON格式输出，结构如下：
{
  "success": true,
  "city": "城市名",
  "days": 天数,
  "totalBudget": 总预算,
  "dailyItinerary": [
    {
      "day": 1,
      "date": "第1天",
      "morning": {
        "spot": "景点名称",
        "duration": "游览时长",
        "ticket": "门票价格",
        "transportation": "交通方式",
        "description": "景点介绍"
      },
      "afternoon": {
        "spot": "景点名称",
        "duration": "游览时长",
        "ticket": "门票价格",
        "transportation": "交通方式",
        "description": "景点介绍"
      },
      "evening": {
        "spot": "活动名称",
        "duration": "活动时长",
        "ticket": "费用",
        "transportation": "交通方式",
        "description": "活动介绍"
      }
    }
  ],
  "budgetBreakdown": {
    "accommodation": 住宿费用,
    "food": 餐饮费用,
    "transportation": 交通费用,
    "tickets": 门票费用,
    "other": 其他费用
  },
  "tips": ["提示1", "提示2", "提示3"],
  "warnings": ["注意事项1", "注意事项2"]
}

请确保JSON格式正确，可以被解析。`)
        ]
    }

    /** 流式对话 */
    async chat(message: string, streamCallback: Function, sessionId: string): Promise<ChatcompleteRes> {
        /** 获取或初始化该会话历史 */
        if (!this.sessionHistories.has(sessionId)) {
            this.sessionHistories.set(sessionId, []);
        }

        const history = this.sessionHistories.get(sessionId) ?? [];
        this.sessionHistories.set(sessionId, history);

        /** 追加用户信息 */
        history.push(new HumanMessage(message));

        /** 组装参数, 组装完整消息， systemMessage + 历史消息 */
        const messages = [
            new SystemMessage('you are a friendly guy, try to use Chinese ask questions, thank you'),
            ...history
            // new HumanMessage(message)
        ]
        
        try {
             /** stream: 流式输出  invoke: 全部输出 */
        /** 调用大模型获取流式响应 */
        const stream = await this.llm?.stream(messages)

        let fullResponse = ''

        if (stream) {
            for await (const chunk of stream) {
               const content = chunk.content as string || '' 
               if(content.trim() === '') {
                    continue
                }
                fullResponse += content

                /** 调用 */
                if(streamCallback) {
                    streamCallback(content)
                }
            }
        }

        /** 追加AI回复到历史 */
        history.push(new AIMessage(fullResponse));

        return {
            success: true,
            reply: fullResponse
        }
        } catch(err) {
            return {
                success: false,
                error: err instanceof Error ? err.message : '未知错误'
            }
        }

    }
}

export = new TravelService();