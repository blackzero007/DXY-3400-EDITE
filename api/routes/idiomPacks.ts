import express, { type Request, type Response } from 'express';
import { idiomPackService } from '../services/idiomPackService.js';

const router = express.Router();

router.get('/', (_req: Request, res: Response): void => {
  try {
    const packs = idiomPackService.listPacks();
    res.json({ success: true, data: packs });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取成语包列表失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.get('/enabled', (_req: Request, res: Response): void => {
  try {
    const packs = idiomPackService.listEnabledPacks();
    res.json({ success: true, data: packs });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取可用成语包列表失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.get('/:id', (req: Request, res: Response): void => {
  try {
    const pack = idiomPackService.getPack(req.params.id);
    if (!pack) {
      res.status(404).json({ success: false, error: '成语包不存在' });
      return;
    }
    const { idioms, ...rest } = pack;
    res.json({ success: true, data: { ...rest, idiomCount: idioms.length } });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取成语包详情失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.post('/', (req: Request, res: Response): void => {
  try {
    const { name, description, author, idioms } = req.body;
    if (!name || !Array.isArray(idioms)) {
      res.status(400).json({ success: false, error: '缺少必填字段：name 或 idioms' });
      return;
    }
    const result = idiomPackService.createPack({ name, description, author, idioms });
    if (!result.success) {
      res.status(400).json({ success: false, error: result.errors?.join('；') || '创建失败' });
      return;
    }
    const { idioms: _idioms, ...rest } = result.pack!;
    res.status(201).json({ success: true, data: { ...rest, idiomCount: _idioms.length } });
  } catch (err) {
    const message = err instanceof Error ? err.message : '创建成语包失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.post('/upload', (req: Request, res: Response): void => {
  try {
    const { name, description, author, content } = req.body;

    if (!name) {
      res.status(400).json({ success: false, error: '缺少成语包名称' });
      return;
    }

    if (content === undefined || content === null) {
      res.status(400).json({ success: false, error: '缺少成语包内容' });
      return;
    }

    let parsedContent: unknown;
    if (typeof content === 'string') {
      try {
        parsedContent = JSON.parse(content);
      } catch {
        res.status(400).json({ success: false, error: 'JSON解析失败，请检查格式' });
        return;
      }
    } else {
      parsedContent = content;
    }

    const validation = idiomPackService.validatePackContent(parsedContent);
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        error: '成语校验失败',
        details: validation.errors,
      });
      return;
    }

    const result = idiomPackService.createPack({
      name,
      description,
      author,
      idioms: validation.idioms!,
    });

    if (!result.success) {
      res.status(400).json({
        success: false,
        error: result.errors?.join('；') || '创建失败',
      });
      return;
    }

    const { idioms: _idioms, ...rest } = result.pack!;
    res.status(201).json({
      success: true,
      message: `成语包导入成功，共 ${_idioms.length} 条成语`,
      data: { ...rest, idiomCount: _idioms.length },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '导入成语包失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.put('/:id', (req: Request, res: Response): void => {
  try {
    const result = idiomPackService.updatePack(req.params.id, req.body);
    if (!result.success) {
      const status = result.message?.includes('不存在') ? 404 : 400;
      res.status(status).json({
        success: false,
        error: result.message || result.errors?.join('；') || '更新失败',
      });
      return;
    }
    const { idioms: _idioms, ...rest } = result.pack!;
    res.json({ success: true, data: { ...rest, idiomCount: _idioms.length } });
  } catch (err) {
    const message = err instanceof Error ? err.message : '更新成语包失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.delete('/:id', (req: Request, res: Response): void => {
  try {
    const result = idiomPackService.deletePack(req.params.id);
    if (!result.success) {
      const status = result.message?.includes('不存在') ? 404 : 400;
      res.status(status).json({ success: false, error: result.message || '删除失败' });
      return;
    }
    res.json({ success: true, message: '删除成功' });
  } catch (err) {
    const message = err instanceof Error ? err.message : '删除成语包失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.patch('/:id/enable', (req: Request, res: Response): void => {
  try {
    const result = idiomPackService.setEnabled(req.params.id, true);
    if (!result.success) {
      const status = result.message?.includes('不存在') ? 404 : 400;
      res.status(status).json({ success: false, error: result.message || '启用失败' });
      return;
    }
    const { idioms: _idioms, ...rest } = result.pack!;
    res.json({ success: true, data: { ...rest, idiomCount: _idioms.length } });
  } catch (err) {
    const message = err instanceof Error ? err.message : '启用成语包失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.patch('/:id/disable', (req: Request, res: Response): void => {
  try {
    const result = idiomPackService.setEnabled(req.params.id, false);
    if (!result.success) {
      const status = result.message?.includes('不存在') ? 404 : 400;
      res.status(status).json({ success: false, error: result.message || '禁用失败' });
      return;
    }
    const { idioms: _idioms, ...rest } = result.pack!;
    res.json({ success: true, data: { ...rest, idiomCount: _idioms.length } });
  } catch (err) {
    const message = err instanceof Error ? err.message : '禁用成语包失败';
    res.status(500).json({ success: false, error: message });
  }
});

router.post('/validate', (req: Request, res: Response): void => {
  try {
    const { content } = req.body;
    if (content === undefined || content === null) {
      res.status(400).json({ success: false, error: '缺少内容' });
      return;
    }

    let parsedContent: unknown;
    if (typeof content === 'string') {
      try {
        parsedContent = JSON.parse(content);
      } catch {
        res.status(400).json({ success: false, error: 'JSON解析失败，请检查格式' });
        return;
      }
    } else {
      parsedContent = content;
    }

    const validation = idiomPackService.validatePackContent(parsedContent);
    res.json({
      success: validation.valid,
      valid: validation.valid,
      errors: validation.errors,
      idiomCount: validation.idioms?.length || 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '校验失败';
    res.status(500).json({ success: false, error: message });
  }
});

export default router;
