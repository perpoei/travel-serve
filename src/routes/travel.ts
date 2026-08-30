const express = require('express');
const travelService = require('../services/travelServices');
const { createStreamResponse } = require('../utils/streamUtils');

const router = express.Router();

router.post('/recommend', async (req: any, res: any) => {
    const { city, budget, days } = req.body;
    if (!city || !budget || !days) {
        return res.status(400).json({ 
            success: false,
            error: '缺少必要的参数: city, budget, days' 
        });
    }

    const result = await travelService.recommend(city, budget, days);
    return res.json(result)
});

router.post('/chat', async (req: any, res: any) => {
    const { message, sessionId } = req.body;
    if (!message || !sessionId) {
        const params = ['message', 'sessionId'];
        return res.status(400).json({
            success: false,
            error: `缺少必要的参数: ${!message ? params[0] : params[1]}$`
        });
    }

    /** 对sse流式接口返回进行处理 */
    const stream = createStreamResponse(res);

    /** 调用大模型获取流式响应 */
    const result = await travelService.chat(message, (chunk: string) => 
        stream.send({type: 'chunk', content: chunk}))

    /** 大模型结束后使用type complete进行标识 */
    stream.send({type: 'complete', data: result})
    stream.end();
});

export = router;