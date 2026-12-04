import { highlightLines, tokenizeLine, tokenColor } from './ideHighlight';

describe('IDE syntax highlighting', () => {
  it('tokenizes JavaScript keywords, strings and comments', () => {
    const tokens = tokenizeLine('const total = "Go"; // launch', 'javascript');
    expect(tokens.map((token) => [token.type, token.text])).toEqual([
      ['keyword', 'const'],
      ['identifier', 'total'],
      ['string', '"Go"'],
      ['comment', '// launch'],
    ]);
  });

  it('tokenizes numbers', () => {
    const tokens = tokenizeLine('const total = 42;', 'javascript');
    expect(tokens.map((token) => [token.type, token.text])).toEqual([
      ['keyword', 'const'],
      ['identifier', 'total'],
      ['number', '42'],
    ]);
  });

  it('tokenizes Python comments and keywords', () => {
    const tokens = tokenizeLine('def run():  # start', 'python');
    expect(tokens.map((token) => [token.type, token.text])).toEqual([
      ['keyword', 'def'],
      ['identifier', 'run'],
      ['comment', '# start'],
    ]);
  });

  it('tokenizes HTML tags', () => {
    const tokens = tokenizeLine('<div class="hero">Hi</div>', 'html');
    expect(tokens.map((token) => [token.type, token.text])).toEqual([
      ['tag', '<div class="hero">'],
      ['identifier', 'Hi'],
      ['tag', '</div>'],
    ]);
  });

  it('tokenizes CSS properties', () => {
    const tokens = tokenizeLine('body { color: red; }', 'css');
    expect(tokens.map((token) => [token.type, token.text])).toEqual([
      ['identifier', 'body'],
      ['property', 'color'],
      ['identifier', 'red'],
    ]);
  });

  it('flags JSON keys as properties', () => {
    const tokens = tokenizeLine('"lessons": 3,', 'json');
    expect(tokens.map((token) => [token.type, token.text])).toEqual([
      ['property', '"lessons"'],
      ['number', '3'],
    ]);
  });

  it('exposes token colors for the editor theme', () => {
    expect(tokenColor('keyword')).toBe('#569cd6');
    expect(tokenColor('comment')).toBe('#6a9955');
    expect(tokenColor('string')).toBe('#ce9178');
    expect(tokenColor('number')).toBe('#b5cea8');
    expect(tokenColor('identifier')).toBe('#d4d4d4');
  });

  it('highlights line by line without losing offsets', () => {
    const lines = highlightLines('const a = 1;\nconst b = 2;', 'javascript');
    expect(lines).toHaveLength(2);
    expect(lines[0][0]).toMatchObject({ type: 'keyword', text: 'const' });
    expect(lines[1][0]).toMatchObject({ type: 'keyword', text: 'const' });
  });
});
