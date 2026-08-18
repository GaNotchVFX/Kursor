/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { endsWithAnyPrefixOf, ExtractedSearchReplaceBlock, extractCodeFromFIM, extractCodeFromRegular, extractSearchReplaceBlocks, SurroundingsRemover } from '../../common/helpers/extractCodeFromResult.js';
import { DIVIDER, FINAL, ORIGINAL } from '../../common/prompt/prompts.js';

suite('Void - SurroundingsRemover', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('value() returns the whole string initially', () => {
		assert.strictEqual(new SurroundingsRemover('hello').value(), 'hello');
	});

	test('removePrefix removes a full prefix', () => {
		const pm = new SurroundingsRemover('<PRE>abc');
		assert.strictEqual(pm.removePrefix('<PRE>'), true);
		assert.strictEqual(pm.value(), 'abc');
	});

	test('removePrefix removes a partial prefix and reports failure', () => {
		const pm = new SurroundingsRemover('<PR');
		assert.strictEqual(pm.removePrefix('<PRE>'), false);
		assert.strictEqual(pm.value(), '');
	});

	test('removePrefix leaves the string alone when nothing matches', () => {
		const pm = new SurroundingsRemover('abc');
		assert.strictEqual(pm.removePrefix('<PRE>'), false);
		assert.strictEqual(pm.value(), 'abc');
	});

	test('removeSuffix removes a full suffix', () => {
		const pm = new SurroundingsRemover('abc</PRE>');
		assert.strictEqual(pm.removeSuffix('</PRE>'), true);
		assert.strictEqual(pm.value(), 'abc');
	});

	test('removeSuffix removes a partially written suffix', () => {
		const pm = new SurroundingsRemover('abc</P');
		assert.strictEqual(pm.removeSuffix('</PRE>'), false);
		assert.strictEqual(pm.value(), 'abc');
	});

	test('removeSuffix leaves the string alone when nothing matches', () => {
		const pm = new SurroundingsRemover('abc');
		assert.strictEqual(pm.removeSuffix('</PRE>'), false);
		assert.strictEqual(pm.value(), 'abc');
	});

	test('removeFromStartUntilFullMatch keeps or drops the matched string', () => {
		const withStr = new SurroundingsRemover('python\ncode');
		assert.strictEqual(withStr.removeFromStartUntilFullMatch('\n', true), true);
		assert.strictEqual(withStr.value(), 'code');

		const keepStr = new SurroundingsRemover('python\ncode');
		assert.strictEqual(keepStr.removeFromStartUntilFullMatch('\n', false), true);
		assert.strictEqual(keepStr.value(), '\ncode');
	});

	test('removeFromStartUntilFullMatch is a no-op when there is no match', () => {
		const pm = new SurroundingsRemover('python');
		assert.strictEqual(pm.removeFromStartUntilFullMatch('\n', true), false);
		assert.strictEqual(pm.value(), 'python');
	});

	test('removeCodeBlock unwraps a fenced block with a language', () => {
		const pm = new SurroundingsRemover('```python\nprint(1)\n```');
		assert.strictEqual(pm.removeCodeBlock(), true);
		assert.strictEqual(pm.value(), 'print(1)');
	});

	test('removeCodeBlock unwraps a fenced block with a trailing newline', () => {
		const pm = new SurroundingsRemover('```\nA\nB\n```\n');
		assert.strictEqual(pm.removeCodeBlock(), true);
		assert.strictEqual(pm.value(), 'A\nB');
	});

	test('removeCodeBlock returns false when there is no code block', () => {
		const pm = new SurroundingsRemover('print(1)');
		assert.strictEqual(pm.removeCodeBlock(), false);
		assert.strictEqual(pm.value(), 'print(1)');
	});

	test('deltaInfo splits the recently added text into delta and ignored suffix', () => {
		const pm = new SurroundingsRemover('```\nAB\n```');
		pm.removeCodeBlock();
		const [delta, ignoredSuffix] = pm.deltaInfo('B\n```'.length);
		assert.strictEqual(delta, 'B');
		assert.strictEqual(ignoredSuffix, '\n```');
	});
});


suite('Void - extractCodeFromRegular', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('extracts code out of a fenced block', () => {
		const [code, delta, ignoredSuffix] = extractCodeFromRegular({ text: '```typescript\nconst a = 1\n```', recentlyAddedTextLen: '\n```'.length });
		assert.strictEqual(code, 'const a = 1');
		assert.strictEqual(delta, '');
		assert.strictEqual(ignoredSuffix, '\n```');
	});

	test('returns text unchanged when it is not fenced', () => {
		const [code] = extractCodeFromRegular({ text: 'const a = 1', recentlyAddedTextLen: 0 });
		assert.strictEqual(code, 'const a = 1');
	});

	test('reports the delta of the recently added text', () => {
		const [code, delta, ignoredSuffix] = extractCodeFromRegular({ text: '```\nAB', recentlyAddedTextLen: 1 });
		assert.strictEqual(code, 'AB');
		assert.strictEqual(delta, 'B');
		assert.strictEqual(ignoredSuffix, '');
	});
});


