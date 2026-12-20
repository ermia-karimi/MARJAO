const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync(__dirname + '/script.js', 'utf8');
const builder = source.slice(source.indexOf('function renderCircuitBuilder(){'), source.indexOf('\nfunction calculateCircuitBuilder'));
test('فرم ابتدا تولیدکننده و سپس مصرف‌کننده را نمایش می‌دهد', () => {
  assert.ok(builder.indexOf('مرحله ۱ ـ انتخاب تولیدکننده') < builder.indexOf('مرحله ۲ ـ تعریف مصرف‌کننده‌ها'));
});
test('گروه فرمان پیش‌فرض مشترک است تا شیر اضافی بی‌دلیل ساخته نشود', () => {
  assert.match(builder, /name="ccommand\$\{i\}" type="number" min="1" step="1" value="1" required/);
});
test('بانک تجهیزات بعد از تعریف تولیدکننده و مصرف‌کننده قرار دارد', () => {
  assert.ok(builder.indexOf('مرحله ۳ ـ بانک تجهیزات') > builder.indexOf('مرحله ۲ ـ تعریف مصرف‌کننده‌ها'));
});
test('گزارش ارزیابی پمپ و پیشنهاد موتور در خروجی مدار وجود دارد', () => {
  assert.match(source, /نتیجه ارزیابی تولیدکننده و انتخاب محرک/);
  assert.match(source, /مشخصات پمپ موردنیاز/);
  assert.match(source, /نزدیک‌ترین توان نامی استاندارد بالاتر/);
});
test('حالت چندپمپی شامل موازی، مستقل، Mid-Inlet و سری است', () => {
  assert.match(builder, /value="parallel"/);
  assert.match(builder, /value="independent"/);
  assert.match(builder, /value="multi-inlet"/);
  assert.match(builder, /value="series"/);
});
test('تخصیص منبع مصرف‌کننده در داده ورودی حفظ می‌شود', () => {
  assert.match(source, /sourcePump:fd\.get\('csource'\+i\)\|\|null/);
  assert.match(source, /value="pump-\$\{idx\+1\}"/);
});
test('در ارزیابی مدار مستقل برای هر پمپ گزارش جداگانه ساخته می‌شود', () => {
  assert.match(source, /ارزیابی جداگانه هر پمپ و موتور/);
  assert.match(source, /نیاز این مدار:/);
  assert.match(source, /موتور محرک این پمپ/);
});
test('نوع کنترل هر پمپ جداگانه ثبت می‌شود تا سازگاری موازی قابل بررسی باشد', () => {
  assert.match(builder, /name="pcontrol0"/);
  assert.match(builder, /name="pcontrol\$\{i\}"/);
  assert.match(source, /control:fd\.get\('pcontrol'\+idx\)/);
});
