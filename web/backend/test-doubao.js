// 测试豆包提供商参数处理
const path = require('path');
const fs = require('fs');

// 由于是CommonJS环境，我们需要加载TypeScript编译后的代码
// 这里直接模拟参数并检查逻辑

console.log('测试豆包提供商参数处理...');

// 模拟参数
const parameters = {
  generateType: 'series',
  aspectRatio: '1:1',
  quality: '2k',
  outputFormat: 'png',
  removeBackground: true,
  addShadow: false,
  shadowIntensity: 'medium',
  backgroundColor: '#FFFFFF',
  enableEdgeSmoothing: true,
  keepShadows: false,
  customSize: null
};

// 模拟模型配置
const modelConfig = {
  apiKey: 'test-key',
  apiEndpoint: 'https://ark.cn-beijing.volces.com/api/v3/images/generations',
  modelName: 'doubao-seededit-3.0-i2i-250628',
  // 自定义参数
  steps: 30,
  guidance_scale: 8.0,
  extra_param: 'value'
};

console.log('参数:', JSON.stringify(parameters, null, 2));
console.log('模型配置:', JSON.stringify(modelConfig, null, 2));

// 测试清晰度映射
function mapQualityToClarity(quality) {
  switch (quality) {
    case '1k': return 'medium';
    case '2k': return 'high';
    case '4k': return 'high';
    default: return 'high';
  }
}

// 测试基础尺寸
function getBaseSize(clarity) {
  switch (clarity) {
    case '1k': return 1024;
    case '2k': return 2048;
    case '4k': return 4096;
    case 'high': return 2048;
    case 'medium': return 1024;
    case 'low': return 512;
    default: return 1024;
  }
}

const clarity = mapQualityToClarity(parameters.quality);
const baseSize = getBaseSize(clarity);
console.log(`quality: ${parameters.quality} -> clarity: ${clarity} -> baseSize: ${baseSize}`);

// 测试生成类型
let numImages = 1;
if (parameters.generateType === 'series') {
  numImages = 3;
}
console.log(`generateType: ${parameters.generateType} -> numImages: ${numImages}`);

// 测试自定义参数提取
const standardFields = ['apiKey', 'apiEndpoint', 'modelName', 'name', 'vendor_name', 'vendor_description', 'id', 'vendor_id', 'model_type', 'is_active', 'created_at', 'updated_at'];
let customConfig = {};
for (const key in modelConfig) {
  if (!standardFields.includes(key) && modelConfig[key] !== undefined) {
    customConfig[key] = modelConfig[key];
  }
}
console.log('提取的自定义参数:', customConfig);

console.log('测试完成');