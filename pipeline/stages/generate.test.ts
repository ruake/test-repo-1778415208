import { describe, it, expect } from 'vitest'
import { parseResponse } from './generate.js'

describe('parseResponse', () => {
  it('parses direct JSON', () => {
    const result = parseResponse('{"hello": "world"}')
    expect(result).toEqual({ hello: 'world' })
  })

  it('extracts JSON from code block', () => {
    const input = 'Some text\n```json\n{"key": "value"}\n```\nmore text'
    const result = parseResponse(input)
    expect(result).toEqual({ key: 'value' })
  })

  it('extracts first JSON object from text', () => {
    const input = 'Here is the result: {"a": 1} and some trailing text'
    const result = parseResponse(input)
    expect(result).toEqual({ a: 1 })
  })

  it('extracts JSON from SSE-style events', () => {
    const input = 'data: {"type": "text", "part": {"text": "{\\"nested\\": \\"json\\"}"}}\n\ndata: [DONE]'
    const result = parseResponse(input)
    expect(result).toEqual({ nested: 'json' })
  })

  it('returns null for empty text', () => {
    expect(parseResponse('')).toBeNull()
    expect(parseResponse('  \n  ')).toBeNull()
  })

  it('returns null for invalid text', () => {
    expect(parseResponse('not json at all')).toBeNull()
  })

  it('picks first JSON from multimatch', () => {
    const input = '{"first": 1} trailing {"second": 2}'
    const result = parseResponse(input)
    expect(result).toEqual({ first: 1 })
  })
})
