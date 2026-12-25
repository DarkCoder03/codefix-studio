import { describe, expect, it } from 'vitest';
import { csvToJson, fixCsv, fixJson, fixLoops, runAutoFix } from './fixEngine';

describe('fixEngine', () => {
  it('repairs single quotes, trailing commas, and unquoted keys in JSON', () => {
    const res = fixJson("{ name: 'Anup', items: [1, 2,], }");
    expect(res.ok).toBe(true);
    expect(res.error).toBeNull();
    expect(JSON.parse(res.output)).toEqual({ name: 'Anup', items: [1, 2] });
  });

  it('normalizes semicolon CSV and converts to JSON', () => {
    const fixed = fixCsv('id;name\n1;Anup\n2;Riya');
    expect(fixed.output).toBe('id,name\n1,Anup\n2,Riya');
    expect(JSON.parse(csvToJson('id;name\n1;Anup'))).toEqual([{ id: '1', name: 'Anup' }]);
  });

  it('fixes Python indentation and C-family loop braces', () => {
    const py = runAutoFix('loops', 'for x in items:\nprint(x)', { loopLang: 'PY' });
    expect(py.output).toContain('  print(x)');

    const js = fixLoops('for (let i = 0; i < 3; i++ {\n  console.log(i)', 'JS');
    expect(js.output).toContain(')');
    expect(js.output).toContain('}');
  });
});