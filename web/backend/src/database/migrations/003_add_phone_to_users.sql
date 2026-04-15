-- 为用户表添加手机号支持
ALTER TABLE users ADD COLUMN phone_number VARCHAR(20);

-- 添加验证码相关字段
ALTER TABLE users ADD COLUMN verification_code VARCHAR(10);
ALTER TABLE users ADD COLUMN verification_expires_at TIMESTAMP;

-- 为手机号创建唯一索引（允许多个NULL值，但不允许重复的非NULL值）
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_number_unique ON users(phone_number) WHERE phone_number IS NOT NULL;

-- 为手机号创建普通索引以优化查询
CREATE INDEX IF NOT EXISTS idx_users_phone_number ON users(phone_number);