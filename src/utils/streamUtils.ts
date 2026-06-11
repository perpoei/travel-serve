/** 流式输出处理 */

import express from 'express';

type ChatcompleteRes = 
  | { success: true; reply: string; error?: never }
  | { success: false; error: string; reply?: never };

type StreamDataReq = 
  | { type: 'chunk'; content: string }
  | { type: 'complete'; data: ChatcompleteRes }

export const createStreamResponse = (res: express.Response) => {
    /** 设置响应头 */
    res.setHeader('Content-Type', 'text/event-stream'); // 设置为 SSE 类型
    res.setHeader('Cache-Control', 'no-cache'); // 禁止缓存，确保客户端每次都能接收到最新数据
    res.setHeader('Connection', 'keep-alive'); // 保持长连接，允许持续发送数据

    return {
        send: (data: StreamDataReq) => {
            try {
                /** json字符串,直接输出 */
                res.write(`data: ${JSON.stringify(data)}\n\n`); // 按照 SSE 格式发送数据   
            } catch (error) {
                console.error('发送数据失败:', error);
            }
        },              
        end: () => {
            try {
                res.write('event: end\ndata: {"done":true}'); // 结束响应，关闭连接 
                res.end()
            } catch (error) {
                console.error('流式结束失败:', error);
            }
        },
        error: (message: any) => {
            try {
                res.write(`data: ${JSON.stringify(message)}\n\n`);
                res.end()
            } catch(error) {
                console.error('流式数据错误', error)
            }
        }
            
    }
}