suite('Void - extractCodeFromFIM', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('extracts the text between mid tags', () => {
		const [code] = extractCodeFromFIM({ text: '<MID>filled in</MID>', recentlyAddedTextLen: 0, midTag: 'MID' });
		assert.strictEqual(code, 'filled in');
	});

	test('extracts the text of an unclosed mid tag', () => {
		const [code] = extractCodeFromFIM({ text: '<MID>filled in', recentlyAddedTextLen: 0, midTag: 'MID' });
		assert.strictEqual(code, 'filled in');
	});

	test('extracts the text of a mid tag inside a code block', () => {
		const [code] = extractCodeFromFIM({ text: '```python\n<MID>filled in</MID>\n```', recentlyAddedTextLen: 0, midTag: 'MID' });
		assert.strictEqual(code, 'filled in');
	});

	test('returns the text as-is when there is no mid tag', () => {
		const [code] = extractCodeFromFIM({ text: 'filled in', recentlyAddedTextLen: 0, midTag: 'MID' });
		assert.strictEqual(code, 'filled in');
	});

	test('reports the delta of the recently added text', () => {
		const [code, delta] = extractCodeFromFIM({ text: '<MID>AB', recentlyAddedTextLen: 1, midTag: 'MID' });
		assert.strictEqual(code, 'AB');
		assert.strictEqual(delta, 'B');
	});
});


suite('Void - endsWithAnyPrefixOf', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('returns the longest matching prefix', () => {
		assert.strictEqual(endsWithAnyPrefixOf('abc===', '======='), '===');
	});

	test('returns the whole string when it is fully written', () => {
		assert.strictEqual(endsWithAnyPrefixOf('abc=======', '======='), '=======');
	});

	test('returns null when no prefix matches', () => {
		assert.strictEqual(endsWithAnyPrefixOf('abc', '======='), null);
	});
});


suite('Void - extractSearchReplaceBlocks', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	const block = (orig: string, final: string) => `${ORIGINAL}\n${orig}\n${DIVIDER}\n${final}\n${FINAL}`;

	const assertBlocks = (str: string, expected: Partial<ExtractedSearchReplaceBlock>[]) => {
		const blocks = extractSearchReplaceBlocks(str);
		assert.strictEqual(blocks.length, expected.length, `expected ${expected.length} blocks, got ${JSON.stringify(blocks)}`);
		for (let i = 0; i < expected.length; i++) {
			for (const key of Object.keys(expected[i]) as (keyof ExtractedSearchReplaceBlock)[]) {
				assert.strictEqual(blocks[i][key], expected[i][key], `block ${i} key ${key}`);
			}
		}
	};

	test('returns no blocks until the original header is fully written', () => {
		assertBlocks('```\n<<<<<<< ORIGINA', []);
		assertBlocks(`\`\`\`\n${ORIGINAL}`, []);
	});

	test('progresses through writingOriginal as text streams in', () => {
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA`, [{ state: 'writingOriginal', orig: 'A' }]);
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA\nB`, [{ state: 'writingOriginal', orig: 'A\nB' }]);
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA\nB\n`, [{ state: 'writingOriginal', orig: 'A\nB' }]);
	});

	test('hides a partially written divider from the original text', () => {
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA\nB\n===`, [{ state: 'writingOriginal', orig: 'A\nB' }]);
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA\nB\n${DIVIDER}`, [{ state: 'writingOriginal', orig: 'A\nB' }]);
	});

	test('transitions to writingFinal once the divider is complete', () => {
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA\nB\n${DIVIDER}\n`, [{ state: 'writingFinal', orig: 'A\nB', final: '' }]);
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA\nB\n${DIVIDER}\nX`, [{ state: 'writingFinal', orig: 'A\nB', final: 'X' }]);
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA\nB\n${DIVIDER}\nX\nY\n`, [{ state: 'writingFinal', orig: 'A\nB', final: 'X\nY' }]);
	});

	test('hides a partially written final marker from the final text', () => {
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA\nB\n${DIVIDER}\n>>>>>>> UPDAT`, [{ state: 'writingFinal', orig: 'A\nB', final: '' }]);
		assertBlocks(`\`\`\`\n${ORIGINAL}\nA\nB\n${DIVIDER}\nX\nY\n>>>>>>> UPDAT`, [{ state: 'writingFinal', orig: 'A\nB', final: 'X\nY' }]);
	});

	test('marks a block done once the final marker is complete', () => {
		assertBlocks(`\`\`\`\n${block('A\nB', '')}`, [{ state: 'done', orig: 'A\nB', final: '' }]);
		assertBlocks(`\`\`\`\n${block('A\nB', 'X\nY')}`, [{ state: 'done', orig: 'A\nB', final: 'X\nY' }]);
		assertBlocks(`\`\`\`\n${block('A\nB', 'X\nY')}\n\`\`\``, [{ state: 'done', orig: 'A\nB', final: 'X\nY' }]);
	});

	test('extracts multiple blocks', () => {
		assertBlocks(`${block('A', 'B')}\n${block('C', 'D')}`, [
			{ state: 'done', orig: 'A', final: 'B' },
			{ state: 'done', orig: 'C', final: 'D' },
		]);
	});

	test('extracts a done block followed by an in-progress block', () => {
		assertBlocks(`${block('A', 'B')}\n${ORIGINAL}\nC`, [
			{ state: 'done', orig: 'A', final: 'B' },
			{ state: 'writingOriginal', orig: 'C' },
		]);
	});

	test('returns no blocks for text without any search/replace markers', () => {
		assertBlocks('just some prose', []);
	});
});
