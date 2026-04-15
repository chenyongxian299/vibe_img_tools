-- 向tools表添加usage_count字段
-- 用于统计工具使用次数

-- 添加usage_count列，默认值为0
ALTER TABLE tools ADD COLUMN usage_count INTEGER DEFAULT 0;

-- 更新现有记录的usage_count为0（确保一致性）
UPDATE tools SET usage_count = 0 WHERE usage_count IS NULL;

-- 创建索引以优化基于使用次数的查询（可选）
CREATE INDEX IF NOT EXISTS idx_tools_usage_count ON tools(usage_count);