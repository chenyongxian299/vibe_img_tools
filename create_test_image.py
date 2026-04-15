import base64
import sys

# 1x1 像素透明 PNG 的 base64 编码
png_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="

# 解码并保存
png_data = base64.b64decode(png_base64)
with open("test.png", "wb") as f:
    f.write(png_data)

print("测试图片已创建: test.png")
print("文件大小:", len(png_data), "字节")