import { describe, expect, it } from 'vitest'
import { markdownToHtml, tsvToHtml } from '../src/nodes/markdown'

describe('markdownToHtml', () => {
  it('纯文本不转换', () => {
    expect(markdownToHtml('第一行\n第二行 5 * 3 * 2')).toBeNull()
  })
  it('标题、段落、列表、行内格式', () => {
    expect(markdownToHtml('# 大纲\n#### 深层\n正文 **重点** 和 *语气*\n- 甲\n- 乙\n1. 一\n2. 二')).toBe(
      '<h1>大纲</h1><h3>深层</h3><p>正文 <strong>重点</strong> 和 <em>语气</em></p>'
      + '<ul><li>甲</li><li>乙</li></ul><ol><li>一</li><li>二</li></ol>')
  })
  it('表格', () => {
    expect(markdownToHtml('| 场次 | 地点 |\n|:--|--:|\n| 1 | 地铁站 |')).toBe(
      '<table><thead><tr><th>场次</th><th>地点</th></tr></thead><tbody><tr><td>1</td><td>地铁站</td></tr></tbody></table>')
  })
  it('分割线、引用、代码块', () => {
    expect(markdownToHtml('甲\n\n---\n> 引用 **重点**\n> 第二行\n```\nconst a = 1 * 2 * 3\n```')).toBe(
      '<p>甲</p><hr><blockquote><p>引用 <strong>重点</strong></p><p>第二行</p></blockquote>'
      + '<pre><code>const a = 1 * 2 * 3</code></pre>')
    expect(markdownToHtml('* * *')).toBe('<hr>')
  })
  it('行内代码、删除线、链接', () => {
    expect(markdownToHtml('用 `**原样**` ~~删掉~~ [官网](https://a.com) [坏链](javascript:x)')).toBe(
      '<p>用 <code>**原样**</code> <s>删掉</s> <a href="https://a.com">官网</a> 坏链</p>')
  })
  it('嵌套列表与任务清单', () => {
    expect(markdownToHtml('- 甲\n  - 甲一\n  - 甲二\n- 乙\n- [ ] 待办\n- [x] 完成')).toBe(
      '<ul><li>甲<ul><li>甲一</li><li>甲二</li></ul></li><li>乙</li><li>☐ 待办</li><li>☑ 完成</li></ul>')
    expect(markdownToHtml('1. 一\n   - 细节\n2. 二')).toBe('<ol><li>一<ul><li>细节</li></ul></li><li>二</li></ol>')
  })
  it('转义 HTML', () => {
    expect(markdownToHtml('# <b>x</b>')).toBe('<h1>&lt;b&gt;x&lt;/b&gt;</h1>')
  })
})

describe('tsvToHtml', () => {
  it('Excel 复制的表格', () => {
    expect(tsvToHtml('场次\t地点\n1\t地铁站\n')).toBe(
      '<table><thead><tr><th>场次</th><th>地点</th></tr></thead><tbody><tr><td>1</td><td>地铁站</td></tr></tbody></table>')
  })
  it('列数不齐或单行不当表格', () => {
    expect(tsvToHtml('a\tb\nc')).toBeNull()
    expect(tsvToHtml('a\tb')).toBeNull()
  })
})
