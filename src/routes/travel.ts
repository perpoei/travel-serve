import express from 'express';
import travelService from '../services/travelServices.ts';
import { createStreamResponse } from '../utils/streamUtils.ts';

const router = express.Router();

router.post('/recommend', async (req, res) => {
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

router.post('/chat', (req, res) => {
    const { message } = req.body;
    if (!message) {
        return res.status(400).json({
            success: false,
            error: '缺少必要的参数: message'
        });
    }

    /** 对sse流式接口返回进行处理 */
    createStreamResponse(res);
    return res.json({
        msg: '聊天接口',
        timeStamp: new Date().toISOString()
    })
});

export default router;